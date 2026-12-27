import { test } from 'node:test';
import assert from 'node:assert/strict';
import reporter, {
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
