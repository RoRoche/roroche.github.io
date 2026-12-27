import { isolateTalkEmbeds } from './talk-embeds';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
test.beforeEach(async ({ page }) => {
  await page.goto(base + '/contact/');
  await page.getByRole('button', { name: /^Search/ }).click();
});
test('search shortcuts, focus return and bilingual talk', async ({ page }) => {
  const field = page.getByRole('searchbox');
  await expect(field).toBeFocused();
  await field.press('Shift+Tab');
  await expect(page.locator('#suggestions a').last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await field.press('Escape');
  await expect(page.locator('#search-trigger')).toBeFocused();
  await page.keyboard.press('Control+k');
  await field.fill('méritent mieux');
  const links = page.locator('#matches a[href$="#beyond-assert-equals"]');
  await expect(links).toHaveCount(1);
  await expect(links).toContainText('Your Java tests');
  await expect(links.locator('mark').first()).toBeVisible();
  await field.press('ArrowDown');
  await expect(links).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await isolateTalkEmbeds(page);
  await field.press('Enter');
  await expect(page.locator('#beyond-assert-equals')).toHaveAttribute(
    'open',
    '',
  );
});
test('search aliases, filters and empty states', async ({ page }) => {
  const field = page.getByRole('searchbox');
  await field.fill('EO');
  await page
    .locator('#kinds button')
    .filter({ hasText: /Projects \(\d+\)/ })
    .click();
  await expect(page.locator('#matches')).toContainText('eorules');
  await expect(page.locator('#matches small').first()).toHaveText('Projects');
  for (const term of ['zqyxnomatch', '!!!']) {
    await field.fill(term);
    await expect(page.locator('#search [role=status]')).toContainText(
      'No results',
    );
  }
  await field.fill('>switch');
  await field.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.keyboard.press('/');
  await field.fill('Databricks');
  await expect(page.locator('#matches')).toContainText(
    'Python Data Engineering',
  );
  expect(
    (await new AxeBuilder({ page }).include('#search').analyze()).violations,
  ).toEqual([]);
});
for (const width of [390, 1280]) {
  test('search visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.getByRole('searchbox').fill('>');
    const dialog = page.locator('#search');
    await expect(dialog.locator('a[download]')).toHaveCount(3);
    expect(
      (await new AxeBuilder({ page }).include('#search').analyze()).violations,
    ).toEqual([]);
    await page.evaluate(() => document.fonts.ready);
    await expect(dialog).toHaveScreenshot('search-' + width + '.png', {
      maxDiffPixels: 2,
    });
  });
}

test('topic suggestions rank the exact guide first and keep one result per guide', async ({
  page,
}) => {
  const field = page.getByRole('searchbox');
  const suggestions = page.locator('.search-pillars button');
  await expect(suggestions).toHaveCount(12);
  for (const button of await suggestions.all()) {
    const id = await button.getAttribute('data-icon');
    await button.click();
    const link = page.locator('#matches a').first();
    await expect(link).toHaveAttribute('href', base + '/topics/' + id + '/');
    await expect(link.locator('svg')).toHaveCount(1);
    await expect(
      page.locator('#matches a[href="' + base + '/topics/' + id + '/"]'),
    ).toHaveCount(1);
    await field.fill('');
  }
});

test('topic search finds French queries, convictions and reading references', async ({
  page,
}) => {
  const field = page.getByRole('searchbox');
  const first = page.locator('#matches a').first();
  await field.fill('tests par mutation');
  await expect(first).toHaveAttribute(
    'href',
    base + '/topics/mutation-testing/',
  );
  await expect(first).toContainText('Code coverage tells you');
  await field.fill('expérience développeur');
  await expect(first).toHaveAttribute(
    'href',
    base + '/topics/developer-experience/',
  );
  await field.fill('dette cognitive');
  await expect(page.locator('#matches a[href$="/topics/ai/"]')).toBeVisible();
  await field.fill('Yegor Bugayenko');
  await page
    .locator('#kinds button')
    .filter({ hasText: /Topics \(/ })
    .click();
  await expect(
    page.locator('#matches a[href$="/topics/open-source/"]'),
  ).toBeVisible();
  await expect(page.locator('#matches small').first()).toHaveText('Topics');
  await field.fill('Never ship code you cannot explain');
  await expect(page.locator('#matches a[href$="/topics/ai/"]')).toBeVisible();
});

for (const width of [390, 1280]) {
  test('topic suggestions visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const list = page.locator('.search-pillars');
    await expect(list.locator('section')).toHaveCount(4);
    expect(
      (await new AxeBuilder({ page }).include('#search').analyze()).violations,
    ).toEqual([]);
    await expect(list).toHaveScreenshot('pillars-' + width + '.png', {
      maxDiffPixels: 2,
    });
  });
}
test('Pagefind finds the engineering page by its tools', async ({ page }) => {
  await page.getByRole('searchbox').fill('Lighthouse Stryker');
  await expect(
    page.locator('#matches a[href="' + base + '/about-this-website/"]'),
  ).toContainText('Engineering This Website');
});
