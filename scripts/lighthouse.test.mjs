import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import lighthouse from '../lighthouserc.cjs';

test('the published Lighthouse sample covers nine distinct routes', () => {
  // Arrange
  const root = new URL(lighthouse.ci.collect.url[0]);
  // Act
  const paths = lighthouse.ci.collect.url.map((url) =>
    url.slice(root.href.length),
  );
  // Assert
  assert.deepEqual(
    paths.sort(),
    [
      '',
      'about/',
      'about-this-website/',
      'articles/',
      'articles/why-quality-makes-you-faster/',
      'case-studies/ci-cd-for-python-data-products/',
      'manifesto/',
      'open-source/',
      'talks/',
    ].sort(),
  );
});

test('the full audit uses only local indexable pages, retains the base path and shares budgets', (t) => {
  // Arrange
  const cwd = mkdtempSync(join(tmpdir(), 'lighthouse-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const config = new URL('./lighthouse-all.mjs', import.meta.url);
  for (const [path, html] of Object.entries({
    'index.html': '<h1>Home</h1>',
    '404.html': '',
    'draft/index.html': '<meta name="robots" content="noindex,follow">',
    'old/index.html': '<meta http-equiv="refresh" content="0;url=/new/">',
    'new/index.html': '<link rel="canonical" href="https://example.com/new/">',
  })) {
    const file = join(cwd, 'dist', path);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, html);
  }
  // Act
  const audit = JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import config from '${config.href}';console.log(JSON.stringify(config.ci))`,
      ],
      {
        cwd,
        encoding: 'utf8',
        env: { ...process.env, BASE_PATH: '/preview/', NODE_OPTIONS: '' },
      },
    ),
  );
  // Assert
  assert.deepEqual(audit.collect.url, [
    'http://127.0.0.1:4321/preview/',
    'http://127.0.0.1:4321/preview/new/',
  ]);
  assert.deepEqual(audit.assert, lighthouse.ci.assert);
  assert.equal(audit.collect.numberOfRuns, 3);
});
