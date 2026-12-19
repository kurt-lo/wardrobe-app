const fs = require('fs');
const path = require('path');

const SOURCE_FILE = /\.(ts|tsx)$/;
const hasSource = (dir) => {
  const root = path.join(__dirname, dir);
  if (!fs.existsSync(root)) return false;
  return fs
    .readdirSync(root, { recursive: true })
    .some((file) => SOURCE_FILE.test(String(file)) && !String(file).endsWith('.d.ts'));
};

const gate = (percent) => ({
  statements: percent,
  branches: percent,
  functions: percent,
  lines: percent,
});

// Coverage gates from CLAUDE.md. Jest fails a threshold whose folder has no source files, so a
// gate is switched on as soon as its folder contains code (domain/, data/ and services/ start
// empty and fill up in later task groups).
const GATES = { './domain/': 90, './services/': 80, './data/': 80 };
const coverageThreshold = Object.fromEntries(
  Object.entries(GATES)
    .filter(([dir]) => hasSource(dir))
    .map(([dir, percent]) => [dir, gate(percent)]),
);

module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testMatch: ['<rootDir>/__tests__/**/*.test.{ts,tsx}'],
  collectCoverageFrom: [
    'app/**/*.{ts,tsx}',
    'components/**/*.{ts,tsx}',
    'domain/**/*.{ts,tsx}',
    'data/**/*.{ts,tsx}',
    'services/**/*.{ts,tsx}',
    'state/**/*.{ts,tsx}',
    '!**/*.d.ts',
  ],
  coverageThreshold,
};
