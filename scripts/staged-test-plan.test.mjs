import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stagedTestPlan } from './staged-test-plan.mjs';
import { browserFiles, testPlans } from './fixtures/staged-test-plan.mjs';

for (const file of browserFiles) {
  test(`selects browser tests for ${file}`, () => {
    // Arrange
    const files = [file];

    // Act
    const plan = stagedTestPlan(files);

    // Assert
    assert.equal(plan.browser, true);
  });
}

for (const [file, expected] of testPlans) {
  test(`selects tests for ${file}`, () => {
    // Arrange
    const files = [file];

    // Act
    const plan = stagedTestPlan(files);

    // Assert
    assert.deepEqual(plan, expected);
  });
}

test('selects browser tests when only one of several files affects the site', () => {
  // Arrange
  const files = ['README.md', 'src/pages/talks.astro'];

  // Act
  const plan = stagedTestPlan(files);

  // Assert
  assert.equal(plan.browser, true);
  assert.deepEqual(plan.unitTests, []);
});
