import { sitePdfs } from './scripts/manifesto-pdf.mjs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Astro's dynamic endpoint expects a trailing slash in dev. Keep Pagefind's
// public file URLs unchanged so relative module imports work in both modes.
const searchFiles = {
  name: 'search-files',
  hooks: {
    'astro:server:setup': ({ server }) => {
      server.middlewares.use((request, _response, next) => {
        if (request.url) {
          request.url = request.url.replace(
            /(\/pagefind\/[\w./-]+\.\w+)(?=\?|$)/,
            '$1/',
          );
        }
        next();
      });
    },
  },
};

export default defineConfig({
  site: process.env.SITE_URL || 'https://roroche.github.io',
  base: process.env.BASE_PATH || '/',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({ filter: (url) => !new URL(url).pathname.endsWith('/book/') }),
    sitePdfs,
    searchFiles,
  ],
  markdown: { shikiConfig: { theme: 'github-dark', wrap: true } },
});
