const expoConfig = require('eslint-config-expo/flat');
const checkFile = require('eslint-plugin-check-file');
const prettier = require('eslint-config-prettier');

module.exports = [
  { ignores: ['node_modules/', '.expo/', 'dist/', 'coverage/', 'expo-env.d.ts'] },
  ...expoConfig,
  prettier,
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    plugins: { 'check-file': checkFile },
    rules: {
      // File names are kebab-case. Expo Router's special files (_layout, [id], +not-found) are exempt.
      'check-file/filename-naming-convention': [
        'error',
        { '**/*.{ts,tsx}': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: { '@typescript-eslint/no-explicit-any': 'error' },
  },
  {
    files: ['*.config.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { __dirname: 'readonly', require: 'readonly', module: 'writable' },
    },
  },
  {
    files: ['app/**/*.{ts,tsx}'],
    rules: { 'check-file/filename-naming-convention': 'off' },
  },
];
