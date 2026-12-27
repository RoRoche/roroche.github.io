import { test, expect } from '@playwright/test';
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const path = base + '/books/';
const id = 'from-code-to-leadership';
test('the legacy book URL and the outline work without JavaScript', async ({
  browser,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 820 },
  });
  await page.goto(base + '/book/');
  await expect(page).toHaveURL(new RegExp(path + '$'));
  await expect(
    page.getByRole('navigation').first().getByRole('link', { name: 'Books' }),
  ).toHaveAttribute('aria-current', 'page');
  const book = page.locator('#' + id);
  await expect(book.locator('h2').first()).toHaveText(
    'From Code to Leadership',
  );
  await expect(book.locator('.book-copy')).toContainText('Writing in progress');
  await expect(book.locator('.readers h4')).toHaveCount(4);
  await expect(book.locator('.story')).toContainText('future of software');
  await expect(
    book.getByText('Follow my writing journey on LinkedIn'),
  ).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/romain-rochegude-4750503b',
  );
  await expect(page.getByText('Share your thoughts')).toHaveAttribute(
    'href',
    base + '/contact/#collaboration',
  );
  await expect(book.locator('.topic-badges a')).toHaveCount(4);
  await book.locator('summary').click();
  await expect(book.locator('li h4')).toHaveCount(5);
  await expect(book.locator('li h4').last()).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.close();
});
test('book metadata, search and navigation reference the public edition', async ({
  page,
  request,
}) => {
  await page.goto(path);
  const graph = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  )['@graph'];
  const book = graph.find(
    (item: { name: string }) => item.name === 'From Code to Leadership',
  );
  expect(book).toMatchObject({
    '@type': 'Book',
    creativeWorkStatus: 'Writing in progress',
    inLanguage: 'English',
  });
  expect(book.datePublished).toBeUndefined();
  expect((await request.get(new URL(book.image).pathname)).ok()).toBeTruthy();
  const sitemap = await (await request.get(base + '/sitemap-0.xml')).text();
  expect(sitemap).toContain(path + '</loc>');
  expect(sitemap).not.toContain('/book/</loc>');
  await page.getByRole('button', { name: /^Search/ }).click();
  await page.getByRole('searchbox').fill('From Code to Leadership');
  await expect(
    page.locator('#matches a[href="' + path + '#' + id + '"]'),
  ).toBeVisible();
});
for (const width of [390, 1280]) {
  test('books visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await page.addStyleTag({ content: '.back-to-top{visibility:hidden}' });
    await page.evaluate(() => document.fonts.ready);
    const cover = page.locator('.jacket img');
    await cover.evaluate((img: HTMLImageElement) => img.decode());
    const bounds = await cover.boundingBox();
    expect(bounds!.x).toBeGreaterThan(0);
    expect(bounds!.x + bounds!.width).toBeLessThan(width);
    await expect(page.locator('.book-feature')).toHaveScreenshot(
      'cover-' + width + '.png',
      { maxDiffPixels: 2 },
    );
    await page.locator('.outline summary').click();
    await page.mouse.move(0, 0);
    await expect(page.locator('.outline')).toHaveScreenshot(
      'outline-' + width + '.png',
      { maxDiffPixels: 2 },
    );
  });
}
