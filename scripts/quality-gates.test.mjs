import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qualityGates } from '../src/lib/quality-gates.mjs';
import pkg from '../package.json' with { type: 'json' };
import mutation from '../stryker.config.json' with { type: 'json' };
import lighthouse from '../lighthouserc.cjs';
const coverage = pkg.scripts['test:coverage'];

test('reads the blocking thresholds and normalizes fractional Lighthouse scores', () => {
  const rules = structuredClone(lighthouse.ci);
  rules.assert.assertions['categories:seo'][1].minScore = 0.923;
  const [unit, stryker, audit] = qualityGates(
    '--test-coverage-lines=81.5 --test-coverage-functions 82 --test-coverage-branches=70',
    { ...mutation, thresholds: { break: 88, high: 98 } },
    rules,
  );
  assert.deepEqual(unit.values, [
    ['Lines', '81.5%'],
    ['Branches', '70%'],
    ['Functions', '82%'],
  ]);
  assert.equal(stryker.values[0][1], '88%');
  assert.deepEqual(audit.values.at(-1), ['SEO', '92.3%']);
});
test('refuses missing, ambiguous or non-blocking gates', () => {
  for (const option of [
    '',
    coverage + ' --test-coverage-lines=90',
    coverage.replace(/lines=\d+/, 'lines=110'),
  ])
    assert.throws(() => qualityGates(option, mutation, lighthouse.ci));
  const rules = structuredClone(lighthouse.ci);
  rules.assert.assertions['categories:seo'][0] = 'warn';
  assert.throws(
    () => qualityGates(coverage, mutation, rules),
    /blocking budget/,
  );
  assert.throws(
    () =>
      qualityGates(coverage, { ...mutation, thresholds: {} }, lighthouse.ci),
    /mutation score/,
  );
});

test('Lighthouse blocks category regressions and warns on median timing and layout budgets', () => {
  // Arrange
  const {
    collect,
    assert: { assertions },
  } = lighthouse.ci;

  // Act
  const [, , audit] = qualityGates(coverage, mutation, lighthouse.ci);

  // Assert
  assert.equal(collect.numberOfRuns, 3);
  assert.deepEqual(audit.values, [
    ['Performance', '95%'],
    ['Accessibility', '100%'],
    ['Best practices', '95%'],
    ['SEO', '100%'],
  ]);
  for (const [key, rule] of Object.entries(assertions)) {
    if (key.startsWith('categories:'))
      assert.equal(rule[1].aggregationMethod, 'median');
  }
  for (const [key, maxNumericValue] of Object.entries({
    'first-contentful-paint': 1800,
    'largest-contentful-paint': 2500,
    'total-blocking-time': 200,
    'cumulative-layout-shift': 0.1,
  })) {
    assert.deepEqual(assertions[key], [
      'warn',
      { maxNumericValue, aggregationMethod: 'median' },
    ]);
  }
});
