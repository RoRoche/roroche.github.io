import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { normalize } from './sync-articles.mjs';
import { readPages, siteRoot, sitemapEntry } from './seo.mjs';
import { audit } from './audit-seo.mjs';

const root = siteRoot('https://example.org', '/site');
const modified = '2026-03-04T00:00:00.000Z';
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'seo-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  function write(file, text) {
    const path = join(dir, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  write(
    'robots.txt',
    `User-agent: *\nAllow: /\n\nSitemap: ${root}sitemap-index.xml\n`,
  );
  write(
    'sitemap-index.xml',
    `<sitemapindex><sitemap><loc>${root}sitemap-0.xml</loc></sitemap></sitemapindex>`,
  );
  write('sitemap-0.xml', `<urlset><url><loc>${root}</loc></url></urlset>`);
  write('cover.png', 'image');
  const html = `<html><head><title>Home</title><link rel="canonical" href="${root}">
 <meta name="description" content="A page">
 ${Object.entries({
   title: 'Home',
   description: 'A page',
   type: 'website',
   url: root,
   image: root + 'cover.png',
   'image:alt': 'Cover',
   locale: 'en_US',
   site_name: 'Example',
 })
   .map(([k, v]) => `<meta property="og:${k}" content="${v}">`)
   .join('')}
 <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite"}</script></head>
 <body><h1 id="top">Home</h1><a href="#top">Top</a><img src="cover.png" alt=""></body></html>`;
  write('index.html', html);
  return { dir, write, html };
}
test('only explicit editorial updates become lastmod', (t) => {
  const post = {
    title: 'Test',
    description: 'Test',
    date: '2025-01-01',
    draft: false,
  };
  assert.equal(normalize(post, 'post').updated, undefined);
  assert.equal(
    normalize({ ...post, updated_at: '2026-03-04' }, 'post').updated,
    modified,
  );
  for (const updated_at of ['bad', '2024-01-01'])
    assert.throws(
      () => normalize({ ...post, updated_at }, 'post'),
      /updated_at/,
    );
  const { dir, write, html } = fixture(t);
  const item = { url: root.href };
  assert.deepEqual(sitemapEntry(item, readPages(dir, root)), item);
  write(
    'index.html',
    html.replace(
      '</head>',
      `<meta property="article:modified_time" content="${modified}"></head>`,
    ),
  );
  assert.equal(sitemapEntry(item, readPages(dir, root)).lastmod, modified);
  assert.match(audit(dir, root).errors.join(), /lastmod/);
  write(
    'sitemap-0.xml',
    `<urlset><url><loc>${root}</loc><lastmod>${modified}</lastmod></url></urlset>`,
  );
  assert.deepEqual(audit(dir, root).errors, []);
});
test('robots and sitemap respect the base path and omit non-public pages', (t) => {
  const { dir, write, html } = fixture(t);
  write('index.html', html.replace('<title>Home', '<title>' + 'x'.repeat(61)));
  write(
    'empty/index.html',
    '<meta name="robots" content="noindex,follow"><link rel="canonical" href="' +
      root +
      'empty/"><h1>Empty</h1>',
  );
  write('404.html', '<meta name="robots" content="noindex,nofollow">');
  write(
    'old/index.html',
    '<meta http-equiv="refresh" content="0;url=/site/"><link rel="canonical" href="' +
      root +
      '">',
  );
  const pages = readPages(dir, root);
  for (const path of ['empty/', 'old/', '404.html', 'cover.png'])
    assert.equal(sitemapEntry({ url: root + path }, pages), undefined);
  assert.deepEqual(audit(dir, root).errors, []);
  assert.equal(audit(dir, root).warnings.length, 1);
  write('robots.txt', 'Disallow: /');
  write(
    'sitemap-0.xml',
    `<urlset><url><loc>${root}empty/</loc></url></urlset>`,
  );
  const errors = audit(dir, root).errors.join();
  for (const problem of ['robots', 'Unexpected', 'Missing sitemap entry'])
    assert.ok(errors.includes(problem), errors);
});
test('audit reports metadata, broken links, duplicate and unreachable pages together', (t) => {
  const { dir, write, html } = fixture(t);
  write('orphan/index.html', html);
  write(
    'index.html',
    html
      .replace('alt=""', '')
      .replace('#top', '#absent')
      .replaceAll('cover.png', 'missing.png')
      .replace('{"@context"', '{bad')
      .replace('<h1', '<h1>Extra</h1><h1'),
  );
  const errors = audit(dir, root).errors.join();
  for (const problem of [
    'Duplicate title',
    'Duplicate description',
    'Orphan',
    'canonical',
    'og:url',
    'og:image',
    'H1',
    'alt',
    'JSON-LD',
    'Missing fragment',
    'Broken link',
  ])
    assert.ok(errors.includes(problem), errors);
});

test('external HTTP links must open separately while local anchors and mail links stay unrestricted', (t) => {
  const { dir, write, html } = fixture(t);
  const render = (attributes) =>
    write(
      'index.html',
      html.replace(
        '</body>',
        `<a href="mailto:test@example.org">Mail</a><a href="//other.example/" ${attributes}>Other</a></body>`,
      ),
    );
  render('');
  assert.match(audit(dir, root).errors.join(), /Unsafe external link/);
  render('target="_blank" rel="noopener noreferrer"');
  assert.deepEqual(audit(dir, root).errors, []);
});
