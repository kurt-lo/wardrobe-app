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
    // React Native's Text is black in both appearances. components/themed.tsx wraps it in the theme.
    files: ['components/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
    ignores: ['components/themed.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['Text'],
              message: "Use Text from './themed' so text follows light and dark appearance.",
            },
          ],
        },
      ],
    },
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
