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
  await expect(
    validation.getByRole('heading', { name: 'External links' }),
  ).toBeVisible();
  const json = validation.getByRole('link', { name: /JSON/ });
  if (await json.count()) {
    const response = await page.request.get((await json.getAttribute('href'))!);
    expect(response.ok()).toBe(true);
    const report = await response.json();
    expect(report).not.toHaveProperty('timings');
    if (report.performance) {
      await expect(validation).toContainText('Technical SEO');
      await validation.locator('summary').click();
      await expect(validation.locator('details tbody tr')).toHaveCount(9);
      const table = validation.locator('details table');
      expect(
        await table.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      expect(Object.keys(report.performance)).toEqual([
        'FCP',
        'LCP',
        'TBT',
        'CLS',
      ]);
    }
    if (report.links) {
      await expect(validation.getByText('View link audit ↗')).toHaveAttribute(
        'href',
        new RegExp('/runs/' + report.links.run + '$'),
      );
      expect(report.links).not.toHaveProperty('links');
    }
    expect(report.commit).toBe(process.env.QUALITY_COMMIT);
    expect(report.run).toBe(process.env.QUALITY_RUN);
    await expect(
      validation.locator('table').first().locator('tbody tr'),
    ).toHaveCount(8);
    await expect(validation).toContainText(report.unit + ' unit tests');
    await expect(validation).toContainText(report.browser + ' browser tests');
  } else {
    await expect(validation).toContainText('No matching validation report');
    await expect(validation.locator('table')).toHaveCount(0);
  }
  await page.getByText('Principles ↓').click();
  const practices = page.locator('#principles details');
  await expect(practices).toHaveCount(7);
  for (const practice of await practices.all()) {
    await practice.locator('summary').click();
    await expect(practice.locator('pre code')).toBeVisible();
    await expect(practice.locator('a[href*="manifesto/#"]')).toHaveCount(1);
    await expect(practice.getByText('View source ↗')).toHaveAttribute(
      'href',
      /#L[0-9]+-L[0-9]+$/,
    );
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
    await expect(page.locator('#validation .versions + p')).toHaveScreenshot(
      'results-' + width + '.png',
      { maxDiffPixels: 2 },
    );
    // Variable report heights shift the following example by fractional pixels.
    await page.addStyleTag({ content: '#validation{display:none}' });
    const example = page.locator('#principles details').first();
    await example.locator('summary').click();
    await page.mouse.move(0, 0);
    await expect(example).toHaveScreenshot('practice-' + width + '.png', {
      maxDiffPixels: 2,
    });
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
test('the website links its source, social card, topics and copyable examples', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(base + '/topics/automation/');
  await page.getByRole('link', { name: /How I apply this/ }).click();
  await expect(page).toHaveURL(new RegExp(path + '#principles$'));
  const first = page.locator('#principles details').first();
  await first.locator('summary').click();
  await first
    .getByRole('button', { name: 'Copy scripts/test-staged.mjs' })
    .click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await first.locator('pre code').textContent(),
  );
  const image = await page
    .locator('meta[property="og:image"]')
    .getAttribute('content');
  expect(new URL(image!).pathname).toBe(
    base + '/social/about-this-website.png',
  );
  expect((await page.request.get(new URL(image!).pathname)).ok()).toBe(true);
  const graph = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  )['@graph'];
  const [person, web, source] = graph;
  expect(web).toMatchObject({
    '@type': 'WebPage',
    mainEntity: { '@id': source['@id'] },
    author: { '@id': person['@id'] },
  });
  expect(source).toMatchObject({
    '@type': 'SoftwareSourceCode',
    codeRepository: 'https://github.com/RoRoche/roroche.github.io',
  });
});
