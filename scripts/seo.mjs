import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DOMParser } from 'linkedom';

export function siteRoot(site, base) {
  return new URL(base.replace(/\/+$/, '') + '/', site);
}

export function readPages(dir, root) {
  const pages = new Map();
  for (const file of globSync('**/*.html', { cwd: dir })) {
    const url = new URL(file.replace(/(^|\/)index\.html$/, '$1'), root).href;
    const doc = new DOMParser().parseFromString(
      readFileSync(join(dir, file), 'utf8'),
      'text/html',
    );
    const robots = doc
      .querySelectorAll('meta[name="robots"]')
      .map((el) => el.getAttribute('content'))
      .join(',');
    const redirect =
      doc.querySelectorAll('meta[http-equiv="refresh" i]').length > 0;
    const indexable =
      file !== '404.html' && !redirect && !/\b(noindex|none)\b/i.test(robots);
    const lastmod = doc
      .querySelector('meta[property="article:modified_time"]')
      ?.getAttribute('content');
    pages.set(url, { doc, robots, redirect, indexable, lastmod });
  }
  return pages;
}

export function sitemapEntry(item, pages) {
  const page = pages.get(item.url);
  if (!page?.indexable) return undefined;
  return page.lastmod ? { ...item, lastmod: page.lastmod } : item;
}
