module.exports = {
  root: true,
  ignorePatterns: [
    ".next/",
    "dist/",
    "node_modules/",
    "coverage/",
    "*.config.js",
    "*.config.cjs",
    "*.config.mjs",
  ],
  overrides: [
    {
      files: ['**/*.ts', '**/*.tsx'],
      parser: '@typescript-eslint/parser',
      plugins: ['@typescript-eslint'],
      extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
    },
    {
      files: ['apps/web/**/*.ts', 'apps/web/**/*.tsx'],
      extends: ['next/core-web-vitals'],
    },
  ],
};
