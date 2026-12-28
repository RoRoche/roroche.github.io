import { test } from 'node:test';
import assert from 'node:assert/strict';
import reporter, {
  measurements,
  lighthouseScores,
  mutationScore,
} from './quality-report.mjs';
import { validateReport } from '../src/lib/validation-report.mjs';

test('only the final Node summary contributes passed tests and coverage', async () => {
  const totals = {
    coveredLinePercent: 95,
    coveredBranchPercent: 91,
    coveredFunctionPercent: 92,
  };
  const values = [];
  for await (const line of reporter([
    { type: 'test:coverage', data: { summary: { totals } } },
    { type: 'test:summary', data: { file: 'one', success: true } },
    { type: 'test:summary', data: { success: true, counts: { passed: 15 } } },
  ]))
    values.push(JSON.parse(line));
  assert.deepEqual(values, [
    { unit: 15, coverage: { Lines: 95, Branches: 91, Functions: 92 } },
  ]);
});

test('Lighthouse takes the lowest page median per category and requires every run', () => {
  const collect = { url: ['a', 'b'], numberOfRuns: 3 };
  const runs = [1, 0.2, 0.95, 0.87, 1, 0.8].map((performance, i) => ({
    url: i < 3 ? 'a' : 'b',
    summary: { performance, seo: 1, accessibility: 1, 'best-practices': 1 },
  }));
  assert.equal(lighthouseScores(runs, collect).Performance, 87);
  assert.throws(() => lighthouseScores(runs.slice(1), collect), /Incomplete/);
});
test('mutation score counts timeouts as detected and excludes invalid mutants', () => {
  const files = {
    'file.ts': {
      mutants: [
        'Killed',
        'Timeout',
        'NoCoverage',
        'Survived',
        'Ignored',
        'RuntimeError',
        'CompileError',
      ].map((status) => ({ status })),
    },
  };
  assert.equal(mutationScore(files), 50);
  assert.throws(() => mutationScore({}));
  assert.throws(() =>
    mutationScore({ a: { mutants: [{ status: 'Pending' }] } }),
  );
});
test('only a complete summary from the matching revision and run can be published', () => {
  const commit = 'a'.repeat(40);
  const report = {
    version: 1,
    run: '42',
    commit,
    articles: 'b'.repeat(40),
    unit: 14,
    browser: 7,
    flaky: 0,
    date: '2026-01-01T00:00:00.000Z',
    scores: { Lines: 98 },
  };
  const check = (data) =>
    validateReport(data, commit, '42', [{ values: [['Lines', '85%']] }]);
  assert.deepEqual(check({ ...report, privateData: 'hidden' }), report);
  for (const invalid of [
    { run: '43' },
    { commit: 'c'.repeat(40) },
    { articles: '' },
    { date: 'invalid' },
    { unit: 0 },
    { browser: 0 },
    { scores: {} },
    { scores: { Lines: 101 } },
  ])
    assert.throws(() => check({ ...report, ...invalid }));
});

import {
  linkSummary,
  metrics,
  stale,
  summarize,
} from '../src/lib/site-metrics.mjs';

test('lab measurements use the highest page median and publish aggregates only', () => {
  const collect = {
    url: ['https://example.org/', 'https://example.org/about/'],
    numberOfRuns: 3,
  };
  const records = [15, 1, 100, 2, 20, 21].map((jsonPath, i) => ({
    url: collect.url[Math.floor(i / 3)],
    jsonPath,
  }));
  const load = (n) => ({
    audits: Object.fromEntries(
      metrics.map(([, , key], i) => [
        key,
        { numericValue: i === 0 ? 100 - n : n },
      ]),
    ),
  });
  const audit = {
    pages: 3,
    indexable: 2,
    listed: 2,
    errors: [],
    warnings: ['private'],
  };
  const data = measurements(records, audit, collect, load);
  const { summary, rows } = summarize(data, collect);
  assert.deepEqual(summary, {
    seo: { pages: 3, indexable: 2, listed: 2, errors: 0, warnings: 1 },
    performance: { FCP: 85, LCP: 20, TBT: 20, CLS: 20 },
  });
  assert.equal(rows[1].path, '/about/');
  assert.throws(() => measurements(records.slice(1), audit, collect, load));
  assert.throws(() => measurements(records, audit, collect, () => load(NaN)));
  assert.throws(() => summarize({ ...data, timings: [] }, collect));
  data.timings[0].values[0] = -1;
  assert.throws(() => summarize(data, collect));
});
test('full audit exposes counts and provenance and expires after fourteen days', () => {
  const counts = { healthy: 4, broken: 0, unreachable: 1, redirected: 2 };
  const date = '2026-01-01T00:00:00Z';
  assert.deepEqual(linkSummary({ ...counts, links: ['private'] }, '32', date), {
    ...counts,
    run: '32',
    date,
  });
  assert.throws(() => linkSummary({ ...counts, healthy: -1 }, '32', date));
  assert.throws(() => linkSummary(counts, '32', 'invalid'));
  const boundary = Date.parse(date) + 14 * 86400000;
  assert.equal(stale(date, boundary), false);
  assert.equal(stale(date, boundary + 1), true);
});
