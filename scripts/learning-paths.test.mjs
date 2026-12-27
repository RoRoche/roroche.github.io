import test from 'node:test';
import assert from 'node:assert/strict';
import { learningPaths, paths } from '../src/lib/learning-paths.ts';
import { topics } from '../src/data/topics.ts';

test('six learning paths cover every topic in three distinct steps', () => {
  const all = learningPaths([]);
  assert.equal(all.length, 6);
  assert.deepEqual(
    new Set(all.flatMap((path) => path.steps)),
    new Set(Object.keys(topics)),
  );
  assert.ok(all.every((path) => path.picks.length === 0));
});
test('learning paths vary resource formats, skip missing resources and avoid repeats', () => {
  const items = ['architecture', 'oop', 'oop', 'elegant-objects'].map(
    (topic, i) => ({
      path: String(i),
      title: String(i),
      kind: i === 2 ? 'Talks' : 'Articles',
      topics: [topic],
    }),
  );
  const results = learningPaths(items);
  assert.deepEqual(
    results[0].picks.map((i) => i.path),
    ['0', '2', '3'],
  );
  const shared = learningPaths([
    { ...items[0], topics: paths.flatMap((p) => p.steps) },
  ]);
  assert.equal(shared.flatMap((p) => p.picks).length, 1);
});
