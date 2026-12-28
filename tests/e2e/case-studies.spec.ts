import { expect, test } from '@playwright/test';
const root =
  (process.env.BASE_PATH ?? '/').replace(/\/+$/, '') + '/case-studies/';
const ids = ['java-releases-with-rultor', 'ci-cd-for-python-data-products'];

test('case studies navigation, contents and diagrams work without scripts', async ({
  browser,
  request,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(root);
  await expect(
    page.locator('header nav a[href$="/open-source/"] + a'),
  ).toHaveText('Case Studies');
  await expect(page.locator('.study-card')).toHaveCount(ids.length + 1);
  await page.getByRole('link', { name: 'Engineering This Website' }).click();
  await expect(page.locator('.engineering .page-intro')).toContainText(
    'Case study',
  );
  await page.getByText('← All case studies').click();
  for (const id of ids) {
    await page.locator('.study-card a[href="' + root + id + '/"]').click();
    await expect(page.locator('header nav [aria-current]')).toHaveText(
      'Case Studies',
    );
    const links = page.locator('.toc a');
    await expect(links).toHaveCount(9);
    for (const link of await links.all())
      await expect(
        page.locator((await link.getAttribute('href'))!),
      ).toHaveCount(1);
    for (const theme of ['dark', 'light']) {
      const result = await request.get(root + id + '/' + theme + '.svg');
      expect(result.headers()['content-type']).toContain('image/svg+xml');
      const svg = await result.text();
      expect(svg).toContain('<svg');
      expect(svg).not.toMatch(/@import|<script/);
    }
    for (const width of [320, 390, 768, 851, 920, 1001, 1280]) {
      await page.setViewportSize({ width, height: 880 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await page.locator('.article-header a').click();
  }
  await page.close();
});

test('case study diagrams follow the theme and reading progress follows the scroll', async ({
  page,
}) => {
  await page.goto(root + ids[0] + '/');
  await expect(page.locator('.study-diagram .dark')).toBeVisible();
  await page.locator('.theme-toggle').click();
  await expect(page.locator('.study-diagram .light')).toBeVisible();
  await expect(page.locator('.study-diagram .dark')).toBeHidden();
  await page.locator('.toc a[href="#results"]').click();
  await expect(page.locator('#results')).toBeInViewport();
  await expect
    .poll(() =>
      page
        .locator('.back-to-top')
        .evaluate((el) =>
          Number(getComputedStyle(el).getPropertyValue('--scroll-progress')),
        ),
    )
    .toBeGreaterThan(0);
  await expect(page.locator('.code-bar button')).toHaveCount(2);
});
for (const width of [390, 1280]) {
  test('case studies visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 880 });
    await page.goto(root);
    await page.addStyleTag({ content: '.back-to-top {visibility:hidden}' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.studies')).toHaveScreenshot(
      'catalogue-' + width + '.png',
      { maxDiffPixels: 2 },
    );
    for (const id of ids) {
      await page.goto(root + id + '/');
      await page.addStyleTag({ content: '.back-to-top {visibility:hidden}' });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('.study-diagram')).toHaveScreenshot(
        id + '-' + width + '.png',
        { maxDiffPixels: 2 },
      );
    }
  });
}
