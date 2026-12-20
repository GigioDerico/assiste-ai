// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'docs/**'],
  },
  {
    // jest.mock exige require dentro das fábricas.
    files: ['**/__tests__/**', '**/*.test.{ts,tsx}'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    // Edge Functions rodam em Deno: imports npm:/jsr: não resolvem pelo Node.
    files: ['supabase/functions/**'],
    rules: { 'import/no-unresolved': 'off' },
  },
]);
