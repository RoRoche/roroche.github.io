import { test, expect } from '@playwright/test';

const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const path = base + '/about-this-website/';
test('the engineering page and source references work without scripts', async ({
  browser,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 820 },
  });
  await page.goto(base + '/about/');
  for (const area of ['main', 'footer']) {
    await expect(
      page
        .locator(area)
        .getByRole('link', { name: /How this website is built/ }),
    ).toHaveAttribute('href', path);
  }
  await page
    .locator('footer')
    .getByRole('link', { name: /How this website is built/ })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Engineering This Website',
  );
  await expect(page.locator('#architecture li a')).toHaveCount(7);
  await page.getByText('AI and ownership ↓').click();
  await expect(page.locator('#ai h2')).toBeInViewport();
  await expect(page.locator('#ai')).not.toContainText(/Copilot|Codex/i);
  await expect(page.locator('#privacy a')).toHaveAttribute(
    'href',
    base + '/topics/#learning-paths',
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.close();
});
for (const width of [390, 1280]) {
  test('website visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await page.addStyleTag({ content: '.back-to-top{visibility:hidden}' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.engineering .page-intro')).toHaveScreenshot(
      'intro-' + width + '.png',
      { maxDiffPixels: 2 },
    );
    await expect(page.locator('#architecture li').first()).toHaveScreenshot(
      'decision-' + width + '.png',
      { maxDiffPixels: 2 },
    );
  });
}
