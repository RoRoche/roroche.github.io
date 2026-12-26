import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

async function speakerKit(page, lang) {
  await page.evaluate(async (language) => {
    const doc = globalThis.document;
    doc.documentElement.lang = language;
    doc.title =
      language === 'en'
        ? 'Romain Rochegude — Speaker kit'
        : 'Romain Rochegude — Dossier de présentation';
    doc.querySelector('.kit-language input[value="' + language + '"]').checked =
      true;
    // Development asset URLs can contain the absolute path of the checkout.
    for (const photo of doc.querySelectorAll('.speaker-photos a')) {
      if (photo.pathname.includes('/@fs/'))
        photo.href =
          doc.querySelector('.print-contact a:last-child').href + '#media-kit';
    }
    await doc.fonts.ready;
  }, lang);
  return page.pdf({ preferCSSPageSize: true, tagged: true, outline: true });
}

// Astro dev never runs build hooks. Render the same print view on demand.
function devKits({ server }) {
  const base = (process.env.BASE_PATH || '/').replace(/\/+$/, '') + '/';
  server.middlewares.use(async (req, res, next) => {
    const path = req.url.split('?')[0];
    const lang = ['en', 'fr'].find(
      (code) => path === base + 'talks/speaker-kit-' + code + '.pdf',
    );
    if (!lang || !['GET', 'HEAD'].includes(req.method)) return next();
    let browser;
    try {
      const origin = new URL(server.resolvedUrls.local[0]).origin;
      browser = await chromium.launch();
      const page = await browser.newPage({ javaScriptEnabled: false });
      await page.route('**/*', (route) => {
        const target = new URL(route.request().url());
        return target.origin === origin &&
          ['document', 'stylesheet', 'image', 'font'].includes(
            route.request().resourceType(),
          )
          ? route.continue()
          : route.abort();
      });
      await page.emulateMedia({ media: 'print' });
      await page.goto(origin + base + 'talks/');
      const pdf = await speakerKit(page, lang);
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition':
          'attachment; filename="speaker-kit-' + lang + '.pdf"',
        'Cache-Control': 'no-store',
      });
      res.end(pdf);
    } catch (error) {
      next(error);
    } finally {
      await browser?.close();
    }
  });
}

export const sitePdfs = {
  name: 'site-pdfs',
  hooks: {
    'astro:server:setup': devKits,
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
        const speaking = new URL('talks/', root).href;
        const kit = await readFile(new URL('talks/index.html', dir), 'utf8');
        // Resolve built styles and fonts locally while retaining public PDF links.
        await page.route('**/*', (route) => {
          const target = new URL(route.request().url());
          if (target.href === speaking)
            return route.fulfill({ contentType: 'text/html', body: kit });
          if (target.href === url)
            return route.fulfill({ contentType: 'text/html', body: html });
          const path = target.pathname.slice(base.length);
          if (
            target.origin === root.origin &&
            target.pathname.startsWith(base) &&
            /^_astro\/[\w.-]+\.(css|woff2|webp|jpg|avif)$/.test(path)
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
        await page.goto(speaking);
        for (const lang of ['en', 'fr']) {
          await writeFile(
            new URL('talks/speaker-kit-' + lang + '.pdf', dir),
            await speakerKit(page, lang),
          );
        }
      } finally {
        await browser.close();
      }
    },
  },
};
