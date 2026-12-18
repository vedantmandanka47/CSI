import { fileURLToPath } from 'node:url';
import next from '@next/eslint-plugin-next';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // Next checks the config file itself for plugin registration during builds.
  { plugins: { '@next/next': next } },
  {
    files: ['apps/web/**/*.{js,jsx,ts,tsx,mjs}'],
    settings: { next: { rootDir: fileURLToPath(new URL('./apps/web/', import.meta.url)) } },
    rules: {
      ...next.configs.recommended.rules,
      ...next.configs['core-web-vitals'].rules,
    },
  },
  prettier,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
  },
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/coverage/**',
      'test-results/**',
      'playwright-report/**',
      '**/storage/**',
      '**/build/**',
      '**/next-env.d.ts',
      'scripts/**/*.sql',
    ],
  },
);
