import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const ALLOWLIST_PATH = new URL('../npm-audit-allowlist.json', import.meta.url);
const OSV_ALLOWLIST_PATH = new URL('../osv-scanner.toml', import.meta.url);
const MIN_SEVERITIES = new Set(['high', 'critical']);

const parseGhsaId = (url) => {
  if (typeof url !== 'string') {
    return null;
  }
  const match = url.match(/GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}/i);
  return match ? match[0].toUpperCase() : null;
};

const loadAllowlist = () => {
  const raw = readFileSync(ALLOWLIST_PATH, 'utf8');
  const parsed = JSON.parse(raw);
  const entries = Array.isArray(parsed?.ignoredVulnerabilities)
    ? parsed.ignoredVulnerabilities
    : [];
  const byId = new Map();
  for (const entry of entries) {
    if (!entry?.id || !entry?.effectiveUntil) {
      continue;
    }
    byId.set(String(entry.id).toUpperCase(), {
      id: String(entry.id).toUpperCase(),
      effectiveUntil: String(entry.effectiveUntil),
      reason: typeof entry.reason === 'string' ? entry.reason : '',
    });
  }
  return byId;
};

const loadOsvAllowlist = () => {
  const raw = readFileSync(OSV_ALLOWLIST_PATH, 'utf8');
  const entries = raw.match(/id\s*=\s*"GHSA-[^"]+"/gi) ?? [];
  return new Set(
    entries
      .map((entry) => entry.match(/"([^"]+)"/)?.[1] ?? '')
      .filter(Boolean)
      .map((id) => id.toUpperCase()),
  );
};

const runAudit = () => {
  try {
    const stdout = execFileSync(
      'npm',
      ['audit', '--audit-level=high', '--json'],
      {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );
    return JSON.parse(stdout);
  } catch (error) {
    if (typeof error?.stdout === 'string' && error.stdout.trim().length > 0) {
      return JSON.parse(error.stdout);
    }
    throw error;
  }
};

const collectVulnerabilities = (report) => {
  const findings = new Map();
  const vulnerabilities = report?.vulnerabilities ?? {};
  for (const [packageName, vulnerability] of Object.entries(vulnerabilities)) {
    const viaList = Array.isArray(vulnerability?.via) ? vulnerability.via : [];
    for (const via of viaList) {
      if (!via || typeof via !== 'object') {
        continue;
      }
      const severity = String(via.severity ?? '').toLowerCase();
      if (!MIN_SEVERITIES.has(severity)) {
        continue;
      }
      const ghsaId = parseGhsaId(via.url);
      if (!ghsaId) {
        continue;
      }
      if (!findings.has(ghsaId)) {
        findings.set(ghsaId, {
          id: ghsaId,
          packageName,
          severity,
          title: via.title ?? ghsaId,
          url: via.url ?? '',
        });
      }
    }
  }
  return [...findings.values()];
};

const isExpired = (effectiveUntil) => {
  const cutoff = new Date(`${effectiveUntil}T23:59:59.999Z`);
  if (Number.isNaN(cutoff.getTime())) {
    return true;
  }
  return Date.now() > cutoff.getTime();
};

const allowlist = loadAllowlist();
const osvAllowlist = loadOsvAllowlist();
const report = runAudit();
const findings = collectVulnerabilities(report);

const blocked = [];
const ignored = [];

const npmOnlyIds = [...allowlist.keys()].filter((id) => !osvAllowlist.has(id));
const osvOnlyIds = [...osvAllowlist].filter((id) => !allowlist.has(id));

if (npmOnlyIds.length > 0 || osvOnlyIds.length > 0) {
  console.error(
    'Security allowlists are out of sync between npm-audit-allowlist.json and osv-scanner.toml.',
  );
  if (npmOnlyIds.length > 0) {
    console.error(`- Missing from osv-scanner.toml: ${npmOnlyIds.join(', ')}`);
  }
  if (osvOnlyIds.length > 0) {
    console.error(
      `- Missing from npm-audit-allowlist.json: ${osvOnlyIds.join(', ')}`,
    );
  }
  process.exit(1);
}

for (const finding of findings) {
  const allow = allowlist.get(finding.id);
  if (!allow) {
    blocked.push(`${finding.id} (${finding.packageName})`);
    continue;
  }
  if (isExpired(allow.effectiveUntil)) {
    blocked.push(
      `${finding.id} (${finding.packageName}) allowlist expired on ${allow.effectiveUntil}`,
    );
    continue;
  }
  ignored.push(
    `${finding.id} (${finding.packageName}) ignored until ${allow.effectiveUntil}`,
  );
}

if (ignored.length > 0) {
  console.warn('npm audit: known ignored vulnerabilities:');
  for (const message of ignored) {
    console.warn(`- ${message}`);
  }
}

if (blocked.length > 0) {
  console.error('npm audit: unignored high/critical vulnerabilities found:');
  for (const message of blocked) {
    console.error(`- ${message}`);
  }
  process.exit(1);
}

console.log('npm audit: no unignored high/critical vulnerabilities found.');
