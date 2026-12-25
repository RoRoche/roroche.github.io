import test from 'node:test';
import assert from 'node:assert/strict';
import {
  careerYears,
  publishedCounts,
  discoverTools,
} from '../src/lib/metrics.mjs';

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

test('only distinct additional tools with matching active public repositories are counted', async () => {
  const names = [
    'known',
    'module',
    'eo-plantuml-builder',
    'extra',
    'extra',
    'fork',
    'archived',
    'private',
    'redirect',
    'missing',
  ];
  const request = async (url) => {
    if (url.endsWith('/'))
      return new Response(names.map((name) => `<a href="${name}/">`).join(''));
    const name = url.split('/').at(-1);
    if (name === 'missing') return new Response(null, { status: 404 });
    return Response.json({
      full_name: name === 'redirect' ? 'other/tool' : 'RoRoche/' + name,
      fork: name === 'fork',
      private: name === 'private',
      archived: name === 'archived',
    });
  };
  const tools = await discoverTools(
    [{ name: 'known', artifact: 'module' }],
    request,
  );
  assert.deepEqual(tools, ['extra']);
});

test('failed or malformed lookups leave the local catalogue intact', async () => {
  const unavailable = () => new Response(null, { status: 503 });
  const index = new Response('<a href="tool/">');
  assert.deepEqual(await discoverTools([], unavailable), []);
  assert.deepEqual(
    await discoverTools([], (url) =>
      url.endsWith('/') ? index : unavailable(),
    ),
    [],
  );
  assert.deepEqual(await discoverTools([], () => new Response('invalid')), []);
  assert.deepEqual(
    await discoverTools([], () => {
      throw new Error('timeout');
    }),
    [],
  );
});
