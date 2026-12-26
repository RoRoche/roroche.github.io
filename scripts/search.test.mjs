import test from 'node:test';
import assert from 'node:assert/strict';
import { searchable } from '../src/lib/search.mjs';
test('search expands engineering terms in both directions at word boundaries', () => {
  assert.match(searchable('Domain-Driven Design.'), /DDD/);
  assert.match(searchable('Use PIT.'), /mutation testing/);
  assert.match(searchable('CI/CD'), /continuous delivery/);
  assert.equal(
    searchable('portrait capital eoconfig'),
    'portrait capital eoconfig',
  );
});
