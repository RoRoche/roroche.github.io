import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readFileSync,
  mkdtempSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import allowlist from '../link-check-allowlist.json' with { type: 'json' };
import {
  auditLinks,
  validateAllowlist,
  classify,
  inventory,
  reportFor,
  markdown,
} from './audit-links.mjs';

test('collects HTML, feed and README references with all sources and one request per destination', (t) => {
  // Arrange
  const dir = mkdtempSync(join(tmpdir(), 'external-links-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = new URL('https://example.org/site/');
  const url = 'https://outside.example/post?q=1';
  writeFileSync(
    join(dir, 'index.html'),
    `<a href="${url}#first">one</a><a href="${url}#next">two</a>
 <a href="mailto:test@example.org">Mail</a><a href="#here">Anchor</a><a href="/inside/">local</a>
 <a href="https://www.linkedin.com/sharing/share-offsite/?url=example">share</a>
 <a href="https://www.linkedin.com/in/example/">profile</a>
 <source srcset="//images.example/a 1x, //images.example/b 2x">`,
  );
  mkdirSync(join(dir, 'other'));
  writeFileSync(
    join(dir, 'other/index.html'),
    `<meta name="robots" content="noindex"><iframe src="${url}"></iframe>`,
  );
  writeFileSync(
    join(dir, 'rss.xml'),
    `<rss><channel><link>${url}</link><item><enclosure url="https://outside.example/audio"/></item></channel></rss>`,
  );
  // Act
  const data = inventory(
    dir,
    root,
    url + '#end\nhttps://outside.example/post?q=2',
  );
  // Assert
  assert.equal(data.pages, 2);
  assert.equal(data.excludedShares, 1);
  assert.equal(data.links.length, 6);
  assert.deepEqual(data.links.find((item) => item.url === url).sources, [
    '/site/',
    '/site/other/',
    'README.md',
    'rss.xml',
  ]);
  assert.ok(data.links.some((link) => link.url.includes('/in/example/')));
});

test('classifies final status before permanent redirects and preserves temporary redirects as successes', () => {
  // Arrange
  const hops = [{ code: 302 }, { code: 308 }];
  // Act
  const states = [200, 403, 404, 410, 429, 500, null].map((code) =>
    classify(code, hops),
  );
  // Assert
  assert.deepEqual(states, [
    'redirected',
    'unreachable',
    'broken',
    'broken',
    'unreachable',
    'unreachable',
    'unreachable',
  ]);
  assert.equal(classify(204, [{ code: 303 }]), 'healthy');
});

test('maps detailed Lychee responses to actionable reports and fails on missing results', () => {
  // Arrange
  const links = ['ok', 'moved', 'missing', 'timeout'].map((name) => ({
    url: 'https://example.org/' + name,
    sources: ['/source/'],
  }));
  const data = { pages: 1, excludedShares: 0, links };
  const row = (i, code) => ({
    url: links[i].url,
    status: { code, text: 'status' },
  });
  const raw = {
    success_map: {
      stdin: [
        row(0, 200),
        {
          ...row(1, 200),
          redirects: { redirects: [{ code: 301, url: links[0].url }] },
        },
      ],
    },
    error_map: { stdin: [row(2, 404)] },
    timeout_map: { stdin: [row(3, undefined)] },
  };
  // Act
  const report = reportFor(data, raw);
  const text = markdown(report);
  // Assert
  assert.deepEqual(report.counts, {
    healthy: 1,
    redirected: 1,
    broken: 1,
    unreachable: 1,
  });
  assert.match(text, /missing> — 404/);
  assert.match(text, /301 → <https:\/\/example.org\/ok>/);
  assert.match(text, /No HTTP response/);
  assert.match(text, /Sources — \/source\//);
  assert.throws(() => reportFor(data, {}), /Missing Lychee result/);
});

test('committed external link exceptions are valid today', () => {
  assert.doesNotThrow(() => validateAllowlist(allowlist));
});

test('rejects invalid exceptions, duplicate URLs and expired calendar dates', () => {
  // Arrange
  const now = new Date('2028-03-01T00:00:00Z');
  const valid = {
    url: 'https://example.org',
    reason: 'Temporary outage',
    effectiveUntil: '2028-03-01',
  };
  // Act
  const check = (entries) => () => validateAllowlist(entries, now);
  // Assert
  assert.throws(check({}), /array/);
  for (const url of [
    'ftp://example.org',
    'https://user@example.org',
    'https://example.org/*',
    'https://example.org/#a',
    'invalid',
  ])
    assert.throws(check([{ ...valid, url }]), /URL/);
  assert.throws(
    check([valid, { ...valid, url: valid.url + '/' }]),
    /Duplicate/,
  );
  assert.throws(check([{ ...valid, reason: ' ' }]), /reason/);
  for (const effectiveUntil of [undefined, '2028-02-30', '2028-3-1', 'invalid'])
    assert.throws(
      check([{ ...valid, effectiveUntil }]),
      /Invalid effectiveUntil/,
    );
  assert.throws(check([{ ...valid, effectiveUntil: '2028-02-29' }]), /Expired/);
});

test('exceptions apply only to exact failing URLs through the last UTC day', () => {
  // Arrange
  const url = 'https://outside.example/post';
  const links = [url, url + '?page=2', url + '/ok'].map((url) => ({
    url,
    sources: ['/'],
  }));
  const exceptions = validateAllowlist(
    [url, url + '/ok'].map((url) => ({
      url,
      reason: 'Pending review',
      effectiveUntil: '2028-02-29',
    })),
    new Date('2028-02-29T23:59:59Z'),
  );
  const raw = {
    error_map: {
      stdin: links
        .slice(0, 2)
        .map((link) => ({ url: link.url, status: { code: 404 } })),
    },
    success_map: { stdin: [{ url: links[2].url, status: { code: 200 } }] },
  };
  // Act
  const report = reportFor(
    { pages: 1, excludedShares: 0, links },
    raw,
    exceptions,
  );
  // Assert
  assert.equal(report.counts.broken, 1);
  assert.equal(report.counts.exempted, 1);
  assert.equal(report.counts.healthy, 1);
  assert.equal(report.links[0].state, 'broken');
  assert.equal(report.links[1].exception, undefined);
  assert.match(markdown(report), /Pending review .*2028-02-29 UTC/);
});

function comparisonFixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'compare-links-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const base = join(directory, 'base');
  for (const path of [base, directory]) {
    mkdirSync(join(path, 'dist'), { recursive: true });
    writeFileSync(
      join(path, 'dist/index.html'),
      '<a href="https://existing.example/page#section">Old</a>',
    );
    writeFileSync(join(path, 'dist/rss.xml'), '<rss><channel/></rss>');
  }
  writeFileSync(join(directory, 'link-check-allowlist.json'), '[]');
  return { directory, base };
}

test('unchanged destinations skip all network checks and still produce a summary', (t) => {
  // Arrange
  const { directory, base } = comparisonFixture(t);
  const dump = (args, input) => {
    assert.equal(args[0], '--dump');
    assert.equal(input, undefined);
    return 'https://existing.example/page#another';
  };
  // Act
  const failed = auditLinks({ base }, dump, directory);
  // Assert
  assert.equal(failed, false);
  assert.match(
    readFileSync(join(directory, 'reports/links/new/audit.md'), 'utf8'),
    /Checked 0 unique URLs/,
  );
});

for (const [code, blocks] of [
  [404, true],
  [410, true],
  [403, false],
  [429, false],
  [503, false],
  [null, false],
  [200, false],
]) {
  test(
    'new link with status ' + code + ' blocks validation only for 404 or 410',
    (t) => {
      // Arrange
      const { directory, base } = comparisonFixture(t);
      const url = 'https://existing.example/page?new=1';
      const run = (args, input, path) => {
        if (args[0] === '--dump') return path === base ? '' : url;
        assert.equal(input, url + '\n');
        return JSON.stringify({
          error_map: { stdin: [{ url, status: { code } }] },
        });
      };
      // Act
      const failed = auditLinks({ base }, run, directory);
      // Assert
      assert.equal(failed, blocks);
      const report = JSON.parse(
        readFileSync(join(directory, 'reports/links/new/audit.json'), 'utf8'),
      );
      assert.equal(report.scope, 'new');
      assert.deepEqual(
        report.links.map((link) => link.sources),
        [['README.md']],
      );
    },
  );
}

test('initial pushes check every destination, full audits and valid exceptions remain advisory', (t) => {
  // Arrange
  const { directory, base } = comparisonFixture(t);
  const url = 'https://existing.example/page';
  const run = (args) =>
    args[0] === '--dump'
      ? ''
      : JSON.stringify({
          error_map: { stdin: [{ url, status: { code: 404 } }] },
        });
  // Act
  const full = auditLinks({}, run, directory);
  const initial = auditLinks({ initial: true }, run, directory);
  writeFileSync(
    join(directory, 'link-check-allowlist.json'),
    JSON.stringify([
      { url, reason: 'Pending review', effectiveUntil: '2099-12-31' },
    ]),
  );
  const exempted = auditLinks({ initial: true }, run, directory);
  // Assert
  assert.equal(full, false);
  assert.equal(initial, true);
  assert.equal(exempted, false);
  assert.throws(
    () => auditLinks({ base, initial: true }, run, directory),
    /baseline/,
  );
  assert.throws(() =>
    auditLinks({ base: join(directory, 'missing') }, run, directory),
  );
});
