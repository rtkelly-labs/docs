import path from 'node:path';
import { defineConfig } from 'vitest/config';

// The same `@/` alias and JSX runtime as the app, so tests can render components.
export default defineConfig({
  resolve: { alias: { '@': path.join(__dirname, 'src') } },
  esbuild: { jsx: 'automatic' },
});
