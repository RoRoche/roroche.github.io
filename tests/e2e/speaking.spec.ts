import { isolateTalkEmbeds } from './talk-embeds';
import { test, expect } from '@playwright/test';
import decks from '../../src/data/decks.json' with { type: 'json' };
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const path = base + '/talks/';
test('Speaking works without scripts or Sessionize', async ({
  browser,
  request,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await isolateTalkEmbeds(page);
  await page.goto(path);
  await expect(page.locator('header nav a[aria-current=page]')).toHaveText(
    'Speaking',
  );
  await expect(page.locator('#available details')).toHaveCount(decks.length);
  await expect(page.locator('[value=en]')).toBeChecked();
  for (const lang of ['en', 'fr'] as const) {
    await page.locator('.kit-language input[value=' + lang + ']').check();
    for (const deck of decks) {
      const item = page.locator('#' + deck.id);
      await expect(item.locator('summary strong:visible')).toHaveText(
        deck[lang].title,
      );
      if (lang === 'en') await item.locator('summary').click();
      await expect(item.locator('p:visible').first()).toHaveText(
        deck[lang].abstract[0],
      );
      if (deck.id === 'elegant-objects') {
        const abstract = item.locator('.abstract:visible');
        await expect(abstract.locator('em')).toHaveText(
          Array(3).fill('Elegant Objects'),
        );
        await expect(abstract.locator('em').first()).toHaveCSS(
          'font-style',
          'italic',
        );
        await expect(abstract).not.toContainText('_Elegant Objects_');
      }
      await expect(item.locator('.abstract a:visible')).toHaveAttribute(
        'href',
        base + '/contact/#speaking',
      );
    }
  }
  const links = page.locator('#media-kit a[download]');
  await expect(links).toHaveCount(4);
  for (const link of await links.all()) {
    const url = await link.getAttribute('href');
    const response = await request.get(url!);
    expect(response.ok()).toBe(true);
    if (url!.endsWith('pdf')) {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        link.click(),
      ]);
      expect(file.suggestedFilename()).toBe(url!.split('/').pop());
      expect(await file.failure()).toBeNull();
      expect(response.headers()['content-type']).toContain('application/pdf');
      expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
    } else expect(response.headers()['content-type']).toContain('image/jpeg');
  }
  await page.close();
});
test('Speaking copies both languages of the biographies and stage introduction', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text;
        },
      },
    }),
  );
  await isolateTalkEmbeds(page);
  await page.goto(path);
  for (const lang of ['en', 'fr']) {
    await page.locator('.kit-language input[value=' + lang + ']').check();
    const bios = page.locator('.bio:visible');
    await expect(bios).toHaveCount(3);
    for (const bio of await bios.all()) {
      await bio.locator('button').click();
      await expect(page.locator('body')).toHaveAttribute(
        'data-copied',
        (await bio.locator('p').textContent())!,
      );
    }
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
});
for (const width of [390, 1280]) {
  test('Speaking visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await isolateTalkEmbeds(page);
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: '.back-to-top{visibility:hidden}' });
    await expect(page.locator('.speaker-intro')).toHaveScreenshot(
      'speaking-' + width + '.png',
      { maxDiffPixels: 2 },
    );
    await expect(page.locator('.speaker-nav')).toHaveScreenshot(
      'language-' + width + '.png',
      { maxDiffPixels: 2 },
    );
    await expect(page.locator('#media-kit')).toHaveScreenshot(
      'media-kit-' + width + '.png',
      { maxDiffPixels: 2 },
    );
    await page.locator('.kit-language input[value=fr]').check();
    // The language switch can move a copy button under the pointer.
    await page.mouse.move(0, 0);
    await expect(page.locator('#media-kit')).toHaveScreenshot(
      'media-kit-fr-' + width + '.png',
      { maxDiffPixels: 2 },
    );
  });
}

test('mobile event gallery dots have usable targets beyond the visible markers', async ({
  page,
}) => {
  await isolateTalkEmbeds(page);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(path);
  const dots = page.locator('[data-event-gallery-dot]');
  await expect(dots.first()).toBeVisible();
  for (const dot of await dots.all()) {
    const box = await dot.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(24);
    expect(box!.height).toBeGreaterThanOrEqual(24);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  }
  await dots.nth(1).click({ position: { x: 3, y: 3 } });
  await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('[data-event-gallery-current]')).toHaveText('2');
});
