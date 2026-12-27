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
  await page.getByText('Delivery ↓').click();
  await expect(page.locator('#delivery svg')).toHaveAccessibleName(
    'Delivery after a push to main',
  );
  await expect(page.locator('#delivery svg')).toHaveAccessibleDescription(
    /Local commit.*GitHub Pages/,
  );
  await expect(page.locator('#delivery img:visible')).toHaveCount(1);
  await page.getByText('Quality gates ↓').click();
  await expect(page.locator('#quality dd')).toHaveCount(8);
  await expect(page.locator('#quality h2')).toBeInViewport();
  await page.getByText('Results ↓').click();
  const validation = page.locator('#validation');
  await expect(validation.locator('.versions span')).toHaveCount(4);
  const json = validation.getByRole('link', { name: /JSON/ });
  if (await json.count()) {
    const response = await page.request.get((await json.getAttribute('href'))!);
    expect(response.ok()).toBe(true);
    const report = await response.json();
    expect(report.commit).toBe(process.env.QUALITY_COMMIT);
    expect(report.run).toBe(process.env.QUALITY_RUN);
    await expect(validation.locator('tbody tr')).toHaveCount(8);
    await expect(validation).toContainText(report.unit + ' unit tests');
    await expect(validation).toContainText(report.browser + ' browser tests');
  } else {
    await expect(validation).toContainText('No matching validation report');
    await expect(validation.locator('table')).toHaveCount(0);
  }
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
    await expect(page.locator('#validation .versions')).toHaveScreenshot(
      'versions-' + width + '.png',
      { maxDiffPixels: 2 },
    );
    for (const id of ['delivery', 'quality']) {
      await expect(page.locator('#' + id)).toHaveScreenshot(
        id + '-' + width + '.png',
        { maxDiffPixels: 2 },
      );
    }
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(page.locator('#delivery img:visible')).toHaveAttribute(
      'src',
      path + 'light.svg',
    );
    await expect(page.locator('#delivery .drawing').first()).toHaveScreenshot(
      'architecture-light-' + width + '.png',
      { maxDiffPixels: 2 },
    );
  });
}
