import { expect, test } from '@playwright/test';
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const path = base + '/manifesto/';

test('manifesto works without scripting, including navigation, practice and PDF', async ({
  browser,
  request,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(base + '/');
  await page
    .locator('header nav')
    .getByRole('link', { name: 'Manifesto' })
    .click();
  await expect(page.locator('.values li')).toHaveCount(4);
  await expect(page.locator('.principle')).toHaveCount(12);
  const toc = page.locator('.contents nav a');
  await expect(toc).toHaveCount(14);
  for (const link of await toc.all()) {
    const target = await link.getAttribute('href');
    await expect(page.locator(`[id="${target!.slice(1)}"]`)).toHaveCount(1);
  }
  await toc.nth(1).click();
  const first = page.locator('.principle').first();
  await first.locator('summary').first().click();
  await expect(first.locator('li').first()).toBeVisible();
  for (const link of await page.locator('.sharing a[href*="linkedin"]').all()) {
    const share = new URL((await link.getAttribute('href'))!);
    const id = await link.evaluate((a) => a.closest('article')!.id);
    expect(share.searchParams.get('url')).toBe(
      new URL(
        path + '#' + id,
        process.env.SITE_URL || 'https://roroche.github.io',
      ).href,
    );
  }
  const pdf = await page
    .getByText('Download PDF', { exact: false })
    .getAttribute('href');
  expect(pdf).toBe(path + 'manifesto.pdf');
  const response = await request.get(pdf!);
  expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  await page.close();
});

test('mobile contents track the selected principle and copy its permalink', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(path);
  await page.locator('.contents summary').click();
  const target = page.locator('.contents a[href="#09-ownership"]');
  await target.click();
  await expect(target).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('.contents nav')).toBeHidden();
  await expect(page.locator('[id="09-ownership"] h2')).toBeInViewport();
  await page.locator('[id="09-ownership"] [data-copy]').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    page.url(),
  );
});

for (const [label, width] of [
  ['desktop', 1280],
  ['mobile', 390],
] as const) {
  test('manifesto visual: ' + label, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot('manifesto-' + label + '.png', {
      maxDiffPixels: 2,
    });
    for (const size of [320, 390, 768, 851, 1024, 1280]) {
      await page.setViewportSize({ width: size, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(size);
    }
  });
}
