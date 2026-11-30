import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { initializeAnalytics } from '../src/scripts/analytics.mjs';
import {
  alternateHosts,
  createBrowser,
  invalidResponses,
} from './fixtures/analytics.mjs';

for (const host of alternateHosts) {
  test(`analytics does not send requests on ${host}`, () => {
    // Arrange
    const { browser, scripts, requests } = createBrowser(host);

    // Act
    initializeAnalytics(browser);

    // Assert
    assert.equal(scripts.length, 0);
    assert.equal(requests.length, 0);
  });
}

test('production loads one asynchronous tracker and displays visits for the exact article path', async () => {
  // Arrange
  const { browser, scripts, requests, counter, selectors, elements } =
    createBrowser('roroche.github.io');

  // Act
  initializeAnalytics(browser);
  initializeAnalytics(browser);
  await setImmediate();

  // Assert
  assert.equal(scripts.length, 1);
  assert.deepEqual(selectors, [
    'script[data-goatcounter]',
    '[data-visit-count]',
    'script[data-goatcounter]',
  ]);
  assert.deepEqual(elements, ['script']);
  assert.equal(scripts[0].src, 'https://gc.zgo.at/count.js');
  assert.equal(scripts[0].async, true);
  assert.equal(
    scripts[0].dataset.goatcounter,
    'https://roroche.goatcounter.com/count',
  );
  assert.equal(requests.length, 1);
  assert.equal(
    requests[0][0],
    'https://roroche.goatcounter.com/counter/%2Farticles%2Fan-article%2F.json',
  );
  assert.equal(requests[0][1].credentials, 'omit');
  assert.equal(requests[0][1].referrerPolicy, 'no-referrer');
  assert.equal(counter.textContent, '1,234 visits');
  assert.equal(counter.hidden, false);
});

test('does not request a counter without a path', () => {
  // Arrange
  const { browser, counter, requests } = createBrowser('roroche.github.io');
  counter.dataset.visitCount = '';

  // Act
  initializeAnalytics(browser);

  // Assert
  assert.equal(requests.length, 0);
  assert.equal(counter.hidden, true);
});

test('uses the singular label for one visit', async () => {
  // Arrange
  const { browser, counter } = createBrowser(
    'roroche.github.io',
    Response.json({ count: '1' }),
  );

  // Act
  initializeAnalytics(browser);
  await setImmediate();

  // Assert
  assert.equal(counter.textContent, '1 visit');
  assert.equal(counter.hidden, false);
});

test('never accepts a valid-looking count in a non-404 error response', async () => {
  // Arrange
  const { browser, counter } = createBrowser(
    'roroche.github.io',
    Response.json({ count: '12' }, { status: 500 }),
  );

  // Act
  initializeAnalytics(browser);
  await setImmediate();

  // Assert
  assert.equal(counter.hidden, true);
});
for (const [description, response] of invalidResponses) {
  test(`${description} leaves the counter hidden`, async () => {
    // Arrange
    const { browser, counter } = createBrowser('roroche.github.io', response());

    // Act
    initializeAnalytics(browser);
    await setImmediate();

    // Assert
    assert.equal(counter.hidden, true);
    assert.equal(counter.textContent, '');
  });
}

test('a new article displays the explicit zero returned by GoatCounter with HTTP 404', async () => {
  // Arrange
  const { browser, counter } = createBrowser(
    'roroche.github.io',
    Response.json({ count: '0', count_unique: '0' }, { status: 404 }),
  );

  // Act
  initializeAnalytics(browser);
  await setImmediate();

  // Assert
  assert.equal(counter.textContent, '0 visits');
  assert.equal(counter.hidden, false);
});

test('an error response cannot provide a nonzero visit count', async () => {
  // Arrange
  const { browser, counter } = createBrowser(
    'roroche.github.io',
    Response.json({ count: '12' }, { status: 404 }),
  );

  // Act
  initializeAnalytics(browser);
  await setImmediate();

  // Assert
  assert.equal(counter.hidden, true);
});
