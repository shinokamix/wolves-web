import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const webRoot = fileURLToPath(new URL('./apps/web', import.meta.url));
const apiRoot = fileURLToPath(new URL('./apps/api', import.meta.url));

export default defineConfig({
  test: {
    coverage: {
      enabled: true,
      provider: 'v8',
      reporter: ['lcov', 'text'],
      include: ['apps/*/src/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}'],
      exclude: ['**/*.d.ts', '**/*.test.*'],
    },
    passWithNoTests: true,
    reporters: [
      'default',
      {
        onTestRunEnd(testModules, errors, reason) {
          if (testModules.length || errors.length || reason !== 'passed') return;

          // Jenkins publishes this directory even when the repository has no tests.
          const directory = new URL('./coverage/lcov-report/', import.meta.url);
          mkdirSync(directory, { recursive: true });
          writeFileSync(
            new URL('index.html', directory),
            '<!doctype html><html lang="en"><meta charset="utf-8"><title>Test coverage</title><h1>Coverage unavailable</h1><p>No test files were found in this run.</p></html>\n',
          );
        },
      },
    ],
    projects: [
      {
        resolve: {
          alias: {
            '@': fileURLToPath(new URL('./apps/web/src', import.meta.url)),
          },
        },
        test: {
          name: 'web',
          root: webRoot,
          include: ['src/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
        },
      },
      {
        test: {
          name: 'api',
          root: apiRoot,
          include: ['src/**/*.test.ts'],
          environment: 'node',
        },
      },
    ],
  },
});
