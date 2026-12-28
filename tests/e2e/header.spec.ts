import { expect, test } from '@playwright/test';

const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
test.use({
  viewport: { width: 360, height: 800 },
  deviceScaleFactor: 1.6,
  hasTouch: true,
});

test('portrait navigation underlines the active section at fractional pixel scale', async ({
  page,
}) => {
  await page.goto(base + '/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  for (const name of ['Manifesto', 'Books']) {
    await nav.getByRole('link', { name }).tap();
    const active = nav.locator('a[aria-current="page"]');
    await expect(active).toHaveText(name);
    await page.evaluate(() => document.fonts.ready);
    await expect(nav).toHaveScreenshot(
      'portrait-' + name.toLowerCase() + '.png',
      { scale: 'device', maxDiffPixels: 2 },
    );
  }
});
