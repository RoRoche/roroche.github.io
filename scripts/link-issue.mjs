import { readFileSync } from 'node:fs';

const marker = '<!-- website:external-link-audit -->';
const title = 'Repair broken external links';
const bot = 'github-actions[bot]';

function validate(report, inventory) {
  const links = report?.links;
  if (
    report?.scope !== 'all' ||
    !Array.isArray(links) ||
    !links.length ||
    !report.pages ||
    report.pages !== inventory?.pages ||
    links.length !== inventory.links.length ||
    links.some(
      ({ url, state }, i) =>
        url !== inventory.links[i].url ||
        !['broken', 'healthy', 'unreachable', 'redirected'].includes(state),
    )
  ) {
    throw new Error('Expected a complete full-site link audit');
  }
}

async function findIssue(request) {
  for (let page = 1; ; page++) {
    const rows = await request(
      `?state=all&creator=${encodeURIComponent(bot)}&per_page=100&page=${page}`,
    );
    const match = rows.find(
      (row) =>
        !row.pull_request &&
        row.user?.login === bot &&
        row.body?.startsWith(marker),
    );
    if (match || rows.length < 100) return match;
  }
}

// Keep text supplied by external sites and article authors out of GitHub markup.
const code = (text) =>
  '`' + text.replaceAll('`', '%60').replace(/[\r\n]/g, ' ') + '`';

export async function syncIssue({ report, inventory, runUrl, request }) {
  validate(report, inventory);
  const issue = await findIssue(request);
  const open = issue?.state === 'open';
  const lines = [marker, '', '[Full audit and reports](' + runUrl + ')', ''];
  const pending = report.links.filter((link) => {
    if (link.exception) return false;
    if (link.state === 'broken') return true;
    // A timeout cannot confirm that a previously broken URL recovered.
    return (
      open &&
      link.state === 'unreachable' &&
      issue.body.includes('- ' + code(link.url) + ' — ')
    );
  });
  if (!pending.length) {
    if (!open) return 'No issue needed';
    lines.push('No outstanding broken links remain in the full audit.');
    await request('/' + issue.number, {
      state: 'closed',
      body: lines.join('\n'),
    });
    return 'Closed #' + issue.number;
  }
  lines.push(
    'Update or remove each broken destination. Recheck previously broken links that are temporarily unreachable.',
    '',
  );
  for (const link of pending) {
    const status =
      link.state === 'broken' ? 'HTTP ' + link.code : 'Awaiting verification';
    lines.push(
      `- ${code(link.url)} — ${status}`,
      '  - Sources — ' + link.sources.map(code).join(', '),
    );
  }
  const body = lines.join('\n');
  if (!issue) {
    const created = await request('', { title, body });
    return 'Created #' + created.number;
  }
  if (open && issue.body === body) return 'Unchanged #' + issue.number;
  await request('/' + issue.number, { state: 'open', body });
  return (open ? 'Updated #' : 'Reopened #') + issue.number;
}

export function githubIssues(env, send = fetch) {
  const endpoint = `${env.GITHUB_API_URL}/repos/${env.GITHUB_REPOSITORY}/issues`;
  return async (path, payload) => {
    const method = payload ? (path ? 'PATCH' : 'POST') : 'GET';
    const response = await send(endpoint + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + env.GH_TOKEN,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
      redirect: 'error',
    });
    if (!response.ok)
      throw new Error(
        `GitHub Issues ${method} failed (HTTP ${response.status})`,
      );
    return response.json();
  };
}

if (import.meta.main) {
  const env = process.env;
  const read = (name) =>
    JSON.parse(readFileSync('reports/links/' + name + '.json', 'utf8'));
  console.log(
    await syncIssue({
      report: read('audit'),
      inventory: read('inventory'),
      runUrl: `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`,
      request: githubIssues(env),
    }),
  );
}
