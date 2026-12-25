import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import matter from 'gray-matter';

const dir = 'src/content/manifesto/';
const files = readdirSync(dir)
  .filter((name) => name.endsWith('.md'))
  .sort();
const principles = files.map((name) =>
  matter(readFileSync(dir + name, 'utf8')),
);

test('the manifesto keeps three ordered principles per pillar', () => {
  const pillars = ['Architecture', 'Quality', 'Automation', 'Leadership'];
  const expected = pillars.flatMap((name) => Array(3).fill(name));
  assert.deepEqual(
    principles.map(({ data }) => data.pillar),
    expected,
  );
  assert.equal(new Set(principles.map(({ data }) => data.title)).size, 12);
});
test('each principle has a stable numbered slug, conviction, practices and resources', () => {
  for (const [index, { data, content }] of principles.entries()) {
    const prefix = String(index + 1).padStart(2, '0');
    assert.match(files[index], new RegExp('^' + prefix + '-[a-z-]+[.]md$'));
    assert.ok(content.trim().length > 0);
    assert.ok(data.practice.length > 0);
    assert.ok(data.work.length > 0);
  }
});
