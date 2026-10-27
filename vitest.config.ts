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
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.schema.ts',
        'src/**/*.module.ts',
        'src/**/index.ts',
        'src/config/**',
        'src/**/*.controller.ts',
        'src/shared/guards/**',
        'src/shared/polices/**',
        'src/shared/logging/**',
        'src/main.ts',
        'src/instrument.ts',
        'src/shared/dtos/**',
        'src/shared/utils/**',
        'src/shared/repository/**',
        'src/shared/constants/**',
        'src/shared/decorators/**',
        'src/shared/exceptions/**',
        'src/shared/interceptors/**',
        'src/shared/mail/**',
        'src/shared/filters/**',
      ],
    },
  },
});
