import { expect, test, type Page } from '@playwright/test';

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
  expect(person.knowsAbout).toHaveLength(16);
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
  ['/book/', 'Book'],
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
