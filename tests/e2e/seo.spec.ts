import decks from '../../src/data/decks.json' with { type: 'json' };
import { topics } from '../../src/data/topics';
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
  paths.push(...Object.keys(topics).map((id) => base + '/topics/' + id + '/'));
  const sections = [
    'home',
    'topics',
    'about',
    'articles',
    'open-source',
    'case-studies',
    'case-studies/java-releases-with-rultor',
    'case-studies/ci-cd-for-python-data-products',
    ...projects.map(({ name }) => 'open-source/' + name),
    'talks',
    'books',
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
    if (paths.includes(path)) {
      const prefix = path.startsWith(base + '/topics/')
        ? 'topic'
        : path.includes('/articles/category/')
          ? 'category'
          : 'article';
      expect(image.pathname).toBe(
        base + '/social/' + prefix + '-' + path.split('/').at(-2) + '.png',
      );
    } else {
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

test('each talk has two distinct downloadable social cards', async ({
  request,
}) => {
  for (const deck of decks) {
    const images = [];
    for (const lang of ['en', 'fr']) {
      const result = await request.get(
        base + '/social/talk-' + deck.id + '-' + lang + '.png',
      );
      expect(result.ok()).toBe(true);
      const png = await result.body();
      expect(await sharp(png).metadata()).toMatchObject({
        width: 1200,
        height: 630,
        format: 'png',
      });
      images.push(png);
    }
    expect(images[0].equals(images[1])).toBe(false);
  }
});

test('article cards select mobile covers and reserve high priority for the first image', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + '/articles/');
  const images = page.locator('.article-image img');
  await expect(images.first()).toHaveAttribute('fetchpriority', 'high');
  await expect(
    page.locator('.article-image img[fetchpriority="high"]'),
  ).toHaveCount(1);
  for (const img of await images.all()) {
    if (await img.getAttribute('srcset')) {
      await img.scrollIntoViewIfNeeded();
      await expect(img).toHaveAttribute('srcset', /400\.webp 400w/);
      await expect
        .poll(() => img.evaluate((el: HTMLImageElement) => el.currentSrc))
        .toContain('/400.avif');
    } else {
      await expect(img).not.toHaveAttribute('sizes');
    }
  }
  await expect
    .poll(() =>
      images.first().evaluate((el: HTMLImageElement) => el.naturalWidth),
    )
    .toBeGreaterThan(0);
});
