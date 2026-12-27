import test from 'node:test';
import assert from 'node:assert/strict';
import { guides, pillars } from '../src/data/topic-guides.ts';
import { topics } from '../src/data/topics.ts';
import { topicGuide } from '../src/lib/topic-guide.ts';

const entry = (path, kind, ...ids) => ({
  path,
  kind,
  title: path,
  topics: ids,
});
test('all twelve guides have exactly one pillar and distinct editorial picks', () => {
  const ids = Object.keys(topics).sort();
  assert.equal(ids.length, 12);
  assert.deepEqual(Object.values(pillars).flat().sort(), ids);
  assert.deepEqual(Object.keys(guides).sort(), ids);
  for (const { start = [] } of Object.values(guides)) {
    assert.equal(start.length, new Set(start).size);
    assert.ok(start.length <= 3);
  }
});
test('a guide skips missing picks, favors different formats and ranks shared topics', () => {
  const items = [
    entry('a', 'Articles', 'testing', 'quality'),
    entry('b', 'Articles', 'testing', 'quality', 'automation'),
    entry('c', 'Projects', 'testing', 'quality', 'automation'),
    entry('d', 'Talks', 'ai'),
    entry('talks/#beyond-assert-equals', 'Talks', 'testing', 'oop'),
  ];
  const result = topicGuide('testing', items);
  assert.equal(result.total, 4);
  assert.deepEqual(
    result.groups.map((g) => g.count),
    ['2 articles', '1 project', '1 talk'],
  );
  assert.deepEqual(
    result.start.map((i) => i.path),
    ['talks/#beyond-assert-equals', 'a', 'c'],
  );
  assert.deepEqual(result.related, ['quality', 'automation', 'oop']);
  assert.deepEqual(topicGuide('testing', items.toReversed()), result);
});
test('related overrides only link to topics with published content', () => {
  const result = topicGuide('mutation-testing', [
    entry('a', 'Talks', 'mutation-testing', 'quality'),
    entry('b', 'Articles', 'testing'),
  ]);
  assert.deepEqual(result.related, ['testing', 'quality']);
  assert.equal(result.start.length, 1);
});

test('only published editorial links can extend the three related topic slots', () => {
  const items = [
    entry(
      'a',
      'Talks',
      'automation',
      'quality',
      'testing',
      'oop',
      'leadership',
    ),
    entry('b', 'Articles', 'mutation-testing'),
  ];
  assert.deepEqual(topicGuide('automation', items).related, [
    'quality',
    'testing',
    'mutation-testing',
  ]);
  items.push(entry('c', 'Articles', 'developer-experience'));
  assert.deepEqual(topicGuide('automation', items).related, [
    'quality',
    'testing',
    'mutation-testing',
    'developer-experience',
  ]);
});
