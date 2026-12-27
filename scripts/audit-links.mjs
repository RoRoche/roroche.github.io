import { parseArgs } from 'node:util';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DOMParser } from 'linkedom';
import { readPages, siteRoot } from './seo.mjs';

// Lychee 0.24.2. The detailed JSON shape is part of the adapter contract.
const image =
  'lycheeverse/lychee@sha256:eaff3e0a13603c9a701accfcc84f44158bb77bf36ecfa4622b626056c3463892';

function lychee(args, input, directory = '.') {
  const offline = input === undefined;
  const mounts = offline
    ? [
        '--network',
        'none',
        '-v',
        resolve(directory, 'README.md') + ':/input/README.md:ro',
      ]
    : [];
  const result = spawnSync(
    'docker',
    ['run', '--rm', '-i', ...mounts, image, ...args],
    { input, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  );
  if (result.error) throw result.error;
  // Lychee returns 2 for completed checks with link errors.
  if (result.status !== 0 && (offline || result.status !== 2))
    throw new Error(result.stderr || 'Lychee did not complete');
  return result.stdout;
}

export function inventory(dir, root, readme) {
  const pages = readPages(dir, root);
  if (!pages.has(root.href))
    throw new Error('Build the website before checking external links.');
  const urls = new Map(),
    shares = new Set();
  function add(raw, source) {
    const url = URL.parse(raw, root);
    if (
      !url ||
      !['https:', 'http:'].includes(url.protocol) ||
      url.origin === root.origin
    )
      return;
    if (url.username || url.password)
      throw new Error('Unexpected credentials in link from ' + source);
    url.hash = '';
    if (
      ['linkedin.com', 'www.linkedin.com'].includes(url.hostname) &&
      url.pathname.replace(/\/$/, '') === '/sharing/share-offsite'
    ) {
      shares.add(url.href);
      return;
    }
    if (!urls.has(url.href)) urls.set(url.href, new Set());
    urls.get(url.href).add(source);
  }
  for (const [url, { doc }] of pages) {
    const source = new URL(url).pathname;
    for (const el of doc.querySelectorAll(
      '[href],[src],[data-src],[poster],[action]',
    )) {
      for (const name of ['href', 'src', 'data-src', 'poster', 'action'])
        if (el.hasAttribute(name)) add(el.getAttribute(name), source);
    }
    for (const el of doc.querySelectorAll('[srcset]')) {
      for (const candidate of el.getAttribute('srcset').split(','))
        add(candidate.trim().split(/\s+/)[0], source);
    }
  }
  const rss = new DOMParser().parseFromString(
    readFileSync(join(dir, 'rss.xml'), 'utf8'),
    'text/xml',
  );
  if (!rss.querySelector('rss > channel')) throw new Error('Invalid RSS feed');
  for (const el of rss.querySelectorAll(
    'link,guid[isPermaLink="true"],[href],[url]',
  ))
    add(
      el.getAttribute('href') ??
        el.getAttribute('url') ??
        el.textContent.trim(),
      'rss.xml',
    );
  for (const raw of readme.split(/\r?\n/)) add(raw.trim(), 'README.md');
  const links = [...urls.keys()]
    .sort()
    .map((url) => ({ url, sources: [...urls.get(url)].sort() }));
  return { pages: pages.size, excludedShares: shares.size, links };
}

const advice = {
  broken: 'Check the destination manually and replace or remove the link.',
  unreachable: 'Retry later and verify access in a browser.',
  redirected: 'Review the permanent destination before updating the link.',
};

export function classify(code, redirects) {
  if (code === 404 || code === 410) return 'broken';
  if (!(code >= 200 && code < 300)) return 'unreachable';
  return redirects.some((hop) => [301, 308].includes(hop.code))
    ? 'redirected'
    : 'healthy';
}

export function validateAllowlist(entries, now = new Date()) {
  if (!Array.isArray(entries))
    throw new Error('Expected an array of link exceptions');
  const today = now.toISOString().slice(0, 10);
  const exceptions = new Map();
  for (const entry of entries) {
    const { url, reason, effectiveUntil } = entry ?? {};
    const target = typeof url === 'string' && URL.parse(url);
    if (
      !target ||
      !['https:', 'http:'].includes(target.protocol) ||
      target.username ||
      target.password ||
      url.includes('#') ||
      url.includes('*')
    )
      throw new Error('Expected an exact public HTTP(S) URL without fragments');
    if (exceptions.has(target.href))
      throw new Error('Duplicate link exception for ' + target.href);
    if (typeof reason !== 'string' || !reason.trim())
      throw new Error('Missing reason for ' + target.href);
    const date = new Date(effectiveUntil + 'T00:00:00Z');
    if (
      typeof effectiveUntil !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(effectiveUntil) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== effectiveUntil
    )
      throw new Error('Invalid effectiveUntil for ' + target.href);
    if (effectiveUntil < today)
      throw new Error(
        'Expired link exception for ' + target.href + ' on ' + effectiveUntil,
      );
    exceptions.set(target.href, { reason: reason.trim(), effectiveUntil });
  }
  return exceptions;
}

export function reportFor(
  { pages, excludedShares, links },
  raw,
  exceptions = new Map(),
) {
  const results = new Map();
  for (const group of [
    'success_map',
    'error_map',
    'timeout_map',
    'excluded_map',
  ]) {
    for (const row of Object.values(raw[group] ?? {}).flat())
      results.set(row.url, row);
  }
  const counts = { healthy: 0, redirected: 0, unreachable: 0, broken: 0 };
  const checked = links.map((link) => {
    const result = results.get(link.url);
    if (!result) throw new Error('Missing Lychee result for ' + link.url);
    const code = result.status.code ?? null;
    const redirects = result.redirects?.redirects ?? [];
    const state = classify(code, redirects);
    const exception =
      state === 'healthy' ? undefined : exceptions.get(link.url);
    if (exception) counts.exempted = (counts.exempted ?? 0) + 1;
    else counts[state]++;
    return {
      ...link,
      state,
      exception,
      code,
      detail: result.status.text,
      redirects,
      recommendation: advice[state],
    };
  });
  return { pages, excludedShares, counts, links: checked };
}

function newDestinations(current, baseline) {
  const known = new Set(baseline.links.map((link) => link.url));
  return {
    ...current,
    links: current.links.filter((link) => !known.has(link.url)),
  };
}

export function markdown(report) {
  const lines = [
    report.scope === 'new' ? '# New external links' : '# External link audit',
    '',
    `Scanned ${report.pages} HTML pages, README.md and rss.xml. Checked ${report.links.length} unique URLs. Excluded ${report.excludedShares} LinkedIn share actions.`,
    '',
  ];
  for (const [state, count] of Object.entries(report.counts))
    lines.push(`- ${state} — ${count}`);
  for (const state of ['broken', 'unreachable', 'redirected', 'exempted']) {
    if (!report.counts[state]) continue;
    lines.push(
      '',
      `## ${state}`,
      '',
      advice[state] ?? 'Review each exception before it expires.',
      '',
    );
    for (const link of report.links.filter(
      (row) => (row.exception ? 'exempted' : row.state) === state,
    )) {
      lines.push(
        `- <${link.url}> — ${link.code ?? 'No HTTP response'}`,
        '  - Sources — ' + link.sources.join(', '),
      );
      if (link.exception)
        lines.push(
          `  - ${link.state} — ${link.exception.reason} (through ${link.exception.effectiveUntil} UTC)`,
        );
      for (const hop of link.redirects)
        lines.push(`  - ${hop.code} → <${hop.url}>`);
    }
  }
  return lines.join('\n') + '\n';
}

export function auditLinks(
  { base, initial = false } = {},
  run = lychee,
  directory = '.',
) {
  if (base !== undefined && (!base.trim() || initial))
    throw new Error('Provide either a baseline directory or --initial');
  const differential = initial || base !== undefined;
  const exceptions = validateAllowlist(
    JSON.parse(
      readFileSync(join(directory, 'link-check-allowlist.json'), 'utf8'),
    ),
  );
  const root = siteRoot(
    process.env.SITE_URL || 'https://roroche.github.io',
    process.env.BASE_PATH || '/',
  );
  const collect = (directory) =>
    inventory(
      join(directory, 'dist'),
      root,
      run(['--dump', '/input/README.md'], undefined, directory),
    );
  const current = collect(directory);
  const data = base ? newDestinations(current, collect(base)) : current;
  const out = join(directory, 'reports/links', differential ? 'new' : '');
  mkdirSync(out, { recursive: true });
  const save = (file, value) =>
    writeFileSync(join(out, file), JSON.stringify(value, null, 2) + '\n');
  save('inventory.json', current);
  console.log(
    `Checking ${data.links.length} unique external URLs from ${data.pages} HTML pages, README.md and rss.xml`,
  );
  const raw = !data.links.length
    ? {}
    : JSON.parse(
        run(
          [
            '--format',
            'json',
            '--verbose',
            '--no-progress',
            '--exclude-all-private',
            '--max-concurrency',
            '4',
            '--max-retries',
            '2',
            '--retry-wait-time',
            '2',
            '--timeout',
            '15',
            '-',
          ],
          data.links.map((link) => link.url).join('\n') + '\n',
        ),
      );
  save('lychee.json', raw);
  const report = reportFor(data, raw, exceptions);
  report.scope = differential ? 'new' : 'all';
  save('audit.json', report);
  writeFileSync(join(out, 'audit.md'), markdown(report));
  console.log(report.counts, 'See ' + join(out, 'audit.md'));
  return differential && report.counts.broken > 0;
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: { base: { type: 'string' }, initial: { type: 'boolean' } },
  });
  if (auditLinks(values)) process.exitCode = 1;
}
