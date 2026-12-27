import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const root = base + '/topics/';
test('the topic directory and all resource lists work without JavaScript', async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto(base + '/books/');
  await page.locator('.topic-badges a').first().click();
  await expect(page).toHaveURL(new RegExp('/topics/leadership/$'));
  await page.locator('header.site-header nav a').first().click();
  await expect(page.locator('.topic-pillar')).toHaveCount(4);
  const cards = page.locator('.topic-card');
  await expect(cards).toHaveCount(12);
  const entries = await cards.evaluateAll((links) =>
    links.map((a) => ({
      url: a.getAttribute('href')!,
      total: (
        a.querySelector('.topic-counts')!.textContent!.match(/\d+/g) ?? []
      ).reduce((s, n) => s + Number(n), 0),
    })),
  );
  expect(new Set(entries.map((i) => i.url)).size).toBe(12);
  for (const { url, total } of entries) {
    await page.goto(url);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      url,
    ).toBeLessThanOrEqual(320);
    await expect(page.locator('.topic-meta button')).toBeHidden();
    const links = await page
      .locator('.topic-group a')
      .evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')));
    if (url === root + 'open-source/') {
      expect(links).toContain(base + '/open-source/eorules/');
    }
    expect(links.length).toBe(total);
    expect(new Set(links).size).toBe(total);
    const picks = await page
      .locator('.topic-start a')
      .evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')));
    expect(picks.length).toBe(Math.min(3, total));
    expect(links).toEqual(expect.arrayContaining(picks));
    const related = await page
      .locator('.topic-related a')
      .evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')));
    if (url === root + 'automation/') {
      expect(related).toEqual(
        ['quality', 'testing', 'mutation-testing', 'developer-experience'].map(
          (id) => root + id + '/',
        ),
      );
    } else if (url === root + 'developer-experience/') {
      expect(related).toEqual(
        ['automation', 'craftsmanship', 'leadership', 'testing'].map(
          (id) => root + id + '/',
        ),
      );
    } else if (url === root + 'ai/') {
      expect(related).toEqual(
        ['quality', 'testing', 'automation', 'leadership'].map(
          (id) => root + id + '/',
        ),
      );
    } else if (url === root + 'leadership/') {
      expect(related).toEqual(
        ['architecture', 'craftsmanship', 'developer-experience', 'ai'].map(
          (id) => root + id + '/',
        ),
      );
    } else if (url === root + 'open-source/') {
      expect(related).toEqual(
        [
          'elegant-objects',
          'craftsmanship',
          'automation',
          'developer-experience',
        ].map((id) => root + id + '/'),
      );
    } else expect(related.length).toBeLessThanOrEqual(3);
    expect(related).not.toContain(url);
    expect(entries.map((i) => i.url)).toEqual(expect.arrayContaining(related));
  }
  await page.close();
});
for (const width of [390, 1280]) {
  test('topics visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(root);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.topics-intro')).toHaveScreenshot(
      'directory-' + width + '.png',
      { maxDiffPixels: 2 },
    );
    await page.goto(root + 'mutation-testing/');
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: '.back-to-top{visibility:hidden}' });
    // The pre-commit catalog omits the external articles.
    const withArticle = await page
      .locator('.topic-start a[href*="/articles/"]')
      .count();
    await expect(page.locator('.topic-start')).toHaveScreenshot(
      (withArticle ? 'mutation-start-' : 'start-') + width + '.png',
      { maxDiffPixels: 2 },
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

for (const [topic, headline] of [
  ['architecture', 'Architecture is a continuous engineering activity.'],
  [
    'craftsmanship',
    'Writing software is a craft. Mastering it is a lifelong commitment.',
  ],
  ['oop', 'Object-oriented programming begins with responsibility.'],
  ['quality', 'Sustainable speed comes from quality.'],
  ['automation', 'Automation is an engineering responsibility.'],
  [
    'open-source',
    'Open source is an opportunity to turn engineering convictions into working software.',
  ],
  [
    'leadership',
    'Your impact as a technical leader extends beyond the code you write.',
  ],
  [
    'ai',
    'AI changes how we write software. It raises the bar for engineering excellence.',
  ],
  ['developer-experience', 'Small frictions become expensive at scale.'],
  [
    'mutation-testing',
    'Code coverage tells you what you executed. Mutation testing tells you what you verified.',
  ],
  [
    'testing',
    'The quality of your tests determines the confidence you deserve.',
  ],
  [
    'elegant-objects',
    'What if our object-oriented certainties were merely habits?',
  ],
] as const) {
  for (const width of [390, 1280]) {
    test(topic + ' perspective visual ' + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(root + topic + '/');
      await expect(page.locator('.topics-lead')).toHaveText(headline);
      const section = page.locator('.topic-perspective');
      await expect(section.locator('ol li')).toHaveCount(3);
      if (topic === 'elegant-objects') {
        await expect(section.locator('ol li').nth(1)).toHaveText(
          'Behavior belongs where the decisions are made.',
        );
        await expect(section).toContainText('production Java 8');
        await expect(section.locator('.topic-references a')).toHaveCount(3);
        for (const name of ['eoconfig', 'eorules', 'kstreamsmatchers']) {
          await expect(
            page.locator('.topic-group a[href$="/open-source/' + name + '/"]'),
          ).toHaveCount(1);
        }
      }
      if (topic === 'open-source') {
        await expect(section.locator('.topic-references a')).toHaveText([
          'Elegant Objects, Volumes 1 & 2 ↗',
          'Code Ahead ↗',
          'Angry Tests, Volumes 1 & 2 ↗',
          'Open Source Guides ↗',
        ]);
        await expect(section).toContainText('submit a pull request');
        for (const path of [
          'open-source/eoconfig/',
          'open-source/eorules/',
          'open-source/kstreamsmatchers/',
          'open-source/class-diagram-maven-plugin/',
          'manifesto/#12-sharing',
          'case-studies/java-releases-with-rultor/',
        ]) {
          await expect(
            page.locator('.topic-group a[href$="/' + path + '"]'),
          ).toHaveCount(1);
        }
      }
      if (topic === 'leadership') {
        await expect(section.locator('.topic-references a')).toHaveText([
          'Culture Code ↗',
          'Code Ahead ↗',
        ]);
        await expect(section).toContainText('ISIMA');
        await expect(section).toContainText('From Code to Leadership');
        for (const path of [
          'manifesto/#10-leadership',
          'talks/#code-less-lead-more',
          'books/#from-code-to-leadership',
        ]) {
          await expect(
            page.locator('.topic-start a[href$="/' + path + '"]'),
          ).toHaveCount(1);
        }
      }
      if (topic === 'ai') {
        await expect(section).toContainText('cognitive debt');
        await expect(section).not.toContainText('Code Ahead');
        const picks = page.locator('.topic-start a');
        const article =
          base +
          '/articles/ai-is-eating-software-who-will-be-responsible-for-the-code/';
        // The pre-commit catalog omits external articles.
        if ((await page.request.get(article)).ok()) {
          await expect(picks.first()).toHaveAttribute('href', article);
        }
        for (const path of [
          'manifesto/#09-ownership',
          'open-source/eorules/',
        ]) {
          await expect(
            page.locator('.topic-start a[href$="/' + path + '"]'),
          ).toHaveCount(1);
        }
      }
      if (topic === 'developer-experience') {
        await expect(section.locator('.topic-references a')).toHaveText([
          'Accelerate ↗',
          'Team Topologies ↗',
          'The Pragmatic Programmer ↗',
          'Culture Code ↗',
        ]);
        for (const name of [
          'kstreamsmatchers',
          'class-diagram-maven-plugin',
          'eorules',
        ]) {
          await expect(
            page.locator('.topic-group a[href$="/open-source/' + name + '/"]'),
          ).toHaveCount(1);
        }
        for (const path of [
          'manifesto/#11-developer-experience',
          'talks/#remove-friction-not-developers',
          'case-studies/ci-cd-for-python-data-products/',
        ]) {
          await expect(
            page.locator('.topic-start a[href$="/' + path + '"]'),
          ).toHaveCount(1);
        }
      }
      if (topic === 'automation') {
        await expect(section).toContainText('Renovate');
        await expect(section.locator('.topic-references a')).toHaveText([
          'Accelerate ↗',
          'Continuous Delivery ↗',
          'The DevOps Handbook ↗',
          'The Phoenix Project ↗',
          'The Evolution of Automation at Google ↗',
          'Code Ahead ↗',
        ]);
        await expect(
          page.locator(
            '.topic-group a[href$="/talks/#nobody-should-release-from-their-laptop"]',
          ),
        ).toHaveCount(1);
        for (const path of [
          'manifesto/#07-automation',
          'case-studies/java-releases-with-rultor/',
          'case-studies/ci-cd-for-python-data-products/',
        ]) {
          await expect(
            page.locator('.topic-start a[href$="/' + path + '"]'),
          ).toHaveCount(1);
        }
      }
      if (topic === 'craftsmanship') {
        await expect(section.locator('.topic-references a')).toHaveText([
          'Manifesto for Software Craftsmanship ↗',
          'Manifesto for Agile Software Development ↗',
          'The Pragmatic Programmer ↗',
          'Clean Code ↗',
          'Elegant Objects, Volumes 1 & 2 ↗',
          'Code Ahead ↗',
        ]);
        await expect(
          page.locator(
            '.topic-start a[href$="/case-studies/ci-cd-for-python-data-products/"]',
          ),
        ).toHaveCount(1);
      }
      if (topic === 'mutation-testing') {
        await expect(section.locator('.topic-references a')).toHaveText([
          'Angry Tests, Volumes 1 & 2 ↗',
          'PIT (PITEST) for Java ↗',
          'Stryker for JavaScript and TypeScript ↗',
        ]);
        await expect(
          page.locator('.topic-start a[href$="/talks/#mutation-testing"]'),
        ).toHaveCount(1);
        const article = base + '/articles/why-quality-makes-you-faster/';
        if ((await page.request.get(article)).ok()) {
          await expect(
            page.locator('.topic-start a[href="' + article + '"]'),
          ).toHaveCount(1);
        }
      }
      if (topic === 'testing') {
        await expect(section.locator('.topic-references a')).toHaveText([
          'Angry Tests, Volumes 1 & 2 ↗',
          'Test Driven Development: By Example ↗',
          'Growing Object-Oriented Software, Guided by Tests ↗',
          'Working Effectively with Legacy Code ↗',
        ]);
        await expect(section.locator('.topic-references small')).toHaveCount(4);
      }
      if (topic === 'quality') {
        await expect(section.locator('.topic-references a')).toHaveText([
          'Accelerate ↗',
          'Continuous Delivery ↗',
          'Angry Tests, Volumes 1 & 2 ↗',
        ]);
        await expect(section.locator('.topic-references small')).toHaveCount(3);
        await expect(
          page.locator(
            '.topic-start a[href$="/case-studies/ci-cd-for-python-data-products/"]',
          ),
        ).toHaveCount(1);
      }
      if (topic === 'oop')
        await expect(section.locator('ol li').last()).toHaveText(
          'Immutability should be the default.',
        );
      await page.evaluate(() => document.fonts.ready);
      await page.addStyleTag({ content: '.back-to-top{visibility:hidden}' });
      await expect(section).toHaveScreenshot(topic + '-' + width + '.png', {
        maxDiffPixels: 2,
      });
    });
  }
}

