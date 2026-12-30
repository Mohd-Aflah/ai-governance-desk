import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The normal build talks to the server. "--mode demo" runs the C# library in the browser instead.
// Both copy public/, which holds the frame and the documentation pages.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:5080' }, fs: { allow: ['..'] } },
});
