import { globSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { DOMParser } from 'linkedom';
import { readPages, siteRoot } from './seo.mjs';

export function audit(dir, root) {
  const pages = readPages(dir, root);
  const files = new Map(
    globSync('**/*', { cwd: dir, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => {
        const path = join(f.parentPath, f.name);
        return [new URL(relative(dir, path), root).href, path];
      }),
  );
  const errors = [],
    warnings = [],
    titles = new Map(),
    descriptions = new Map();
  const fail = (url, message) => errors.push(url + ' — ' + message);
  const expected = new Map(),
    edges = new Map();
  if (!pages.get(root.href)?.indexable)
    fail(root.href, 'Missing indexable homepage');
  for (const [url, { doc, robots, redirect, indexable, lastmod }] of pages) {
    const links = new Set();
    edges.set(url, links);
    const error = (message) => fail(url, message);
    function checkLink(value, navigate = false) {
      const target = URL.parse(value, url);
      if (!target) return error('Invalid URL ' + value);
      if (target.origin !== root.origin) return;
      const fragment = target.hash.slice(1);
      target.search = target.hash = '';
      const page = pages.get(target.href);
      if (!page) {
        if (!files.has(target.href)) error('Broken link ' + value);
        return;
      }
      if (navigate) links.add(target.href);
      if (fragment) {
        try {
          if (!page.doc.getElementById(decodeURIComponent(fragment)))
            error('Missing fragment ' + value);
        } catch {
          error('Invalid fragment ' + value);
        }
      }
    }
    for (const el of doc.querySelectorAll('a[href]')) {
      const value = el.getAttribute('href');
      checkLink(value, true);
      const target = URL.parse(value, url);
      if (
        target &&
        ['https:', 'http:'].includes(target.protocol) &&
        target.origin !== root.origin
      ) {
        const rel = el.getAttribute('rel')?.split(/\s+/);
        if (
          el.getAttribute('target') !== '_blank' ||
          !rel?.includes('noopener') ||
          !rel.includes('noreferrer')
        )
          error('Unsafe external link ' + value);
      }
    }
    for (const el of doc.querySelectorAll(
      'img[src],script[src],link[rel="stylesheet"]',
    ))
      checkLink(el.getAttribute('src') ?? el.getAttribute('href'));
    if (doc.querySelectorAll('img:not([alt])').length)
      error('Missing image alt');
    if (url === new URL('404.html', root).href) {
      if (!/\bnoindex\b/i.test(robots) || !/\bnofollow\b/i.test(robots))
        error('404 must be noindex,nofollow');
      continue;
    }
    const canonical = doc.querySelectorAll('link[rel="canonical"]');
    if (redirect) {
      const dest = doc
        .querySelectorAll('meta[http-equiv="refresh" i]')[0]
        ?.getAttribute('content')
        ?.split(/url=/i)[1];
      const target = dest && URL.parse(dest, url)?.href;
      if (
        !pages.get(target)?.indexable ||
        canonical[0]?.getAttribute('href') !== target
      )
        error('Invalid redirect');
      continue;
    }
    if (canonical.length !== 1 || canonical[0]?.getAttribute('href') !== url)
      error('Invalid canonical');
    if (
      doc.querySelectorAll('h1').length !== 1 ||
      !doc.querySelectorAll('h1')[0].textContent.trim()
    )
      error('Expected one H1');
    if (!indexable) continue;
    expected.set(url, lastmod);
    function unique(nodes, value, field, seen, limit) {
      const text = value?.trim().replace(/\s+/g, ' ');
      if (nodes.length !== 1 || !text)
        return error('Missing or repeated ' + field);
      if (seen.has(text))
        error('Duplicate ' + field + ' with ' + seen.get(text));
      seen.set(text, url);
      if (text.length > limit)
        warnings.push(
          url +
            ' — ' +
            field +
            ' exceeds ' +
            limit +
            ' characters (' +
            text.length +
            ')',
        );
    }
    const title = doc.querySelectorAll('head > title'),
      description = doc.querySelectorAll('meta[name="description"]');
    unique(title, title[0]?.textContent, 'title', titles, 60);
    unique(
      description,
      description[0]?.getAttribute('content'),
      'description',
      descriptions,
      160,
    );
    for (const key of [
      'title',
      'description',
      'type',
      'url',
      'image',
      'image:alt',
      'locale',
      'site_name',
    ]) {
      const value = doc
        .querySelectorAll('meta[property="og:' + key + '"]')[0]
        ?.getAttribute('content')
        ?.trim();
      if (!value) error('Missing og:' + key);
      else if (key === 'url' && value !== url) error('Invalid og:url');
      else if (key === 'image' && (!URL.canParse(value) || !files.has(value)))
        error('Invalid og:image ' + value);
    }
    const schemas = doc.querySelectorAll('script[type="application/ld+json"]');
    if (!schemas.length) error('Missing JSON-LD');
    for (const el of schemas) {
      try {
        const data = JSON.parse(el.textContent);
        if (!data?.['@context'] || !(data['@type'] || data['@graph']?.length))
          error('Incomplete JSON-LD');
      } catch {
        error('Invalid JSON-LD');
      }
    }
  }
  const reached = new Set([root.href]);
  for (const url of reached)
    for (const link of edges.get(url) ?? []) reached.add(link);
  for (const url of expected.keys())
    if (!reached.has(url)) fail(url, 'Orphan page');
  const index = new URL('sitemap-index.xml', root).href;
  function read(url) {
    if (!files.has(url)) {
      fail(url, 'Missing file');
      return '';
    }
    return readFileSync(files.get(url), 'utf8');
  }
  const robots = new URL('robots.txt', root).href;
  if (read(robots).trim() !== 'User-agent: *\nAllow: /\n\nSitemap: ' + index)
    fail(robots, 'Invalid robots policy');
  const listed = new Set();
  const xmlFile = (url) =>
    new DOMParser().parseFromString(read(url), 'text/xml');
  const maps = xmlFile(index).querySelectorAll('sitemapindex > sitemap > loc');
  if (!maps.length) fail(index, 'Empty sitemap index');
  for (const map of maps) {
    const xml = xmlFile(map.textContent);
    for (const entry of xml.querySelectorAll('urlset > url')) {
      const url = entry.querySelector('loc')?.textContent;
      if (!expected.has(url) || listed.has(url))
        fail(url, 'Unexpected or repeated sitemap entry');
      listed.add(url);
      const modified = entry.querySelector('lastmod')?.textContent ?? '';
      if (
        modified !== (expected.get(url) ?? '') &&
        !(modified && Date.parse(modified) === Date.parse(expected.get(url)))
      )
        fail(url, 'Incorrect lastmod');
    }
  }
  for (const url of expected.keys())
    if (!listed.has(url)) fail(url, 'Missing sitemap entry');
  return {
    pages: pages.size,
    indexable: expected.size,
    listed: listed.size,
    errors,
    warnings,
  };
}

if (import.meta.main) {
  const report = audit(
    'dist',
    siteRoot(
      process.env.SITE_URL || 'https://roroche.github.io',
      process.env.BASE_PATH || '/',
    ),
  );
  mkdirSync('reports/seo', { recursive: true });
  writeFileSync(
    'reports/seo/audit.json',
    JSON.stringify(report, null, 2) + '\n',
  );
  for (const warning of report.warnings) console.warn('Warning:', warning);
  for (const error of report.errors) console.error('Error:', error);
  console.log(
    `SEO: ${report.pages} pages, ${report.indexable} indexable, ${report.listed} listed, ${report.errors.length} errors, ${report.warnings.length} warnings`,
  );
  if (report.errors.length) process.exitCode = 1;
}
