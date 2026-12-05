import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds to a single self-contained dist/index.html so the app can be
// opened directly, hosted anywhere static, or published as one file.
export default defineConfig({
  // Relative base so it works from any sub-path (e.g. GitHub Pages /FORMIQO/).
  base: './',
  plugins: [react(), viteSingleFile()],
  test: {
    environment: 'node',
  },
});
