// Startup time and memory benchmark for the packaged Hyper app.
//
// Usage:
//   node bench/startup.js [label] [runs]
//   e.g. node bench/startup.js baseline-electron22 10
//
// Requires a packaged build in dist/linux-unpacked:
//   pnpm run build && pnpm exec electron-builder --linux dir --publish never
//
// Each run launches Hyper with a clean, temporary config dir (XDG_CONFIG_HOME)
// so the user's own config and plugins do not affect the numbers.
// The first run is a warm-up (fills OS file cache, creates config) and is discarded.

const fs = require('fs');
const os = require('os');
const path = require('path');
const {performance} = require('perf_hooks');

const {_electron} = require('playwright');

const ROOT = path.join(__dirname, '..');
const BINARY = path.join(ROOT, 'dist/linux-unpacked/hyper');
const IDLE_MS = 5000; // wait after the terminal is ready before sampling memory

const label = process.argv[2] || 'run';
const runs = Number(process.argv[3] || 10);

const stats = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const round = (n) => Math.round(n * 10) / 10;
  return {
    mean: round(mean),
    median: round(median),
    stdev: round(Math.sqrt(variance)),
    min: round(sorted[0]),
    max: round(sorted[sorted.length - 1])
  };
};

const measureOnce = async (configHome) => {
  const t0 = performance.now();
  const app = await _electron.launch({
    executablePath: BINARY,
    env: {...process.env, XDG_CONFIG_HOME: configHome}
  });
  try {
    const win = await app.firstWindow();
    const tWindow = performance.now() - t0;

    // The terminal is usable once xterm has mounted its screen element.
    await win.waitForSelector('.xterm-screen', {timeout: 30000});
    const tTerminal = performance.now() - t0;

    await new Promise((resolve) => setTimeout(resolve, IDLE_MS));

    // getAppMetrics() lists every Electron process (main, renderer, GPU, utility).
    // workingSetSize is in KB; on Linux it is the resident set size (RSS).
    const info = await app.evaluate(({app: electronApp}) => ({
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      metrics: electronApp.getAppMetrics().map((m) => ({type: m.type, kb: m.memory.workingSetSize}))
    }));
    const totalMb = info.metrics.reduce((acc, m) => acc + m.kb, 0) / 1024;

    return {
      tWindow,
      tTerminal,
      totalMb,
      processes: info.metrics,
      versions: info
    };
  } finally {
    await app.close();
  }
};

const main = async () => {
  if (!fs.existsSync(BINARY)) {
    console.error(`Packaged app not found at ${BINARY}. Run the build first (see header).`);
    process.exit(1);
  }

  const configHome = fs.mkdtempSync(path.join(os.tmpdir(), 'hyper-bench-'));
  const samples = [];
  try {
    for (let i = 0; i <= runs; i++) {
      const r = await measureOnce(configHome);
      const tag = i === 0 ? 'warm-up' : `run ${i}/${runs}`;
      console.log(
        `${tag.padEnd(10)} window ${r.tWindow.toFixed(0)} ms | terminal ${r.tTerminal.toFixed(0)} ms | RAM ${r.totalMb.toFixed(1)} MB (${r.processes.length} procs)`
      );
      if (i > 0) samples.push(r);
    }
  } finally {
    fs.rmSync(configHome, {recursive: true, force: true});
  }

  const {electron, chrome, node} = samples[0].versions;
  const result = {
    label,
    date: new Date().toISOString(),
    runs,
    versions: {electron, chrome, node},
    machine: {
      cpu: os.cpus()[0].model,
      cores: os.cpus().length,
      totalMemGb: Math.round(os.totalmem() / 1024 ** 3)
    },
    windowMs: stats(samples.map((s) => s.tWindow)),
    terminalReadyMs: stats(samples.map((s) => s.tTerminal)),
    totalRamMb: stats(samples.map((s) => s.totalMb)),
    lastRunProcesses: samples[samples.length - 1].processes
  };

  const outDir = path.join(__dirname, 'results');
  fs.mkdirSync(outDir, {recursive: true});
  const outFile = path.join(outDir, `${label}.json`);
  fs.writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);

  console.log(`\nElectron ${electron} (Chrome ${chrome}, Node ${node})`);
  console.table({
    'window (ms)': result.windowMs,
    'terminal ready (ms)': result.terminalReadyMs,
    'total RAM (MB)': result.totalRamMb
  });
  console.log(`Saved to ${path.relative(ROOT, outFile)}`);
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
