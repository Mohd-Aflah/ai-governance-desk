import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The normal build talks to the server. "--mode demo" runs the C# library in the browser instead.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  publicDir: mode === 'demo' ? 'public' : false,
  server: { proxy: { '/api': 'http://127.0.0.1:5080' }, fs: { allow: ['..'] } },
}));
