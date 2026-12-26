import { test, expect } from '@playwright/test';
import { isolateTalkEmbeds } from './talk-embeds';
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const book = base + '/book/';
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

test('topic badges open filtered Pagefind results and restore focus', async ({
  page,
}) => {
  const study = base + '/case-studies/ci-cd-for-python-data-products/';
  await page.goto(study);
  await expect(page.locator('.recommendations a').first()).toHaveAttribute(
    'href',
    base + '/talks/#quality-gates',
  );
  const badge = page.locator('[data-topic="CI/CD & Automation"]');
  await badge.click();
  await expect(page.getByRole('searchbox')).toHaveValue('CI/CD & Automation');
  await expect(page.locator('#matches a[href="' + study + '"]')).toBeVisible();
  await expect(page.locator('#matches a[href="' + book + '"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(badge).toBeFocused();
});

for (const width of [390, 1280]) {
  test('explore visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(book);
    const block = page.locator('.explore');
    const cards = block.locator('a');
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
