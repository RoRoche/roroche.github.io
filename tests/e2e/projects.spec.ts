import { test, expect } from '@playwright/test';
import { projects } from '../../src/data/projects';

const root =
  (process.env.BASE_PATH ?? '/').replace(/\/+$/, '') + '/open-source/';
for (const { name, examples } of projects) {
  test('project page ' + name, async ({ page }) => {
    await page.goto(root);
    await page
      .getByRole('link', { name: 'Explore ' + name, exact: true })
      .click();
    expect(new URL(page.url()).pathname).toBe(root + name + '/');
    const graph = JSON.parse(
      await page.locator('script[type="application/ld+json"]').innerText(),
    );
    const item = graph['@graph'].find(
      (node: { '@type': string }) => node['@type'] === 'SoftwareSourceCode',
    );
    expect(item.name).toBe(name);
    await expect(
      page
        .locator('.project-stats > div')
        .filter({ hasText: 'Stars' })
        .getByRole('link'),
    ).toHaveAttribute('href', `https://github.com/RoRoche/${name}`);
    expect(item.version).toMatch(/^\d+\.\d+\.\d+$/);
    await expect(page.locator('#installation code').first()).toContainText(
      '<version>' + item.version + '</version>',
    );
    await expect(page.locator('#installation details')).toHaveCount(
      name.endsWith('-plugin') ? 1 : 3,
    );
    for (const label of examples)
      await expect(
        page.getByRole('button', { name: 'Copy ' + label, exact: true }),
      ).toBeVisible();
    await expect(page.locator('#principles a').first()).toHaveAttribute(
      'href',
      /manifesto\/#/,
    );
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 840 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  });
}
test('project code copies the complete Maven example', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.goto(root + 'eorules/');
  await page.getByRole('button', { name: 'Copy Maven' }).click();
  await expect(page.locator('#installation [role=status]').first()).toHaveText(
    'Copied to clipboard',
  );
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await page.locator('#installation code').first().textContent(),
  );
});
test.describe('project without client scripts', () => {
  test.use({ javaScriptEnabled: false });
  test('native installation choices remain available', async ({ page }) => {
    await page.goto(root + 'eoconfig/');
    await page.getByText('Gradle Kotlin', { exact: true }).first().click();
    await expect(
      page.locator('#installation details').nth(1).locator('code'),
    ).toBeVisible();
    await expect(page.locator('.sample button:visible')).toHaveCount(0);
  });
});
for (const width of [390, 1440]) {
  for (const name of ['', ...projects.map((p) => p.name)]) {
    test(
      'project visual: ' + (name || 'catalogue') + ' ' + width,
      async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(root + (name ? name + '/' : ''));
        await page.addStyleTag({
          content: '.back-to-top { visibility: hidden }',
        });
        await page.evaluate(() => document.fonts.ready);
        if (!name)
          await page
            .locator('[data-live]')
            .evaluateAll((nodes) =>
              nodes.forEach(
                (n) => (n.textContent = 'Maven 1.0.0 · Java 21 · 12 stars'),
              ),
            );
        await expect(
          page.locator(name ? '.product-intro' : '.project-grid'),
        ).toHaveScreenshot((name || 'catalogue') + '-' + width + '.png', {
          maxDiffPixels: 2,
        });
      },
    );
  }
}