test('home topics navigation works by keyboard without JavaScript', async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(base + '/');
  const section = page.locator('.home-topics');
  await expect(section.locator('.section-heading > p')).toContainText(
    'Four pillars. Twelve engineering topics.',
  );
  const groups = [
    ['architecture', 'oop', 'elegant-objects'],
    ['quality', 'testing', 'mutation-testing', 'craftsmanship'],
    ['automation', 'developer-experience', 'ai'],
    ['leadership', 'open-source'],
  ];
  for (const [i, ids] of groups.entries()) {
    const links = section.locator('.expertise').nth(i).locator('a');
    expect(
      await links.evaluateAll((nodes) =>
        nodes.map((a) => a.getAttribute('href')),
      ),
    ).toEqual(ids.map((id) => root + id + '/'));
  }
  const links = section.locator('a');
  await expect(links).toHaveCount(14);
  await expect(links.nth(12)).toHaveAttribute('href', root);
  await expect(links.last()).toHaveAttribute('href', base + '/manifesto/');
  await links.first().focus();
  for (let i = 1; i < 14; i++) {
    await page.keyboard.press('Tab');
    await expect(links.nth(i)).toBeFocused();
  }
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp('/topics/$'));
  await page.close();
});

for (const width of [320, 390, 800, 1280]) {
  test('home topics layout ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + '/');
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: '.back-to-top{visibility:hidden}' });
    const section = page.locator('.home-topics');
    const boxes = await section.locator('.topic-links').evaluateAll((nodes) =>
      nodes.map((n) => {
        const { top, bottom, left, right } = n.getBoundingClientRect();
        return {
          top,
          bottom,
          left,
          right,
          overflow: n.scrollWidth > n.clientWidth,
        };
      }),
    );
    expect(boxes).toHaveLength(4);
    const columns = width <= 700 ? 1 : width <= 1000 ? 2 : 4;
    for (const [i, box] of boxes.entries()) {
      expect(box.overflow).toBe(false);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(width);
      if (i % columns) {
        expect(box.top).toBeCloseTo(boxes[i - 1].top, 0);
        expect(box.left).toBeGreaterThan(boxes[i - 1].right);
      } else if (i) expect(box.top).toBeGreaterThan(boxes[i - 1].bottom);
    }
    if (width === 390 || width === 1280) {
      await expect(section).toHaveScreenshot('home-topics-' + width + '.png', {
        maxDiffPixels: 2,
      });
    }
  });
}

