import { isolateComments } from './comments';
import { globSync } from 'node:fs';
import { isolateTalkEmbeds } from './talk-embeds';
import { projects } from '../../src/data/projects';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const basePath = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const sitePath = (path: string) => `${basePath}${path}`;
const talksVisualViewports = [
  { label: 'desktop', width: 1440, height: 900 },
  { label: 'tablet-portrait', width: 768, height: 1024 },
  { label: 'smartphone-portrait', width: 390, height: 844 },
  { label: 'smartphone-landscape', width: 915, height: 412 },
] as const;
const talksShowcaseSnapshotOptions: Record<
  string,
  { maxDiffPixelRatio: number }
> = {
  desktop: { maxDiffPixelRatio: 0.05 },
  'tablet-portrait': { maxDiffPixelRatio: 0.05 },
  'smartphone-portrait': { maxDiffPixelRatio: 0.08 },
  'smartphone-landscape': { maxDiffPixelRatio: 0.04 },
};
const talksMediaSnapshotOptions: Record<string, { maxDiffPixelRatio: number }> =
  {
    desktop: { maxDiffPixelRatio: 0.03 },
    'tablet-portrait': { maxDiffPixelRatio: 0.03 },
    'smartphone-portrait': { maxDiffPixelRatio: 0.03 },
    'smartphone-landscape': { maxDiffPixelRatio: 0.02 },
  };
const talksLightboxSnapshotOptions = {
  maxDiffPixelRatio: 0.02,
  maxDiffPixels: 750,
};
const talksVisualMaskCss = `
  .speaker-profile-embed,
  .slides-embed iframe {
    visibility: hidden !important;
  }
  .speaker-profile-embed::before,
  .slides-embed::before {
    content: 'Mocked external embed';
    display: grid;
    place-items: center;
    width: 100%;
    min-height: 180px;
    border: 1px dashed color-mix(in srgb, var(--line) 75%, transparent);
    border-radius: 12px;
    color: var(--muted);
    background: color-mix(in srgb, var(--panel) 90%, transparent);
    font-size: 0.75rem;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  .speaker-profile-theme,
  .slides-embed {
    min-height: 180px;
  }
  .talk-detail-panel,
  .talk-timeline-item,
  .event-photo,
  .event-stack-lightbox img {
    animation: none !important;
    transition: none !important;
  }
`;

const applyTalksVisualStabilizers = async (page: Page) => {
  await page.addStyleTag({ content: talksVisualMaskCss });
};

const expectNoOverlapBetweenTopAndRestorative = async (page: Page) => {
  const top = page.locator('[data-strengths-core-top]');
  const restorative = page.locator('.strength-node span', {
    hasText: 'Restorative',
  });

  await expect(top).toBeVisible();
  await expect(restorative).toBeVisible();

  const topBox = await top.boundingBox();
  const restorativeBox = await restorative.boundingBox();

  expect(topBox).not.toBeNull();
  expect(restorativeBox).not.toBeNull();

  if (!topBox || !restorativeBox) {
    return;
  }

  const hasHorizontalOverlap =
    topBox.x < restorativeBox.x + restorativeBox.width &&
    topBox.x + topBox.width > restorativeBox.x;
  const hasVerticalOverlap =
    topBox.y < restorativeBox.y + restorativeBox.height &&
    topBox.y + topBox.height > restorativeBox.y;

  expect(hasHorizontalOverlap && hasVerticalOverlap).toBeFalsy();
};

test.beforeEach(async ({ page }) => {
  await isolateTalkEmbeds(page);
});

