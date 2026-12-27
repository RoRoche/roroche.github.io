import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, score, connect } from '../src/lib/recommendations.ts';

const item = (path, kind = 'Articles', topics = ['quality', 'testing']) => ({
  path,
  kind,
  topics,
});
test('classification prioritizes the title, expands aliases and applies exclusions', () => {
  assert.deepEqual(classify('DX', 'Quality', 'PIT'), [
    'developer-experience',
    'quality',
    'testing',
    'mutation-testing',
  ]);
  assert.deepEqual(
    classify('OOP', 'CI/CD', 'TDD', {
      include: ['leadership', 'oop'],
      exclude: ['automation'],
    }),
    ['leadership', 'oop', 'testing'],
  );
  assert.deepEqual(classify('avoiding pitfalls', '', ''), []);
});
test('scoring counts the primary topic once and excludes self links', () => {
  const source = item('a');
  assert.equal(score(source, source, true), 0);
  assert.equal(score(source, item('b', 'Talks'), true), 150);
  assert.equal(score(source, item('b', 'Articles', ['testing']), false), 45);
  assert.equal(score(source, item('c', 'Talks', []), false), 0);
});
test('recommendations are bidirectional, varied and stable under input reordering', () => {
  const items = [
    item('a'),
    item('b'),
    item('c'),
    item('d'),
    item('e', 'Talks', ['testing']),
    item('f', 'Book', []),
    item('g', 'Projects', []),
  ];
  const pairs = [
    ['a', 'f'],
    ['a', 'optional'],
  ];
  for (const order of [items, items.toReversed()]) {
    const find = connect(order, pairs, ['optional']);
    assert.deepEqual(
      find('a').related.map((i) => i.path),
      ['f', 'e', 'b', 'c'],
    );
    assert.deepEqual(find('f').related, [items[0]]);
    assert.deepEqual(
      find('a', ['f']).related.map((i) => i.path),
      ['e', 'b', 'c', 'd'],
    );
    assert.deepEqual(find('g').related, []);
    assert.equal(find('optional'), undefined);
  }
});
test('the catalog rejects missing targets, duplicate paths and repeated edges', () => {
  const items = [item('a'), item('b')];
  assert.throws(() => connect(items, [['a', 'c']]), /Unknown/);
  assert.throws(() => connect([...items, item('a')], []), /Duplicate/);
  assert.throws(
    () =>
      connect(items, [
        ['a', 'b'],
        ['b', 'a'],
      ]),
    /Duplicate/,
  );
  assert.throws(() => connect(items, [['b', 'b']]), /self/);
});

test('explicit topics can exceed four without expanding automatic classification', () => {
  const include = [
    'quality',
    'testing',
    'automation',
    'leadership',
    'mutation-testing',
  ];
  const text = 'Quality, testing, automation, leadership, mutation testing, AI';
  assert.equal(classify(text, '', '').length, 4);
  assert.deepEqual(classify(text, '', '', { include }), include);
  assert.deepEqual(
    classify(text, '', '', { include, exclude: ['mutation-testing'] }),
    include.slice(0, 4),
  );
});

test('learning paths reward forward steps once and never reverse the path', () => {
  const a = item('a', 'Articles', ['architecture']);
  const b = item('b', 'Articles', ['oop']);
  const c = item('c', 'Articles', ['elegant-objects']);
  assert.equal(score(a, b, false), 35);
  assert.equal(score(a, c, false), 15);
  assert.equal(score(c, a, false), 0);
});
test('principles exclude cited and omitted links even when curated and keep three slots', () => {
  const source = { ...item('principle', 'Principles'), links: ['cited'] };
  const find = connect(
    [
      source,
      ...['cited', 'omitted', 'a', 'b', 'c', 'd'].map((path) => item(path)),
    ],
    [
      ['principle', 'cited'],
      ['principle', 'omitted'],
      ['principle', 'd'],
    ],
  );
  const result = find('principle', ['omitted']);
  assert.deepEqual(
    result.related.map((i) => i.path),
    ['d', 'a', 'b'],
  );
  assert.equal(result.mentions.length, 3);
});
