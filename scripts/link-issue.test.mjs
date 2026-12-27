import { test } from 'node:test';
import assert from 'node:assert/strict';
import { githubIssues, syncIssue } from './link-issue.mjs';

function audit(states, request) {
  const links = states.map((state, i) => ({
    url: 'https://example.org/' + i,
    state,
    code: state === 'broken' ? 404 : null,
    sources: ['/articles/', 'README.md'],
  }));
  return {
    request,
    runUrl: 'https://github.com/example/site/actions/runs/123',
    inventory: { pages: 2, links },
    report: { pages: 2, scope: 'all', links },
  };
}

test('creates one issue, updates it, keeps uncertain links open, closes and reopens the same issue', async () => {
  // Arrange
  const issues = [];
  const writes = [];
  const request = async (path, body) => {
    if (!body) return issues;
    writes.push(path);
    if (!path)
      issues.push({
        number: 42,
        user: { login: 'github-actions[bot]' },
        state: 'open',
      });
    return Object.assign(issues[0], body);
  };
  const sync = (...states) => syncIssue(audit(states, request));
  // Act and assert each state transition
  assert.equal(await sync('unreachable', 'redirected'), 'No issue needed');
  assert.equal(await sync('broken', 'broken'), 'Created #42');
  assert.match(issues[0].body, /README.md/);
  assert.equal(await sync('broken', 'broken'), 'Unchanged #42');
  assert.equal(await sync('healthy', 'unreachable'), 'Updated #42');
  assert.match(issues[0].body, /Awaiting verification/);
  assert.doesNotMatch(issues[0].body, /example.org\/0/);
  assert.equal(await sync('healthy', 'healthy'), 'Closed #42');
  assert.equal(issues[0].state, 'closed');
  assert.equal(await sync('healthy'), 'No issue needed');
  assert.equal(await sync('broken'), 'Reopened #42');
  assert.equal(issues[0].state, 'open');
  assert.deepEqual(writes, ['', '/42', '/42', '/42']);
});

test('exemptions remain advisory and incomplete reports never reach GitHub', async () => {
  // Arrange
  const input = audit(['broken'], async () => []);
  input.report.links[0].exception = { reason: 'Tracked elsewhere' };
  // Act
  const result = await syncIssue(input);
  // Assert
  assert.equal(result, 'No issue needed');
  for (const change of [
    { scope: 'new' },
    { pages: 0 },
    { links: [] },
    { links: [{ state: 'invalid' }] },
  ]) {
    await assert.rejects(
      syncIssue({
        ...input,
        report: { ...input.report, ...change },
        request: assert.fail,
      }),
      /complete full-site/,
    );
  }
});

test('paginates past pull requests and human issues and uses the managed marker', async () => {
  // Arrange
  const body = '<!-- website:external-link-audit -->';
  const managed = {
    number: 77,
    user: { login: 'github-actions[bot]' },
    state: 'open',
    body,
  };
  const calls = [];
  const request = async (path, update) => {
    calls.push(path);
    if (update) return;
    if (path.endsWith('&page=1'))
      return Array(100).fill({ ...managed, number: 12, pull_request: {} });
    return [
      { ...managed, number: 13, user: { login: 'human' } },
      { ...managed, number: 14, body: 'Other issue' },
      managed,
    ];
  };
  // Act
  const result = await syncIssue(audit(['broken'], request));
  // Assert
  assert.equal(result, 'Updated #77');
  assert.equal(calls.length, 3);
  assert.equal(calls[2], '/77');
});

test('GitHub adapter authenticates reads and writes and fails on API errors', async () => {
  // Arrange
  const env = {
    GITHUB_API_URL: 'https://api.github.com',
    GITHUB_REPOSITORY: 'example/site',
    GH_TOKEN: 'fixture',
  };
  const methods = [];
  const request = githubIssues(env, async (url, options) => {
    assert.ok(
      url.startsWith('https://api.github.com/repos/example/site/issues'),
    );
    assert.equal(options.headers.Authorization, 'Bearer fixture');
    methods.push(options.method);
    return Response.json({}, { status: methods.length === 3 ? 403 : 200 });
  });
  // Act
  await request('?state=all');
  await request('', { title: 'Audit' });
  // Assert
  await assert.rejects(
    request('/1', { state: 'closed' }),
    /PATCH failed .*403/,
  );
  assert.deepEqual(methods, ['GET', 'POST', 'PATCH']);
});
