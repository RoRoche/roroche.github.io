import { expect, test, type Page } from '@playwright/test';

async function openExample(page: Page) {
  const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
  await page.goto(base + '/articles/');
  const paths = await page
    .locator('.article-card .article-image')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')!));
  for (const path of paths) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    if (
      (
        await page.locator('[data-article-body] pre > code').allTextContents()
      ).some((text) => text.includes('\n'))
    )
      return;
  }
  throw new Error('Expected a published article with a code block');
}

test('article code preserves whitespace and only copies the selected block', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value: string) => {
          document.body.dataset.copied = value;
        },
      },
    }),
  );
  await openExample(page);
  const blocks = page.locator('[data-article-body] pre > code');
  const buttons = page.getByRole('button', { name: /Copy code block/ });
  await expect(buttons).toHaveCount(await blocks.count());
  const index = (await blocks.allTextContents()).findIndex((text) =>
    text.includes('\n'),
  );
  const source = await blocks.nth(index).textContent();
  expect(source).toContain('\n');
  await buttons.nth(index).press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-copied', source!);
  await expect(buttons.nth(index)).toHaveText('Copied');
  await expect(buttons.nth(index)).toHaveText('Copy');
});

test('article code stays selectable when clipboard permission is denied', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw new Error('Denied');
        },
      },
    }),
  );
  await openExample(page);
  const button = page.getByRole('button', {
    name: 'Copy code block 1',
    exact: true,
  });
  await button.click();
  await expect(button).toHaveText('Copy manually');
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
    await page.locator('[data-article-body] pre > code').first().textContent(),
  );
});

test('article copy toolbar on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openExample(page);
  const bar = page.locator('.code-bar').first();
  await expect(bar).toBeVisible();
  await bar
    .locator('span')
    .first()
    .evaluate((node) => (node.textContent = 'java'));
  await page.evaluate(() => document.fonts.ready);
  // Different article lengths can put the toolbar between device pixels.
  // Align its top edge without changing the toolbar's size or typography.
  await bar.evaluate((node: HTMLElement) => {
    const { top } = node.getBoundingClientRect();
    node.style.position = 'relative';
    node.style.top = Math.round(top) - top + 'px';
  });
  await expect(bar).toHaveScreenshot('copy-mobile.png', { maxDiffPixels: 2 });
});
