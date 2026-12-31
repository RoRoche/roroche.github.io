import { isolateComments } from './comments';
import { expect, test } from '@playwright/test';

const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const articles = base + '/articles/';
const article = articles + 'why-quality-makes-you-faster/';
const feed = base + '/rss.xml';

test('RSS links work without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  for (const path of [articles, article]) {
    await page.goto(path);
    await expect(
      page.getByRole('link', { name: /Open RSS feed/ }),
    ).toHaveAttribute('href', feed);
    await expect(page.locator('.feed-subscription button')).toBeHidden();
  }
  const response = await page.request.get(feed);
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain('<rss version="2.0"');
  await page.close();
});

test('RSS buttons copy the absolute feed URL and reset', async ({ page }) => {
  await isolateComments(page);
  await page.addInitScript(() => {
    let copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (text: string) => {
          copied = text;
        },
        readText: () => copied,
      },
    });
  });
  const xml = await (await page.request.get(feed)).text();
  const url = xml.match(/<atom:link href="([^"]+)"/)?.[1];
  expect(url).toMatch(/^https:\/\//);
  for (const path of [articles, article]) {
    await page.goto(path);
    const panel = page.locator('.feed-subscription');
    const button = panel.getByRole('button');
    await expect(button).toHaveText('Copy feed URL');
    await button.click();
    await expect(button).toHaveText('Copied ✓');
    await expect(panel.getByRole('status')).toHaveText('Copied to clipboard');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
    await expect(button).toHaveText('Copy feed URL');
  }
});

test('RSS URL remains selectable when clipboard access fails', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined }),
  );
  await page.goto(articles);
  await page.getByRole('button', { name: 'Copy feed URL' }).click();
  const url = page.locator('.feed-url');
  await expect(url).toBeVisible();
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
    await url.textContent(),
  );
});

for (const width of [390, 1280]) {
  test('RSS visual ' + width, async ({ page }) => {
    await isolateComments(page);
    await page.setViewportSize({ width, height: 900 });
    for (const [name, path] of [
      ['index', articles],
      ['article', article],
    ]) {
      await page.goto(path);
      // The isolated hook uses a shorter article. Keep its height out of the crop.
      await page.addStyleTag({
        content: `
        .back-to-top { visibility: hidden }
        @media (max-width: 700px) { .toc { display: none } }
        .article-header, [data-article-body] > :not(.feed-subscription) { display: none }
      `,
      });
      const block = page.locator('.feed-subscription');
      await expect(block.getByRole('button')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(block).toHaveScreenshot(
        'rss-' + name + '-' + width + '.png',
        { maxDiffPixels: 2 },
      );
    }
  });
}
