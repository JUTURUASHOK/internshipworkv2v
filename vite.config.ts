import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@\/components\/ui\/(.*)$/, replacement: path.resolve(__dirname, 'ui', '$1') },
      { find: /^@\/lib\/(.*)$/, replacement: path.resolve(__dirname, '$1') },
      { find: /^@\/data\/(.*)$/, replacement: path.resolve(__dirname, '$1') },
      { find: /^@\/(.*)$/, replacement: path.resolve(__dirname, '$1') },
    ],
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