test('main navigation works and marks the current page', async ({ page }) => {
  await page.goto(sitePath('/'));

  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await navigation.getByRole('link', { name: 'About' }).click();

  await expect(page).toHaveURL(/\/about\/$/);
  await expect(
    page.getByRole('heading', { name: 'Hi, I’m Romain.' }),
  ).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'About' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('theme can be switched and is remembered after reload', async ({
  page,
}) => {
  await page.goto(sitePath('/'));

  const toggle = page.getByRole('button', { name: 'Switch to light theme' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(
    page.getByRole('button', { name: 'Switch to dark theme' }),
  ).toBeVisible();
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(247, 249, 252)',
  );

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('theme control fits the tablet navigation without horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(sitePath('/'));

  await expect(
    page.getByRole('button', { name: 'Switch to light theme' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
});

test('article topic filters navigate without JavaScript', async ({ page }) => {
  await page.goto(sitePath('/articles/'));

  const filters = page.getByRole('navigation', {
    name: 'Filter articles by topic',
  });
  await filters.getByRole('link', { name: /Testing/ }).click();

  await expect(page).toHaveURL(/\/articles\/category\/testing\/$/);
  await expect(page.getByRole('heading', { name: 'Testing.' })).toBeVisible();
});

test('software engineering has a topic filter', async ({ page }) => {
  await page.goto(sitePath('/articles/'));

  await page
    .getByRole('navigation', { name: 'Filter articles by topic' })
    .getByRole('link', { name: /Software Engineering/ })
    .click();

  await expect(page).toHaveURL(/\/articles\/category\/software-engineering\/$/);
  await expect(
    page.getByRole('heading', { name: 'Software Engineering.' }),
  ).toBeVisible();
});

test('skip link is the first keyboard stop and targets main content', async ({
  page,
}) => {
  await page.goto(sitePath('/'));
  await page.keyboard.press('Tab');

  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

const studyPaths = [
  '/case-studies/',
  '/case-studies/java-releases-with-rultor/',
  '/case-studies/ci-cd-for-python-data-products/',
];
const accessibilityPaths = [
  ...globSync('articles/*/index.html', { cwd: 'dist' })
    .sort()
    .map((file) => '/' + file.replace(/index\.html$/, '')),
  '/topics/',
  '/topics/automation/',
  '/topics/ai/',
  '/topics/leadership/',
  '/topics/open-source/',
  '/topics/developer-experience/',
  '/topics/architecture/',
  '/topics/oop/',
  '/topics/elegant-objects/',
  '/topics/quality/',
  '/topics/testing/',
  '/topics/mutation-testing/',
  '/topics/craftsmanship/',
  ...studyPaths,
  ...projects.map(({ name }) => '/open-source/' + name + '/'),
  '/',
  '/articles/',
  '/open-source/',
  '/talks/',
  '/books/',
  '/about/',
  '/about-this-website/',
  '/contact/',
  '/manifesto/',
];

for (const path of accessibilityPaths) {
  for (const theme of ['default', 'light']) {
    test(`${theme} theme has no axe WCAG A/AA violations on ${path}`, async ({
      page,
    }) => {
      await isolateComments(page);
      if (theme === 'light')
        await page.addInitScript(() =>
          localStorage.setItem('site-theme', 'light'),
        );
      await page.goto(sitePath(path));
      if (theme === 'light')
        await expect(page.locator('html')).toHaveAttribute(
          'data-theme',
          'light',
        );
      if (path === '/about-this-website/') {
        for (const summary of await page.locator('#principles summary').all())
          await summary.click();
      }
      const results = await new AxeBuilder({ page })
        .exclude('iframe')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test('embedded talk slides have an accessible title', async ({ page }) => {
  await page.goto(sitePath('/talks/'));
  const slideEmbeds = page.locator('.slides-embed iframe');
  const slidesCount = await slideEmbeds.count();

  expect(slidesCount).toBeGreaterThan(0);
  for (let index = 0; index < slidesCount; index += 1) {
    await expect(slideEmbeds.nth(index)).toHaveAttribute('title', /slides/i);
  }
});

test('talks page keeps split layout without overflow on mobile landscape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto(sitePath('/talks/'));

  const showcaseColumns = await page
    .locator('.talks-showcase')
    .evaluate(
      (node) => getComputedStyle(node).gridTemplateColumns.split(' ').length,
    );
  const timelineBounds = await page.locator('.talks-timeline').boundingBox();
  const panelBounds = await page
    .locator('.talk-detail-panel')
    .first()
    .boundingBox();
  const eventCardBounds = await page
    .locator('.event-card')
    .first()
    .boundingBox();
  const mediaGridColumns = await page
    .locator('.talk-media-grid')
    .first()
    .evaluate(
      (node) => getComputedStyle(node).gridTemplateColumns.split(' ').length,
    );
  const slidesBounds = await page
    .locator('.slides-embed')
    .first()
    .boundingBox();
  const slidesIframeBounds = await page
    .locator('.slides-embed iframe')
    .first()
    .boundingBox();

  expect(showcaseColumns).toBe(2);
  expect(timelineBounds).toBeTruthy();
  expect(panelBounds).toBeTruthy();
  expect(eventCardBounds).toBeTruthy();
  expect(mediaGridColumns).toBe(1);
  expect(slidesBounds).toBeTruthy();
  expect(slidesIframeBounds).toBeTruthy();
  expect(panelBounds!.x).toBeGreaterThan(timelineBounds!.x);
  expect(panelBounds!.x + panelBounds!.width).toBeLessThanOrEqual(915);
  expect(eventCardBounds!.x + eventCardBounds!.width).toBeLessThanOrEqual(
    panelBounds!.x + panelBounds!.width + 1,
  );
  expect(slidesIframeBounds!.x + slidesIframeBounds!.width).toBeLessThanOrEqual(
    slidesBounds!.x + slidesBounds!.width + 1,
  );
});

test('talks smartphone portrait moves to detail and back to the timeline', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(sitePath('/talks/'));

  const showcase = page.locator('[data-talks-timeline]');
  const timeline = page.locator('.talks-timeline');
  const firstPanel = page.locator('[data-talk-detail-panel="0"]');
  const secondTalk = page.locator('[data-talk-timeline-item="1"]');
  await expect(
    page.locator('[data-talk-timeline-item][aria-selected="true"]'),
  ).toHaveCount(0);
  await expect(firstPanel).toBeHidden();
  await secondTalk.click();

  const activePanel = page.locator('[data-talk-detail-panel="1"]');
  await expect(showcase).toHaveAttribute('data-mobile-detail', 'true');
  await expect(timeline).toBeHidden();
  await expect(activePanel).toBeVisible();
  await expect(
    activePanel.getByRole('button', { name: 'Back to talks list' }),
  ).toBeVisible();

  await activePanel.getByRole('button', { name: 'Back to talks list' }).click();
  await expect(showcase).not.toHaveAttribute('data-mobile-detail', 'true');
  await expect(timeline).toBeVisible();
  await expect(
    page.locator('[data-talk-timeline-item][aria-selected="true"]'),
  ).toHaveCount(0);
  await expect(activePanel).toBeHidden();
  await expect(secondTalk).toBeVisible();
});

test('talks portrait list auto-selects first talk when rotating to landscape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(sitePath('/talks/'));

  await expect(
    page.locator('[data-talk-timeline-item][aria-selected="true"]'),
  ).toHaveCount(0);

  await page.setViewportSize({ width: 915, height: 412 });

  await expect(page.locator('[data-talk-timeline-item="0"]')).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('[data-talk-detail-panel="0"]')).toBeVisible();
});

test('talk photo lightbox has a valid image and follows the selected photo', async ({
  page,
  request,
}) => {
  await page.goto(sitePath('/talks/'));
  const stack = page.locator('[data-photo-stack="true"]').first();
  const image = stack.locator('[data-lightbox-image]');
  const initialSrc = await image.getAttribute('src');

  expect(initialSrc).toBeTruthy();
  expect((await request.get(new URL(initialSrc!, page.url()).href)).ok()).toBe(
    true,
  );

  await stack.getByRole('button', { name: /Next photo/ }).click();
  const selectedPhoto = stack.locator('.event-photo[data-state="active"] img');
  await stack
    .getByRole('button', { name: /Open .* photos in fullscreen/ })
    .click();

  await expect(image).toBeVisible();
  await expect(
    stack.getByRole('button', { name: /Close .* fullscreen view/ }),
  ).toBeVisible();
  await expect(image).toHaveAttribute(
    'alt',
    (await selectedPhoto.getAttribute('alt'))!,
  );
  await expect(image).toHaveJSProperty(
    'src',
    await selectedPhoto.evaluate(
      (photo: HTMLImageElement) => photo.currentSrc || photo.src,
    ),
  );
  await stack.getByRole('button', { name: /Next fullscreen photo/ }).click();
  await expect(image).toHaveAttribute(
    'alt',
    (await stack
      .locator('.event-photo[data-state="active"] img')
      .getAttribute('alt'))!,
  );
});

for (const viewport of talksVisualViewports) {
  test(`talks visual: showcase layout on ${viewport.label}`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto(sitePath('/talks/'));
    await applyTalksVisualStabilizers(page);
    await expect(page.locator('.talks-showcase')).toHaveScreenshot(
      `talks-showcase-${viewport.label}.png`,
      talksShowcaseSnapshotOptions[viewport.label],
    );
  });

  test(`talks visual: media cards on ${viewport.label}`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto(sitePath('/talks/'));
    await applyTalksVisualStabilizers(page);
    if (viewport.width <= 700) {
      await page.locator('[data-talk-timeline-item="0"]').click();
      await expect(
        page.locator('[data-talk-detail-panel="0"].is-active'),
      ).toBeVisible();
    }
    await expect(page.locator('.talk-media-grid').first()).toHaveScreenshot(
      `talks-media-grid-${viewport.label}.png`,
      talksMediaSnapshotOptions[viewport.label],
    );
  });
}

for (const viewport of talksVisualViewports.filter(({ label }) =>
  label.startsWith('smartphone'),
)) {
  test(`talks visual: lightbox on ${viewport.label}`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto(sitePath('/talks/'));
    await applyTalksVisualStabilizers(page);
    await page
      .locator('[data-photo-zoom="true"]')
      .first()
      .getByRole('button', { name: /Open .* photo(s)? in fullscreen/ })
      .click();

    await expect(page.locator('.event-stack-lightbox[open]')).toBeVisible();
    await expect(
      page.locator('.event-stack-lightbox[open] .event-stack-lightbox-frame'),
    ).toHaveScreenshot(
      `talks-lightbox-${viewport.label}.png`,
      talksLightboxSnapshotOptions,
    );
  });
}

test('talks visual: selected detail on smartphone portrait', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(sitePath('/talks/'));
  await applyTalksVisualStabilizers(page);
  await page.locator('[data-talk-timeline-item="1"]').click();

  await expect(
    page.locator(
      '[data-talk-detail-panel="1"].is-active [data-talk-detail-overview]',
    ),
  ).toHaveScreenshot('talk-detail-overview-smartphone-portrait-selected.png', {
    maxDiffPixelRatio: 0.05,
  });
});

test('public pages expose consistent SEO metadata', async ({ page }) => {
  for (const path of [
    '/',
    '/articles/',
    '/open-source/',
    '/talks/',
    '/books/',
    '/about/',
    '/contact/',
    '/manifesto/',
  ]) {
    await page.goto(sitePath(path));

    const siteUrl = process.env.SITE_URL ?? 'https://roroche.github.io';
    const canonical = new URL(path, siteUrl).href;
    await expect(page).toHaveTitle(/\S+/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /\S+/,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      canonical,
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      /\S+/,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      canonical,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /^https:\/\//,
    );
  }
});

test('sitemap is served and lists the configured site', async ({ request }) => {
  const response = await request.get(sitePath('/sitemap-index.xml'));
  expect(response.ok()).toBeTruthy();
  const siteUrl = process.env.SITE_URL ?? 'https://roroche.github.io';
  expect(await response.text()).toContain(
    new URL(sitePath('/sitemap-0.xml'), siteUrl).href,
  );
});

test('robots and sitemap expose only published categories', async ({
  request,
  page,
}) => {
  const absolute = (path: string) =>
    new URL(sitePath(path), process.env.SITE_URL ?? 'https://roroche.github.io')
      .href;
  const robots = await request.get(sitePath('/robots.txt'));
  expect(await robots.text()).toBe(
    `User-agent: *\nAllow: /\n\nSitemap: ${absolute('/sitemap-index.xml')}\n`,
  );
  const xml = await (await request.get(sitePath('/sitemap-0.xml'))).text();
  for (const path of ['/404.html', '/book/'])
    expect(xml).not.toContain(`<loc>${absolute(path)}</loc>`);
  for (const category of ['testing', 'leadership', 'architecture']) {
    const path = `/articles/category/${category}/`;
    await page.goto(sitePath(path));
    const empty =
      (await page
        .locator('.article-card')
        .filter({ hasNotText: 'Draft preview' })
        .count()) === 0;
    const listed = xml.includes(`<loc>${absolute(path)}</loc>`);
    expect(listed).toBe(!empty);
    if (empty)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        /noindex,\s*follow/,
      );
  }
});

test('internal links resolve to generated pages and assets', async ({
  page,
  request,
}) => {
  const paths = [
    ...studyPaths,
    '/',
    '/articles/',
    '/articles/category/testing/',
    '/open-source/',
    '/talks/',
    '/books/',
    '/about/',
    '/contact/',
    '/manifesto/',
  ];
  const internalLinks = new Set<string>();

  for (const path of paths) {
    await page.goto(sitePath(path));
    for (const href of await page
      .locator('a[href]')
      .evaluateAll((anchors) =>
        anchors.map((anchor) => (anchor as HTMLAnchorElement).href),
      )) {
      const link = new URL(href);
      if (link.origin === new URL(page.url()).origin) {
        link.hash = '';
        internalLinks.add(link.href);
      }
    }
  }

  for (const link of internalLinks) {
    const response = await request.get(link);
    expect(response.status(), `Broken internal link: ${link}`).toBeLessThan(
      400,
    );
  }
});

// Keep the visual baseline independent of build date, feeds and fixture articles.
async function stabilizeMetrics(page: Page) {
  // The fixed progress ring depends on document height and is outside the hero.
  await page.addStyleTag({ content: '.back-to-top { visibility: hidden }' });
  await page.locator('.hero-metrics strong').evaluateAll((nodes) => {
    const values = ['16+', '4', '3', '2'];
    nodes.forEach((node, index) => {
      node.textContent = values[index];
    });
  });
  await page
    .locator('.hero-metrics span')
    .nth(2)
    .evaluate((node) => {
      node.textContent = 'Published articles';
    });
  await page
    .locator('.hero-metrics span')
    .nth(3)
    .evaluate((node) => {
      node.textContent = 'Technical talks';
    });
}

test('homepage metrics link to their sources and reflow without JavaScript', async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(sitePath('/'));
  const links = page.locator('.hero-metrics a');
  await expect(links).toHaveCount(4);
  const values = await links.locator('strong').allTextContents();
  expect(values[0]).toMatch(/^\d+\+$/);
  for (const [i, path] of [
    '/about/',
    '/open-source/',
    '/articles/',
    '/talks/',
  ].entries()) {
    await expect(links.nth(i)).toHaveAttribute('href', sitePath(path));
  }
  for (const [width, columns] of [
    [1280, 4],
    [390, 2],
    [320, 2],
  ]) {
    await page.setViewportSize({ width, height: 844 });
    const boxes = await links.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    );
    expect(new Set(boxes.map((box) => box.x)).size).toBe(columns);
    expect(new Set(boxes.map((box) => box.y)).size).toBe(4 / columns);
    for (const box of boxes) expect(box.right).toBeLessThanOrEqual(width);
  }
  await page.goto(sitePath('/articles/'));
  expect(Number(values[2])).toBe(
    await page
      .locator('.article-card')
      .filter({ hasNotText: 'Draft preview' })
      .count(),
  );
  await page.goto(sitePath('/open-source/'));
  expect(Number(values[1])).toBe(await page.locator('.project-card').count());
  await page.goto(sitePath('/talks/'), { waitUntil: 'domcontentloaded' });
  const graph = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  );
  const today = new Date().toISOString().slice(0, 10);
  expect(Number(values[3])).toBe(
    graph['@graph'].filter(
      (item: { startDate: string }) => item.startDate <= today,
    ).length,
  );
  await page.close();
});

test('home hero matches the desktop visual baseline', async ({ page }) => {
  await page.goto(sitePath('/'));
  await stabilizeMetrics(page);
  await expect(page.locator('.hero')).toHaveScreenshot(
    'home-hero-desktop.png',
    {
      maxDiffPixels: 2,
    },
  );
});

test('homepage articles switch to horizontal gallery on reduced screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 980, height: 900 });
  await page.goto(sitePath('/'));

  const controls = page.locator('[data-article-controls]').first();
  const dots = page.locator('.article-gallery-dot');
  const track = page.locator('[data-article-track]').first();
  const progress = page.locator('[data-article-progress]').first();
  const cards = track.locator('.article-card');
  const count = await cards.count();

  expect(
    await track.evaluate((node) =>
      getComputedStyle(node).gridAutoFlow.includes('column'),
    ),
  ).toBeTruthy();
  expect(count).toBeGreaterThan(0);

  if (count > 1) {
    await expect(controls).toBeVisible();
    await expect(dots).toHaveCount(count);
    await expect(progress).toHaveText(`1 / ${count}`);
    await dots
      .nth(count - 1)
      .first()
      .click();
    await expect(progress).toHaveText(`${count} / ${count}`);
  } else {
    await expect(controls).toBeHidden();
  }
});

