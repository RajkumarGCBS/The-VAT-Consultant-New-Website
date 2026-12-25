import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The Express server (port 3100 in development) serves the API, the portal and /assets.
const API = process.env.TVC_API || 'http://127.0.0.1:3100';

export default defineConfig({
  plugins: [react()],
  // /public/assets already holds the site's images and fonts, so built files go to /app.
  build: {
    assetsDir: 'app', outDir: 'dist', emptyOutDir: true,
    // The website (index.html) and the admin app (superadmin.html, served at /superadmin)
    rollupOptions: { input: { main: 'index.html', superadmin: 'superadmin.html' } },
  },
  server: {
    port: 5173,
    proxy: { '/api': API, '/assets': API, '/portal': API, '/partners': API },
  },
});
