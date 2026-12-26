import test from 'node:test';
import assert from 'node:assert/strict';
import { projects } from '../src/data/projects.ts';
import docs from '../src/data/project-docs.json' with { type: 'json' };
import {
  collectProject,
  installation,
  extractDocs,
} from '../src/lib/project-feed.ts';

test('only curated projects have offline examples and installation instructions', async () => {
  assert.deepEqual(
    projects.map((p) => p.name),
    ['eoconfig', 'eorules', 'kstreamsmatchers', 'class-diagram-maven-plugin'],
  );
  for (const { name, examples } of projects) {
    const item = await collectProject(name, docs[name], async () => {
      throw new Error('offline');
    });
    assert.equal(item.verified, false);
    assert.equal(item.version, docs[name].version);
    assert.equal(item.docs.ref, 'local');
    assert.equal(item.docs.snippets.length, examples.length);
    assert.equal(item.stars, undefined);
    const commands = installation(name, item.version);
    assert.equal(commands.length, name.endsWith('plugin') ? 1 : 3);
    for (const { code } of commands) assert.ok(code.includes(item.version));
  }
  assert.throws(() => installation('eoconfig', '1.2.3-SNAPSHOT'));
  assert.match(
    installation('eorules', '1.2.3')[1].code,
    /implementation\(".*eorules-annotations:1.2.3"\)\n {2}testImplementation/,
  );
});
test('Maven coordinates are independent of GitHub releases and main branch scores', async () => {
  const request = async (url) => {
    if (url.endsWith('maven-metadata.xml'))
      return new Response(
        '<artifactId>eorules</artifactId><release>1.2.3</release>',
      );
    if (url.endsWith('.pom'))
      return new Response(
        '<artifactId>' +
          url.split('/').at(-3) +
          '</artifactId><java.version>25</java.version>',
        { headers: { 'Last-Modified': '2026-03-04' } },
      );
    if (url.includes('contributors'))
      return Response.json([{ login: 'a' }], {
        headers: { link: '<https://example.org/?page=8>; rel="last"' },
      });
    if (url.includes('releases/latest'))
      return Response.json({
        tag_name: 'v2.0.0',
        published_at: '2026-04-04',
        body: '- New rule by @example',
      });
    if (url.includes('workflow'))
      return Response.json({
        workflow_runs: [{ status: 'completed', conclusion: 'success' }],
      });
    if (url.includes('codecov')) return new Response('<text>85%</text>');
    if (url.includes('stryker')) return Response.json({ message: '98.5%' });
    if (url.endsWith('CONTRIBUTING.md')) return new Response('guide');
    if (url.includes('/1.2.3/README'))
      return new Response(
        '## Features\n- Rules\n## Usage\n' +
          docs.eorules.snippets
            .map((code) => '\x60\x60\x60java\n' + code + '\n\x60\x60\x60')
            .join('\n'),
      );
    return Response.json({
      full_name: 'RoRoche/eorules',
      stargazers_count: 0,
      forks_count: 1,
      license: { spdx_id: 'MIT' },
    });
  };
  const item = await collectProject('eorules', docs.eorules, request);
  assert.equal(item.version, '1.2.3');
  assert.equal(item.date, '2026-03-04');
  assert.equal(item.java, 25);
  assert.equal(item.docs.ref, item.version);
  assert.deepEqual(item.latest.notes, ['New rule']);
  assert.equal(item.latest.tag, 'v2.0.0');
  assert.deepEqual(
    [item.stars, item.forks, item.contributors, item.license],
    [0, 1, 8, 'MIT'],
  );
  assert.deepEqual(
    [item.build, item.coverage, item.mutation],
    ['success', '85%', '98.5%'],
  );
  const incomplete = await collectProject('eorules', docs.eorules, (url) =>
    url.includes('annotations')
      ? new Response(null, { status: 404 })
      : request(url),
  );
  assert.equal(incomplete.verified, false);
});
test('malformed or mismatched responses cannot replace verified reference data', async () => {
  assert.equal(extractDocs('eoconfig', '## Features\n- x'), undefined);
  const item = await collectProject(
    'eoconfig',
    docs.eoconfig,
    async (url) =>
      new Response(
        url.includes('metadata')
          ? '<artifactId>eoconfig</artifactId><release>latest</release>'
          : url.includes('stryker')
            ? '{"message":"101%"}'
            : 'invalid',
      ),
  );
  assert.equal(item.mutation, undefined);
  assert.equal(item.verified, false);
  assert.equal(item.latest, undefined);
  assert.equal(item.contributors, undefined);
});
