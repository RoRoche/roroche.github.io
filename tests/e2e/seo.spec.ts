import { projects } from '../../src/data/projects';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';

const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const site = process.env.SITE_URL ?? 'https://roroche.github.io';
test('unique page metadata and consistent social previews', async ({
  page,
  request,
}) => {
  await page.goto(base + '/articles/');
  const paths = await page
    .locator('.filters a:not([aria-current]), .article-card .article-image')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')!));
  const sections = [
    'home',
    'about',
    'articles',
    'open-source',
    'case-studies',
    'case-studies/java-releases-with-rultor',
    'case-studies/ci-cd-for-python-data-products',
    ...projects.map(({ name }) => 'open-source/' + name),
    'talks',
    'book',
    'contact',
    'manifesto',
  ];
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of [
    ...sections.map(
      (section) => base + (section === 'home' ? '/' : '/' + section + '/'),
    ),
    ...paths,
  ]) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const canonical = new URL(path, site).href;
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      canonical,
    );
    const title = await page.title();
    const meta = await page
      .locator('head meta')
      .evaluateAll((nodes) =>
        Object.fromEntries(
          nodes.map((node) => [
            node.getAttribute('name') ?? node.getAttribute('property'),
            node.getAttribute('content'),
          ]),
        ),
      );
    expect(titles.has(title), title).toBe(false);
    expect(descriptions.has(meta.description), path).toBe(false);
    titles.add(title);
    descriptions.add(meta.description);
    expect(meta.description).toMatch(/\S/);
    expect(meta).toMatchObject({
      author: 'Romain Rochegude',
      'og:site_name': 'Romain Rochegude',
      'og:locale': 'en_US',
      'og:url': canonical,
      'og:title': title,
      'og:description': meta.description,
      'twitter:title': title,
      'twitter:description': meta.description,
      'twitter:card': 'summary_large_image',
      'twitter:image': meta['og:image'],
      'twitter:image:alt': meta['og:image:alt'],
    });
    expect(meta['og:image:alt']).toMatch(/\S/);
    const image = new URL(meta['og:image']);
    if (!paths.includes(path)) {
      const section = path.slice(base.length + 1, -1) || 'home';
      expect(image.href).toBe(
        new URL(base + '/social/' + section.split('/').pop() + '.png', site)
          .href,
      );
    }
    if (image.origin === new URL(site).origin) {
      expect(image.pathname.startsWith(base + '/')).toBe(true);
      const response = await request.get(image.pathname);
      expect(response.ok(), image.href).toBe(true);
      const dimensions = await sharp(await response.body()).metadata();
      if (
        meta['og:image:width'] ||
        image.pathname.startsWith(base + '/social/')
      ) {
        expect(dimensions).toMatchObject({ width: 1200, height: 630 });
        expect(meta['og:image:width']).toBe('1200');
        expect(meta['og:image:height']).toBe('630');
      }
    }
  }
});
