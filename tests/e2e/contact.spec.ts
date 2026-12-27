import { test, expect } from '@playwright/test';
import { site } from '../../src/data/site';

const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const contact = base + '/contact/';

test('contact channels and contextual links work without JavaScript', async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(base + '/');
  await page.locator('header .contact-link').click();
  await expect(page.locator('header .contact-link')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(
    page.locator('footer').getByRole('link', { name: /Contact/ }),
  ).toHaveAttribute('href', contact);
  await expect(page.locator('form')).toHaveCount(0);
  for (const url of [
    site.github,
    site.linkedin,
    site.sessionize,
    'mailto:' + site.email,
  ]) {
    await expect(page.locator(`main a[href="${url}"]`)).toBeVisible();
  }
  for (const id of ['speaking', 'collaboration']) {
    await expect(
      page.locator('#' + id + ' a[href^="mailto:"]'),
    ).toHaveAttribute(
      'href',
      new RegExp('^mailto:' + site.email + '[?]subject='),
    );
  }
  for (const [path, fragment] of [
    ['/', ''],
    ['/about/', ''],
    ['/talks/', '#speaking'],
    ['/open-source/', '#collaboration'],
    ['/books/', '#collaboration'],
    ['/articles/', '#collaboration'],
  ]) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.contact-cta a')).toHaveAttribute(
      'href',
      contact + fragment,
    );
  }
  await page.locator('.article-card a').first().click();
  await expect(page.locator('.contact-cta a')).toHaveAttribute(
    'href',
    contact + '#collaboration',
  );
  await page.close();
});

test('contact navigation stays within the viewport', async ({ page }) => {
  await page.goto(contact);
  for (const width of [320, 375, 700, 701, 768, 920, 921, 1000, 1001, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await expect(page.locator('header .contact-link')).toBeInViewport();
  }
});

for (const [label, width] of [
  ['desktop', 1280],
  ['mobile', 390],
] as const) {
  test('contact visual: ' + label, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(contact);
    await page.addStyleTag({
      content: '.back-to-top,.footer-bottom {visibility:hidden}',
    });
    await expect(page).toHaveScreenshot('contact-' + label + '.png', {
      fullPage: true,
      maxDiffPixels: 2,
    });
  });
}
