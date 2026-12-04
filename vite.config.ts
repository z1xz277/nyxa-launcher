import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const restoreBackdropFilter = {
  name: 'restore-backdrop-filter',
  enforce: 'post' as const,
  generateBundle(_options: unknown, bundle: Record<string, { type: string; source: string | Uint8Array }>) {
    for (const output of Object.values(bundle)) {
      if (output.type !== 'asset' || !String(output.source).includes('-webkit-backdrop-filter')) {
        continue;
      }
      const css = String(output.source).replace(
        /-webkit-backdrop-filter:\s*([^;}]+)/g,
        '-webkit-backdrop-filter: $1; backdrop-filter: $1',
      );
      output.source = css;
    }
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), restoreBackdropFilter],
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssMinify: false,
  },
});
