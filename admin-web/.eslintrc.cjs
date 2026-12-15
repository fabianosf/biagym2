module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  plugins: ['react-hooks'],
  env: { browser: true, es2022: true, node: true },
  extends: ['eslint:recommended'],
  rules: {
    'react-hooks/rules-of-hooks': 'error',
    // TypeScript checks declarations and references during the build.
    'no-undef': 'off',
    'no-unused-vars': 'off',
    'no-empty': ['error', { allowEmptyCatch: true }],
  },
  ignorePatterns: ['dist', 'playwright-report', 'test-results'],
}