test('learning paths connect all steps without scripts', async ({
  browser,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 820 },
  });
  await page.goto(root);
  await page.locator('a[href="#learning-paths"]').click();
  const paths = page.locator('.paths-grid article');
  await expect(paths).toHaveCount(6);
  const picks = new Set<string>();
  const steps = [];
  for (const path of await paths.all()) {
    const id = await path.getAttribute('id');
    await expect(path.locator('li a')).toHaveCount(3);
    await path.locator('summary').click();
    for (const link of await path.locator('details a').all()) {
      await expect(link).toBeVisible();
      const url = (await link.getAttribute('href'))!;
      expect(picks.has(url)).toBe(false);
      picks.add(url);
    }
    for (const [index, link] of (await path.locator('li a').all()).entries()) {
      steps.push({ id, index, url: (await link.getAttribute('href'))! });
    }
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  for (const { id, index, url } of steps) {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const path = page.locator('.paths-grid #' + id);
    await expect(
      path.locator('li').nth(index).locator('[aria-current=step]'),
    ).toHaveCount(1);
    await expect(path.locator('.path-overview')).toHaveAttribute(
      'href',
      root + '#' + id,
    );
  }
  await page.close();
});
for (const width of [390, 1280]) {
  test('learning paths visual ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, name] of [
      ['', 'paths'],
      ['architecture/', 'path-step'],
    ]) {
      await page.goto(root + path);
      // The pre-commit catalog has fewer articles above this section.
      await page.addStyleTag({
        content: '.back-to-top, .topics > :not(.learning-paths) {display:none}',
      });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('.learning-paths')).toHaveScreenshot(
        name + '-' + width + '.png',
        { maxDiffPixels: 2 },
      );
    }
  });
}

