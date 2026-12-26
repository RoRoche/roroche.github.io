import test from 'node:test';
import assert from 'node:assert/strict';
import { careerYears, publishedCounts } from '../src/lib/metrics.mjs';

test('experience increases in October', () => {
  const before = new Date('2026-09-30T23:59:59Z');
  const after = new Date('2026-10-01T00:00:00Z');
  assert.equal(careerYears(before), 15);
  assert.equal(careerYears(after), 16);
});

test('counts all published articles and only talks through today', () => {
  const articles = [false, false, true, false, false].map((draft) => ({
    data: { draft },
  }));
  const talks = [{ date: '2026-12-10' }, { date: '2026-12-11' }];
  const counts = publishedCounts(articles, talks, new Date('2026-12-10'));
  assert.deepEqual(counts, { articles: 4, talks: 1 });
});
