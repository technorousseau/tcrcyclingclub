// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import markdoc from '@astrojs/markdoc';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import keystatic from '@keystatic/astro';

// Site statique par défaut. Seules les routes marquées `prerender = false`
// (Keystatic, /api/abonnement) tournent sur le serveur Node.
export default defineConfig({
  site: 'https://tcrcyclingclub.com',
  trailingSlash: 'always',
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  integrations: [
    markdoc(),
    react(),
    keystatic(),
    sitemap({ filter: (page) => !page.includes('/keystatic') && !page.includes('/api/') }),
  ],
  image: { domains: [] },
  build: { format: 'directory' },
});
