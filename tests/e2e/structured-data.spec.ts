import { expect, test, type Page } from '@playwright/test';

import { topics } from '../../src/data/topics';

const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const selector = 'head script[type="application/ld+json"]';

async function readGraph(page: Page) {
  const script = page.locator(selector);
  await expect(script).toHaveCount(1);
  const data = JSON.parse((await script.textContent())!);
  expect(data['@context']).toBe('https://schema.org');
  const [person, ...entities] = data['@graph'];
  expect(person).toMatchObject({
    '@type': 'Person',
    '@id': expect.stringMatching(/^https?:\/\/.+#person$/),
    jobTitle: 'Software Architect & IT Technical Manager',
    worksFor: { name: 'Accenture' },
    affiliation: { name: 'ISIMA' },
  });
  expect(person.sameAs).toHaveLength(5);
  expect(person.knowsAbout).toEqual(
    expect.arrayContaining([
      ...Object.values(topics).map(([name]) => name),
      'Java',
      'Generative AI',
      'Mentoring',
    ]),
  );
  expect(new Set(person.knowsAbout).size).toBe(person.knowsAbout.length);
  expect(entities.length).toBeGreaterThan(0);
  for (const entity of entities) {
    expect(entity.author ?? entity.performer ?? entity.mainEntity).toEqual({
      '@id': person['@id'],
    });
  }
  return entities;
}

for (const [path, type] of [
  ['/', 'WebSite'],
  ['/about/', 'ProfilePage'],
  ['/books/', 'Book'],
  ['/contact/', 'ContactPage'],
  ['/manifesto/', 'CreativeWork'],
  ['/case-studies/', 'CollectionPage'],
  ['/case-studies/java-releases-with-rultor/', 'Article'],
  ['/case-studies/ci-cd-for-python-data-products/', 'Article'],
  ['/articles/', 'CollectionPage'],
  ['/talks/', 'Event'],
  ['/open-source/', 'SoftwareSourceCode'],
]) {
  test('structured data for ' + path, async ({ page }) => {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' });
    const entities = await readGraph(page);
    if (type === 'Event')
      expect(
        entities.some(
          (entity: Record<string, string>) => entity['@type'] === 'Event',
        ),
      ).toBe(true);
    for (const entity of entities) {
      if (type === 'Event' && entity['@type'] === 'CreativeWork') {
        expect(entity.inLanguage).toBe('fr');
        await expect(
          page
            .locator('#available')
            .getByText(entity.name, { exact: true })
            .filter({ visible: true }),
        ).toHaveCount(1);
        continue;
      }
      expect(entity['@type']).toBe(type);
      if (type === 'SoftwareSourceCode') {
        expect(entity.codeRepository).toBe(
          'https://github.com/RoRoche/' + entity.name,
        );
      } else if (type === 'Book') {
        const canonical = await page
          .locator('link[rel=canonical]')
          .getAttribute('href');
        const anchor = new URL(entity.url).hash;
        expect(anchor).toMatch(/^#[a-z0-9-]+$/);
        expect(entity.url).toBe(canonical + anchor);
        await expect(page.locator(anchor + ' h2').first()).toHaveText(
          entity.name,
        );
      } else if (type === 'Event') {
        expect(entity.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      } else {
        expect(entity.url).toBe(
          await page.locator('link[rel=canonical]').getAttribute('href'),
        );
      }
    }
  });
}

test('published article metadata matches the page', async ({ page }) => {
  await page.goto(base + '/articles/');
  const url = await page
    .locator('.article-card a')
    .first()
    .getAttribute('href');
  await page.goto(url!, { waitUntil: 'domcontentloaded' });
  const [post] = await readGraph(page);
  for (const [field, value] of Object.entries({
    'og:type': 'article',
    'article:published_time': post.datePublished,
    'article:section': post.articleSection,
    'article:author': new URL(base + '/about/', post.url).href,
    'og:description': post.description,
  })) {
    await expect(page.locator(`meta[property="${field}"]`)).toHaveAttribute(
      'content',
      value,
    );
  }
  expect(
    await page
      .locator('meta[property="article:tag"]')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('content')),
      ),
  ).toEqual(post.keywords);
  expect(post).toMatchObject({
    '@type': 'BlogPosting',
    headline: await page.locator('h1').innerText(),
    url: await page.locator('link[rel=canonical]').getAttribute('href'),
    image: await page
      .locator('meta[property="og:image"]')
      .getAttribute('content'),
    datePublished: expect.stringMatching(/^\d{4}-\d{2}-\d{2}/),
  });
});

test('no structured data on the noindex error page', async ({ page }) => {
  await page.goto(base + '/404.html');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute(
    'content',
    /noindex/,
  );
  await expect(page.locator(selector)).toHaveCount(0);
});

test('only categories with published articles are indexable', async ({
  page,
}) => {
  await page.goto(base + '/articles/');
  const paths = await page
    .locator('.filters a:not([aria-current])')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')!));
  expect(paths.length).toBeGreaterThan(0);
  for (const path of paths) {
    await page.goto(path);
    const robots = page.locator('meta[name=robots]');
    if (
      await page
        .locator('.article-card')
        .filter({ hasNotText: 'Draft preview' })
        .count()
    ) {
      await expect(robots).toHaveCount(0);
      const [collection] = await readGraph(page);
      expect(collection['@type']).toBe('CollectionPage');
    } else {
      await expect(robots).toHaveAttribute('content', 'noindex, follow');
      await expect(page.locator(selector)).toHaveCount(0);
    }
  }
});

test('topic metadata matches the directory and every published resource', async ({
  page,
}) => {
  const directory = base + '/topics/';
  const descriptions = new Set<string>();
  const titles = new Set<string>();
  const kinds: Record<string, string> = {
    articles: 'BlogPosting',
    projects: 'SoftwareSourceCode',
    talks: 'CreativeWork',
    'case-studies': 'Article',
    principles: 'CreativeWork',
    book: 'Book',
  };
  for (const id of ['', ...Object.keys(topics)]) {
    const path = id ? directory + id + '/' : directory;
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const [collection] = await readGraph(page);
    const canonical = (await page
      .locator('link[rel=canonical]')
      .getAttribute('href'))!;
    expect(new URL(canonical).pathname).toBe(path);
    const description = (await page
      .locator('meta[name=description]')
      .getAttribute('content'))!;
    expect(description.trim()).not.toBe('');
    const name = id
      ? (await page.locator('h1').innerText()).trim().replace(/\.$/, '')
      : 'Software Engineering Topics';
    const title = name + ' — Romain Rochegude';
    await expect(page).toHaveTitle(title);
    await expect(
      page.locator('meta[property="og:description"]'),
    ).toHaveAttribute('content', description);
    titles.add(title);
    descriptions.add(description);
    expect(collection).toMatchObject({
      '@type': 'CollectionPage',
      name,
      url: canonical,
      description,
      inLanguage: 'en',
    });
    if (id)
      expect(collection.about).toMatchObject({
        '@type': 'DefinedTerm',
        name,
        description: expect.stringMatching(/\S/),
      });
    const trail = [base + '/', directory, ...(id ? [path] : [])];
    expect(collection.breadcrumb).toEqual({
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((link, index) => ({
        '@type': 'ListItem',
        name: ['Home', 'Engineering Topics', name][index],
        position: index + 1,
        item: new URL(link, canonical).href,
      })),
    });
    const visible = await page
      .locator(id ? '.topic-group a' : '.topic-pillar .topic-card')
      .evaluateAll((nodes) =>
        nodes.map((node) => ({
          path: node.getAttribute('href')!,
          name: (node.querySelector('h3') ?? node)
            .textContent!.trim()
            .replace(/→$/, '')
            .trim(),
          kind: node.closest('.topic-group')?.id,
        })),
      );
    if (!id) expect(visible).toHaveLength(12);
    expect(new Set(visible.map((item) => item.path)).size).toBe(visible.length);
    expect(collection.mainEntity).toMatchObject({
      '@type': 'ItemList',
      numberOfItems: visible.length,
      itemListElement: visible.map(({ path, name, kind }, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': kind ? kinds[kind] : 'CollectionPage',
          name,
          url: new URL(path, canonical).href,
        },
      })),
    });
  }
  expect(titles.size).toBe(13);
  expect(descriptions.size).toBe(13);
});
