import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { handleRsvp } from './server/rsvp.mjs';

// The RSVP endpoint also works in `npm run dev` and `npm run preview`.
const rsvp = (): Plugin => ({
  name: 'rsvp-endpoint',
  configureServer(s) { s.middlewares.use('/api/rsvp', handleRsvp); },
  configurePreviewServer(s) { s.middlewares.use('/api/rsvp', handleRsvp); },
});

export default defineConfig({
  plugins: [react(), rsvp()],
  // Everything the site ships lives in static/. public/ only holds the original
  // full-size art sheets (and files from the previous project), so it is not deployed.
  publicDir: 'static',
  server: { hmr: process.env.DISABLE_HMR !== 'true' },
});
