import { expect, test } from '@playwright/test';
import { isolateTalkEmbeds } from './talk-embeds';

const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
test('the homepage associates its visible author with the canonical website', async ({
  page,
}) => {
  await page.goto(base + '/');
  const name = 'Romain Rochegude';
  await expect(page.locator('.hero-description')).toContainText(name);
  await expect(page.locator('meta[name=description]')).toHaveAttribute(
    'content',
    /^Romain Rochegude/,
  );
  const [person, website] = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  )['@graph'];
  expect(person.name).toBe(name);
  expect(website).toMatchObject({
    name,
    author: { '@id': person['@id'] },
    url: await page.locator('link[rel=canonical]').getAttribute('href'),
  });
  for (const [key, meta] of [
    ['GOOGLE_SITE_VERIFICATION', 'google-site-verification'],
    ['BING_SITE_VERIFICATION', 'msvalidate.01'],
  ]) {
    const tag = page.locator('meta[name="' + meta + '"]');
    if (process.env[key])
      await expect(tag).toHaveAttribute('content', process.env[key]!);
    else await expect(tag).toHaveCount(0);
  }
});
test('architecture references open separately without scripts', async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(base + '/manifesto/');
  for (const [id, title] of [
    ['01-continuous-feedback', 'Architecture for Flow'],
    ['03-simplicity', 'Clean Architecture'],
  ]) {
    const link = page.locator('[id="' + id + '"] a').filter({ hasText: title });
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  }
  await page.close();
});
for (const [width, height] of [
  [390, 844],
  [915, 412],
]) {
  test('mobile frames ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await isolateTalkEmbeds(page);
    for (const [route, selector] of [
      ['articles', '.article-card'],
      ['talks', '.speaker-profile-card'],
    ]) {
      await page.goto(base + '/' + route + '/');
      const card = page.locator(selector).first();
      await expect(card).toHaveCSS('border-radius', '0px');
      await expect(card).toHaveCSS('border-top-width', '3px');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await expect(
      page.locator('#mutation-testing summary strong:visible'),
    ).toHaveText('Your tests are lying to you 🧬');
    await expect(
      page
        .locator('.talk-timeline-title')
        .filter({ hasText: 'Your tests are lying to you 🧬' }),
    ).toHaveCount(1);
    await page.addStyleTag({ content: '.back-to-top{visibility:hidden}' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.speaker-profile-card')).toHaveScreenshot(
      'sessionize-' + width + '.png',
    );
    await page.locator('.talk-timeline-item').first().click();
    await expect(page.locator('.talk-detail-panel.is-active')).toHaveCSS(
      'border-radius',
      '0px',
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

test('late Sessionize links open in a separate tab', async ({ page }) => {
  await isolateTalkEmbeds(page);
  await page.goto(base + '/talks/');
  const embed = page.locator('.speaker-profile-embed');
  await embed.evaluate((el) => {
    const a = document.createElement('a');
    a.href = 'https://sessionize.com/example/';
    a.textContent = 'External session';
    el.append(a);
  });
  const a = embed.getByText('External session');
  await expect(a).toHaveAttribute('target', '_blank');
  await expect(a).toHaveAttribute('rel', 'noopener noreferrer');
});
