import { defineConfig } from 'vitest/config';

const sourceRoot = new URL('./src/', import.meta.url).pathname;

export default defineConfig({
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
    include: ['**/*.e2e-spec.ts'],
    fileParallelism: false,
    setupFiles: ['./test/integration/support/setup.ts'],
  },
});
