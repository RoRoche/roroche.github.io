import { expect, test } from '@playwright/test';

const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');

test('mobile navigation keeps its height while controls initialize and reuses the preloaded font', async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 850 });
  const fonts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fonts.push(request.url());
  });
  let resume!: () => void;
  const ready = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route('**/*.js', async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto(base + '/articles/', { waitUntil: 'commit' });
  const main = page.locator('main');
  await expect(main).toBeAttached();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const before = await main.evaluate((el) => el.getBoundingClientRect().top);
  resume();
  await expect(page.locator('#search-trigger')).toBeVisible();
  await expect(page.locator('[data-theme-toggle]')).toBeVisible();
  expect(await main.evaluate((el) => el.getBoundingClientRect().top)).toBe(
    before,
  );
  const preload = page.locator('link[rel="preload"][as="font"]');
  await expect(preload).toHaveAttribute('crossorigin', 'anonymous');
  expect(fonts).toEqual([
    await preload.evaluate((el: HTMLLinkElement) => el.href),
  ]);
});