test('home hero matches the mobile visual baseline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(sitePath('/'));
  await stabilizeMetrics(page);
  await expect(page.locator('.hero')).toHaveScreenshot('home-hero-mobile.png', {
    maxDiffPixels: 2,
  });
});

test('about introduction matches the visual baseline', async ({ page }) => {
  await page.goto(sitePath('/about/'));
  await expect(page.locator('.about-intro')).toHaveScreenshot(
    'about-intro-desktop.png',
  );
});

test('about strengths dial avoids text overlap on smartphone landscape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto(sitePath('/about/'));

  await expectNoOverlapBetweenTopAndRestorative(page);
  await expect(page.locator('.strengths-dial')).toHaveScreenshot(
    'about-strengths-smartphone-landscape.png',
    { maxDiffPixelRatio: 0.03 },
  );
});

test('about strengths dial avoids text overlap on reduced desktop width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 700 });
  await page.goto(sitePath('/about/'));

  await expectNoOverlapBetweenTopAndRestorative(page);
  await expect(page.locator('.strengths-dial')).toHaveScreenshot(
    'about-strengths-reduced-desktop.png',
    { maxDiffPixelRatio: 0.04 },
  );
});

test('articles keep desktop card grid on wide screens', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(sitePath('/articles/'));

  await expect(page.locator('[data-article-controls]')).toBeHidden();
  const cards = page.locator('[data-article-track] .article-card');
  expect(await cards.count()).toBeGreaterThan(0);
  await expect(cards.first()).toBeVisible();
});

