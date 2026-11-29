import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stagedTestPlan } from './staged-test-plan.mjs';

test('selects browser and unit tests according to changed paths', () => {
  for (const file of [
    'src/pages/talks.astro',
    'src/styles/global.css',
    'public/index.html',
    'tests/e2e/site.spec.ts',
    'astro.config.mjs',
    'playwright.config.ts',
  ]) {
    assert.equal(stagedTestPlan([file]).browser, true, file);
  }
  assert.deepEqual(stagedTestPlan(['README.md']), {
    browser: false,
    unitTests: [],
  });
  assert.deepEqual(stagedTestPlan(['scripts/sync-articles.mjs']).unitTests, [
    'scripts/sync-articles.test.mjs',
  ]);
  assert.deepEqual(stagedTestPlan(['src/scripts/analytics.mjs']), {
    browser: true,
    unitTests: ['scripts/analytics.test.mjs'],
  });
  assert.deepEqual(stagedTestPlan(['scripts/analytics.test.mjs']).unitTests, [
    'scripts/analytics.test.mjs',
  ]);
  assert.deepEqual(stagedTestPlan(['package-lock.json']), {
    browser: true,
    unitTests: ['scripts/*.test.mjs'],
  });
});
