/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/__tests__'],
  testMatch: ['**/*.test.ts'],
  collectCoverageFrom: ['src/**/*.ts', '!src/templates/**'],
  coverageDirectory: 'coverage',
  coverageReporters: ['json-summary', 'cobertura', 'text', 'lcov'],
  clearMocks: true,
};