test('articles use horizontal gallery with pagination on reduced screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 980, height: 900 });
  await page.goto(sitePath('/articles/'));

  const controls = page.locator('[data-article-controls]');
  const track = page.locator('[data-article-track]');
  const cards = track.locator('.article-card');
  const dots = page.locator('.article-gallery-dot');
  const progress = page.locator('[data-article-progress]');
  const count = await cards.count();

  expect(
    await track.evaluate((node) =>
      getComputedStyle(node).gridAutoFlow.includes('column'),
    ),
  ).toBeTruthy();
  expect(count).toBeGreaterThan(0);

  if (count > 1) {
    await expect(controls).toBeVisible();
    await expect(dots).toHaveCount(count);
    await expect(progress).toHaveText(`1 / ${count}`);
    await dots.nth(1).click();
    await expect(progress).toHaveText(`2 / ${count}`);
    await dots.nth(count - 1).click();
    await expect(progress).toHaveText(`${count} / ${count}`);
  } else {
    await expect(controls).toBeHidden();
    await expect(dots).toHaveCount(0);
  }
  await expect(track).toHaveCSS('overflow-x', 'auto');
});

test('articles keep horizontal gallery on mobile screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(sitePath('/articles/'));

  const track = page.locator('[data-article-track]').first();
  const count = await track.locator('.article-card').count();
  const controls = page.locator('[data-article-controls]').first();
  const dots = page.locator('.article-gallery-dot');

  expect(
    await track.evaluate((node) =>
      getComputedStyle(node).gridAutoFlow.includes('column'),
    ),
  ).toBeTruthy();
  expect(count).toBeGreaterThan(0);

  if (count > 1) {
    await expect(controls).toBeVisible();
    await expect(dots).toHaveCount(count);
    await expect(page.locator('[data-article-progress]').first()).toHaveText(
      `1 / ${count}`,
    );
  } else {
    await expect(controls).toBeHidden();
    await expect(dots).toHaveCount(0);
  }
});
