import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@core': path.resolve(__dirname, 'src/core'),
      '@stages': path.resolve(__dirname, 'src/stages'),
      '@modules': path.resolve(__dirname, 'src/modules'),
      '@frontend': path.resolve(__dirname, 'src/frontend'),
      '@data': path.resolve(__dirname, 'src/data'),
    },
  },
});
