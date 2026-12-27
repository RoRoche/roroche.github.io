import { searchQuery } from '../src/lib/search-query.mjs';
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

test('query translations preserve unrelated terms and classifier input', () => {
  for (const [term, expected] of [
    ['EXPÉRIENCE développeur', 'developer experience'],
    ['qualite logicielle', 'software quality'],
    ['PBT', 'property based testing'],
    ['JUG', 'java user group'],
    ['CI', 'continuous integration'],
    ['OSS', 'open source'],
    ['Tech Lead', 'technical leadership'],
  ])
    assert.equal(searchQuery(term), expected);
  for (const term of ['SOLID', 'ArchUnit', 'car park', 'jugular'])
    assert.equal(searchQuery(term), term);
  assert.equal(searchable('dette cognitive'), 'dette cognitive');
});
