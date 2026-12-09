# Development setup (dependency modernization branch)

This guide gets a working Hyper development environment on **Linux** and lists every
problem we hit while setting it up, with its cause and fix. It complements the
"Contribute" section of the [README](../README.md); read this first if you are working on
the dependency upgrades.

Tested on Arch Linux (December 2026). Other distributions should work with equivalent packages.
macOS and Windows are not covered here.

## 1. Requirements

| Tool | Version | Why |
|---|---|---|
| Node.js | **18** (see [`.nvmrc`](../.nvmrc)) | Same as CI. Newer Node versions break the install (see [troubleshooting](#4-troubleshooting)). |
| pnpm | **10.33.0** (from `packageManager` in `package.json`) | Do not use pnpm 11/12 even if pnpm suggests updating. |
| Python 3 + setuptools | any Python 3 | `node-gyp` 9 needs `distutils`, removed from Python 3.12+; setuptools provides it. |
| C/C++ toolchain | gcc, g++, make | Native modules (`node-pty`) are compiled during install. |
| unzip | any | Only needed for the manual Electron fix below. |

On Arch Linux:

```bash
sudo pacman -S --needed fnm python-setuptools base-devel unzip
```

### Node version manager (fnm)

`fnm` switches to the version in `.nvmrc` automatically when you `cd` into the project:

```bash
echo 'eval "$(fnm env --use-on-cd --shell bash)"' >> ~/.bashrc
source ~/.bashrc
fnm install 18
```

Check it, **from inside the project folder**:

```bash
node -v   # v18.x
```

### pnpm

```bash
corepack enable pnpm
pnpm -v   # 10.33.0
```

## 2. Install

```bash
git clone https://github.com/Mogom/hyper.git
cd hyper
git checkout canary
pnpm install
```

`pnpm install` runs a long `postinstall` (about 1 minute). It builds V8 snapshots,
installs the app's production dependencies into `target/`, recompiles `node-pty` for Electron
and copies the result to `app/node_modules`. It runs again on **every** `pnpm add`.

## 3. Verify the install

`pnpm install` can report success while leaving Electron half-installed. Check these after
every clean install:

```bash
# Electron binary fully extracted (Electron 22: 74 files)
find node_modules/electron/dist -type f | wc -l
ls node_modules/electron/dist/electron && cat node_modules/electron/path.txt

# node-pty compiled for Electron
ls target/node_modules/node-pty/build/Release/pty.node

# Both must be real directories (first letter "d"), never symlinks ("l")
ls -ld target/node_modules app/node_modules
```

Then run the full baseline. Everything must exit with `0`:

```bash
pnpm run lint;           echo "lint: $?"
pnpm exec tsc -b --force; echo "tsc: $?"
pnpm run build;          echo "build: $?"
pnpm run test:unit;      echo "unit: $?"
pnpm exec electron-builder --linux dir --publish never   # packages dist/linux-unpacked
pnpm run test:e2e;       echo "e2e: $?"
```

## Daily commands

| Task | Command |
|---|---|
| Develop | `pnpm run dev` (terminal 1, wait for "compiled"), then `pnpm run app` (terminal 2) |
| Type-check | `pnpm exec tsc -b --force`. **Always use `--force`**: without it the incremental cache can hide errors |
| Lint / auto-fix formatting | `pnpm run lint` / `pnpm exec eslint --fix <files>` |
| Unit tests | `pnpm run test:unit` |
| E2E tests | `pnpm exec electron-builder --linux dir --publish never && pnpm run test:e2e` |
| Benchmark | `node bench/startup.js <label> 10` (see [section 5](#5-benchmark)) |

## 4. Troubleshooting

Each entry is a problem we actually hit.

### `mk-snapshot` fails with `Could not find mksnapshot` during `pnpm install`

**Cause:** Node is too new (we saw it with Node 26). The library that extracts the
`electron-mksnapshot` zip stops halfway without reporting an error.
**Fix:** use Node 18 from `.nvmrc`, then `rm -rf node_modules && pnpm install`.

### `ModuleNotFoundError: No module named 'distutils'` while rebuilding `node-pty`

**Cause:** `node-gyp` 9 imports `distutils`, which Python 3.12+ removed.
**Fix:** install setuptools (`sudo pacman -S python-setuptools`). CI does the same
(`.github/workflows/nodejs.yml`).

### `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY` or `ERR_PNPM_ENOENT ... target/node_modules`

**Cause:** a leftover `app/node_modules` from a previous failed install, or a manually created
symlink `target/node_modules -> ../app/node_modules`. The postinstall installs into
`target/node_modules` and then copies to `app/`, so the two must be separate directories.
**Fix:**

```bash
rm -rf app/node_modules
[ -L target/node_modules ] && rm target/node_modules   # only if it is a symlink
pnpm install
```

### `pnpm run app` fails with `Electron failed to install correctly`

**Cause:** the Electron 22 installer uses `extract-zip` 2.0.1, which hangs or stops early on
recent Node versions (including 18.20). `node_modules/electron/dist` ends up with 1 file instead
of 74. Packaging and e2e tests are **not** affected, because electron-builder extracts its own copy.
**Fix:** extract the cached zip by hand, then restore Hyper's V8 snapshot (unzip overwrites it).
Do **not** run `node node_modules/electron/install.js`, because it hangs.

```bash
V=$(node -p "require('./node_modules/electron/package.json').version")
ZIP=$(find ~/.cache/electron -name "electron-v$V-linux-x64.zip" | head -1)
unzip -q -o "$ZIP" -d node_modules/electron/dist
printf electron > node_modules/electron/path.txt
npm_config_arch=x64 node bin/cp-snapshot.js
find node_modules/electron/dist -type f | wc -l   # 74
```

### ESLint crashes with `Cannot read properties of undefined (reading 'type')` after upgrading a package

**Cause:** `.npmrc` uses `node-linker=hoisted`, and pnpm sometimes leaves **old nested copies**
of dependencies behind. In our case it was
`@typescript-eslint/parser/node_modules/@typescript-eslint/visitor-keys@6.21.0` after upgrading
the parser to 8.x. The lockfile was correct.
**Fix:** `rm -rf node_modules && pnpm install`, then run the checks in [section 3](#3-verify-the-install)
again. To spot stale copies:

```bash
find node_modules -path '*/node_modules/*/node_modules/<package>/package.json' | xargs grep '"version"'
```

### `tsc -b` passes locally but the build fails

**Cause:** `tsc -b` is incremental. If it thinks nothing changed, it reuses
`*.tsbuildinfo` and reports nothing, even after a TypeScript or `@types/*` upgrade.
**Fix:** always verify with `pnpm exec tsc -b --force`.

### `test:e2e` fails with `spawn .../dist/linux-unpacked/hyper ENOENT`

**Cause:** the e2e test launches the **packaged** app, not the source.
**Fix:** `pnpm exec electron-builder --linux dir --publish never` first. Do not use
`pnpm run dist` locally: it also builds snap/rpm/deb packages that need extra tools.

### `prettier --check` reports differences but `pnpm run lint` passes (or the other way round)

**Cause:** the Prettier options (single quotes, width 120, etc.) live inside `.eslintrc.json`
(`prettier/prettier` rule), not in a `.prettierrc`. Prettier run on its own does not see them.
**Fix:** format through ESLint only: `pnpm exec eslint --fix <files>`. Never run
`prettier --write .`, because it would reformat the whole repository with the wrong style.

### Empty files named like `hyper@4.0.0-canary.5` or `electron-rebuild` appear in the repo root

**Cause:** you pasted terminal **output** lines starting with `>` into the shell. Bash treats
`> name` as a redirection and creates an empty file.
**Fix:** delete them. Copy only commands, never output.

### Errors from your shell config when the dev Hyper opens a terminal

Hyper launched with `pnpm run app` inherits Node 18 from the project shell. Tools in your
`~/.bashrc` that need a newer Node (for example `ng completion` from Angular CLI) will print
errors. This does not affect Hyper. You can silence them in your own `~/.bashrc` (for example
`source <(ng completion script 2>/dev/null)`).

## 5. Benchmark

`bench/startup.js` launches the packaged app 10 times (plus 1 discarded warm-up) with a clean,
temporary config and records time to window, time until the terminal is ready, and total RAM
of all Electron processes. Results are saved in `bench/results/<label>.json`.

```bash
pnpm exec electron-builder --linux dir --publish never
node bench/startup.js <label> 10
```

Numbers are only comparable **on the same machine under the same conditions**. Before measuring:

- Close other heavy applications (browser, IDE indexing, games) and do not use the computer while it runs.
- Use the same power state (plugged in) and the **same display setup**. An external monitor
  changes GPU process memory a lot: we measured +83 MB in the GPU process from a change in
  conditions alone.
- Check the standard deviation. If it is much higher than in previous runs, something else was
  running: measure again.
- When comparing two versions, run both measurements in the same session.

The `totalRamMb` figure adds up the resident memory of every process, so shared libraries are
counted more than once. Use it to compare runs with each other, not as an absolute value.

## 6. Working conventions

- Commit messages in **English**, [Conventional Commits](https://www.conventionalcommits.org/)
  style (`chore(deps):`, `fix:`, `style:`, `refactor:`, `test:`).
- One dependency, or one group of packages that must change together, per commit. Always commit
  `package.json` and `pnpm-lock.yaml` together.
- Install exact versions: `pnpm add -D -E -w package@x.y.z`. `pnpm-workspace.yaml` sets
  `minimumReleaseAge: 2880`, so pnpm rejects versions published less than 2 days ago. Pick the
  previous release instead of disabling the setting.
- Keep formatting-only changes in their own `style:` commit.
- **`pnpm-lock.yaml` merge conflicts:** never fix them by hand. Take the base branch's version
  and regenerate it:

  ```bash
  git checkout origin/canary -- pnpm-lock.yaml
  pnpm install
  git add pnpm-lock.yaml
  ```
