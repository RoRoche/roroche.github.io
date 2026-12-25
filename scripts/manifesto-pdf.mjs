import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

export const manifestoPdf = {
  name: 'manifesto-pdf',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const html = await readFile(new URL('manifesto/index.html', dir), 'utf8');
      const browser = await chromium.launch();
      try {
        const page = await browser.newPage({ javaScriptEnabled: false });
        const base = (process.env.BASE_PATH || '/').replace(/\/+$/, '') + '/';
        const root = new URL(
          base,
          process.env.SITE_URL || 'https://roroche.github.io',
        );
        const url = new URL('manifesto/', root).href;
        // Resolve built styles and fonts locally while retaining public PDF links.
        await page.route('**/*', (route) => {
          const target = new URL(route.request().url());
          if (target.href === url)
            return route.fulfill({ contentType: 'text/html', body: html });
          const path = target.pathname.slice(base.length);
          if (
            target.origin === root.origin &&
            target.pathname.startsWith(base) &&
            /^_astro\/[\w.-]+\.(css|woff2)$/.test(path)
          ) {
            return route.fulfill({ path: fileURLToPath(new URL(path, dir)) });
          }
          return route.abort();
        });
        await page.emulateMedia({ media: 'print' });
        await page.goto(url);
        await page.evaluate(async () => {
          for (const panel of globalThis.document.querySelectorAll(
            '.principle details',
          ))
            panel.open = true;
          await globalThis.document.fonts.ready;
        });
        await page.pdf({
          path: fileURLToPath(new URL('manifesto/manifesto.pdf', dir)),
          preferCSSPageSize: true,
          tagged: true,
          outline: true,
          displayHeaderFooter: true,
          headerTemplate: '<span></span>',
          footerTemplate:
            '<div style="width:100%;font:9px sans-serif;color:#46556b;margin:0 17mm;display:flex;justify-content:space-between"><span>ROMAIN ROCHEGUDE  /  THE ENGINEERING EXCELLENCE MANIFESTO</span><span class="pageNumber"></span></div>',
        });
      } finally {
        await browser.close();
      }
    },
  },
};
