import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Share images need a full address. Vercel provides the site's own at build time.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;
process.env.VITE_SITE_URL ??= site ? `https://${site}` : '';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  preview: { port: 4173, strictPort: true },
  test: { include: ['tests/logic/**/*.test.ts'] },
});
