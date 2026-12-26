import { sitePdfs } from './scripts/manifesto-pdf.mjs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.SITE_URL || 'https://roroche.github.io',
  base: process.env.BASE_PATH || '/',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap(), sitePdfs],
  markdown: { shikiConfig: { theme: 'github-dark', wrap: true } },
});
