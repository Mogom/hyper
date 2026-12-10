module.exports = {
  files: ['test/unit/*'],
  extensions: ['ts'],
  require: ['ts-node/register/transpile-only'],
  environmentVariables: {TS_NODE_COMPILER: '@typescript/typescript6'}
};
