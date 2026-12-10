module.exports = {
  files: ['test/*'],
  extensions: ['ts'],
  require: ['ts-node/register/transpile-only'],
  environmentVariables: {TS_NODE_COMPILER: '@typescript/typescript6'},
  timeout: '30s'
};
