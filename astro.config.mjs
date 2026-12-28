import { fileURLToPath } from 'node:url';
import { readPages, siteRoot, sitemapEntry } from './scripts/seo.mjs';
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

const site = process.env.SITE_URL || 'https://roroche.github.io';
const base = process.env.BASE_PATH || '/';
let pages;

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    {
      name: 'collect-indexable-pages',
      hooks: {
        'astro:build:done': ({ dir }) => {
          pages = readPages(fileURLToPath(dir), siteRoot(site, base));
        },
      },
    },
    sitemap({ serialize: (item) => sitemapEntry(item, pages) }),
    sitePdfs,
    searchFiles,
  ],
  markdown: {
    shikiConfig: { theme: 'github-dark-high-contrast', wrap: true },
  },
});
