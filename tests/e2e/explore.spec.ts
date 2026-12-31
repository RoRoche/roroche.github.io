import { isolateComments } from './comments';
import { test, expect } from '@playwright/test';
import { isolateTalkEmbeds } from './talk-embeds';
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const book = base + '/books/#from-code-to-leadership';
const talk = base + '/talks/#code-less-lead-more';

test('editorial links and metadata work without JavaScript', async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await isolateTalkEmbeds(page);
  await page.goto(book);
  const cards = page.locator('.recommendations a');
  await expect(cards.first()).toHaveAttribute('href', talk);
  const urls = await cards.evaluateAll((links) =>
    links.map((a) => a.getAttribute('href')),
  );
  expect(urls.length).toBeLessThanOrEqual(4);
  expect(new Set(urls).size).toBe(urls.length);
  expect(urls).not.toContain(book);
  const data = JSON.parse(
    await page.locator('script[type="application/ld+json"]').innerText(),
  )['@graph'][1];
  expect(data.about).toContainEqual({
    '@type': 'Thing',
    name: 'Technical Leadership',
  });
  expect(data.mentions[0].url).toBe(new URL(talk, data.url).href);
  await cards.first().click();
  await page.locator('#code-less-lead-more summary').click();
  await expect(
    page.locator('#code-less-lead-more .recommendations a').first(),
  ).toHaveAttribute('href', book);
  await page.close();
});

test('topic links lead to scoped search with focus restoration', async ({
  page,
}) => {
  const study = base + '/case-studies/ci-cd-for-python-data-products/';
  await page.goto(study);
  await expect(
    page.locator('main a[href$="/talks/#quality-gates"]'),
  ).toHaveCount(1);
  await page.locator('.topic-badges a[href$="/topics/automation/"]').click();
  const badge = page.getByRole('button', { name: 'Search within this topic' });
  await badge.click();
  await expect(page.locator('#search-scope')).toContainText(
    'CI/CD & Automation',
  );
  await expect(page.locator('#matches a[href="' + study + '"]')).toBeVisible();
  await expect(page.locator('#matches a[href="' + book + '"]')).toHaveCount(0);
  await page.getByRole('searchbox').fill('Databricks');
  await expect(page.locator('#matches a[href="' + study + '"]')).toBeVisible();
  await page.getByRole('searchbox').fill('eoconfig');
  await expect(
    page.locator('#matches a[href$="/open-source/eoconfig/"]'),
  ).toHaveCount(0);
  await expect(page.locator('#search [role=status]')).not.toHaveText(
    'Searching…',
  );
  await page.getByRole('button', { name: 'Search everywhere' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('eoconfig');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(
    page.locator('#matches a[href$="/open-source/eoconfig/"]'),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(badge).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(page.locator('#search-scope')).toBeHidden();
  await page.getByRole('searchbox').fill('eoconfig');
  await expect(
    page.locator('#matches a[href$="/open-source/eoconfig/"]'),
  ).toBeVisible();
});

for (const width of [390, 1280]) {
  test('explore visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(book);
    const block = page.locator('.explore');
    const cards = block.locator('.recommendations a');
    await expect(cards.nth(1)).toBeVisible();
    const [first, second] = await cards.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect()),
    );
    if (width === 390) expect(second.top).toBeGreaterThan(first.bottom);
    else expect(second.left).toBeGreaterThan(first.right);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    // The remaining slots depend on the externally synced article catalog.
    await page.addStyleTag({
      content:
        '.recommendations a:nth-child(n+3),.back-to-top{display:none!important}',
    });
    await page.evaluate(() => document.fonts.ready);
    await expect(block).toHaveScreenshot('explore-' + width + '.png', {
      maxDiffPixels: 2,
    });
  });
}

test('case studies and articles do not recommend resources already cited', async ({
  page,
}) => {
  await isolateComments(page);
  await page.goto(base + '/articles/');
  const articles = await page
    .locator('.article-card a.article-image')
    .evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')!));
  for (const path of [
    ...articles,
    base + '/case-studies/java-releases-with-rultor/',
    base + '/case-studies/ci-cd-for-python-data-products/',
  ]) {
    await page.goto(path);
    const links = await page.locator('main a[href]').evaluateAll((nodes) =>
      nodes.map((node) => ({
        url: node.getAttribute('href'),
        card: !!node.closest('.recommendations'),
      })),
    );
    const cards = links.filter((link) => link.card).map((link) => link.url);
    expect(cards.length).toBeLessThanOrEqual(4);
    for (const url of cards)
      expect(
        links.filter((link) => link.url === url),
        path + ' ' + url,
      ).toHaveLength(1);
    if (path.includes('ai-is-eating-software'))
      expect(links.map((link) => link.url)).toContain(
        base + '/manifesto/#09-ownership',
      );
  }
  await page.goto(base + '/manifesto/');
  for (const group of await page.locator('.recommendations').all()) {
    expect(await group.locator('a').count()).toBeLessThanOrEqual(3);
  }
});