test('progress follows the reader across resources and supports undo and confirmed resets', async ({
  page,
}) => {
  await page.goto(root);
  const card = page.locator('.paths-grid article').first();
  const details = card.locator('details');
  await details.locator('summary').click();
  const first = details.locator('a').first();
  const href = await first.getAttribute('href');
  await first.click();
  const panel = href?.includes('#')
    ? page.locator('[id="' + href.split('#')[1] + '"] .learning-resource')
    : page.locator('.learning-resource');
  await panel.getByRole('button', { name: /Mark as completed/ }).click();
  await page.goto(base + '/');
  const resume = page.locator('[data-resume] a');
  await expect(resume).toContainText('Continue learning');
  const next = await resume.getAttribute('href');
  await page.goto(root);
  await expect(card.getByRole('status')).toHaveText('1 of 3 completed');
  await expect(card.getByText('Continue learning')).toHaveAttribute(
    'href',
    next!,
  );
  await details.locator('summary').click();
  await details.getByRole('button', { name: /Undo/ }).click();
  await expect(card.getByRole('status')).toHaveText('0 of 3 completed');
  for (const button of await details.getByRole('button').all())
    await button.click();
  await expect(card.getByRole('status')).toHaveText('Learning path completed');
  await expect(card.getByText(/Explore another/)).toBeVisible();
  const second = page.locator('.paths-grid article').nth(1);
  await second.locator('summary').click();
  await second.locator('details button').first().click();
  page.once('dialog', (d) => d.dismiss());
  await card.getByText('Reset path').click();
  await expect(card.getByRole('status')).toHaveText('Learning path completed');
  page.once('dialog', (d) => d.accept());
  await card.getByText('Reset path').click();
  await expect(card.getByRole('status')).toHaveText('0 of 3 completed');
  await expect(second.getByRole('status')).toHaveText('1 of 3 completed');
  page.once('dialog', (d) => d.accept());
  await page.getByText('Reset all learning progress').click();
  await page.reload();
  await expect(page.locator('.paths-grid [data-done]')).toHaveCount(0);
  await expect(second.getByRole('status')).toHaveText('0 of 3 completed');
});
test('learning paths remain navigable without storage', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('disabled');
      },
    }),
  );
  await page.goto(root);
  await expect(page.locator('.learning-action')).toHaveCount(0);
  await page.locator('.paths-grid summary').first().click();
  await expect(page.locator('.paths-grid details a').first()).toBeVisible();
});
for (const theme of ['dark', 'light']) {
  test('learning progress passes axe in ' + theme, async ({ page }) => {
    await page.addInitScript(
      (t) => localStorage.setItem('site-theme', t),
      theme,
    );
    await page.goto(root);
    const card = page.locator('.paths-grid article').first();
    await card.locator('summary').click();
    await card.locator('details button').first().click();
    const results = await new AxeBuilder({ page })
      .include('.learning-paths')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
