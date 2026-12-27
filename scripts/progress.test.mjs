import test from 'node:test';
import assert from 'node:assert/strict';
import { readProgress, progressFor } from '../src/lib/progress.mjs';

test('invalid or malformed saved data cannot validate a step', () => {
  for (const raw of ['null', '{', '[]', '{"path/topic":false,"invalid":"/"}'])
    assert.equal(readProgress(raw).size, 0);
});
test('retains credit for replaced resources within a single path', () => {
  const steps = [
    { key: 'one/topic', url: '/new' },
    { key: 'two/topic', url: '/next' },
  ];
  const saved = readProgress('{"one/topic":"/old"}');
  assert.deepEqual(progressFor(steps, saved), {
    count: 1,
    next: steps[1],
    updated: [steps[0]],
  });
  saved.set('two/topic', '/next');
  assert.equal(progressFor(steps, saved).next, undefined);
  saved.clear();
  assert.equal(progressFor(steps, saved).count, 0);
});
