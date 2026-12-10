// TypeScript 7 (native compiler) ships no classic JS API. typescript-eslint still
// needs that API, so each of its packages gets a nested TypeScript 6 copy instead
// of resolving the root TS 7 through its peer dependency.
const TS6 = 'npm:typescript@6.0.3';
const needsTs6 = (name) => name.startsWith('@typescript-eslint/') || name === 'ts-api-utils';

module.exports = {
  hooks: {
    readPackage(pkg) {
      if (needsTs6(pkg.name) && pkg.peerDependencies && pkg.peerDependencies.typescript) {
        delete pkg.peerDependencies.typescript;
        pkg.dependencies = {...pkg.dependencies, typescript: TS6};
      }
      return pkg;
    }
  }
};
