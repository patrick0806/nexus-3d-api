import { defineConfig } from 'vitest/config';

const sourceRoot = new URL('./src/', import.meta.url).pathname;

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: {
    alias: {
      '@config': `${sourceRoot}config`,
      '@modules': `${sourceRoot}modules`,
      '@shared': `${sourceRoot}shared`,
    },
  },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
  },
});
