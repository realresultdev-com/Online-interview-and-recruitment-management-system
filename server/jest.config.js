module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/src/tests/**/*.test.js'],
  collectCoverageFrom: [
    'src/services/**/*.js',
    'src/utils/**/*.js',
    'src/middleware/**/*.js',
  ],
  coverageThreshold: {
    global: {
      lines: 60,
    },
  },
  setupFilesAfterEnv: [],
  testTimeout: 20000,
};
