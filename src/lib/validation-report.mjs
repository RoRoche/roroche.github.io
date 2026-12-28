import { readFileSync } from 'node:fs';

import { linkSummary, summarize } from './site-metrics.mjs';

export function loadLinks() {
  const { LINK_RUN, LINK_DATE } = process.env;
  if (!LINK_RUN || !LINK_DATE) return null;
  try {
    return linkSummary(
      JSON.parse(readFileSync('.external/links/audit.json', 'utf8')).counts,
      LINK_RUN,
      LINK_DATE,
    );
  } catch {
    console.warn('Invalid external link report');
    return null;
  }
}
const sha = /^[0-9a-f]{40}$/;
const count = (n) => Number.isSafeInteger(n) && n > 0;
export function validateReport(report, commit, run, groups) {
  if (
    !report ||
    report.version !== 1 ||
    !sha.test(commit) ||
    report.commit !== commit ||
    !sha.test(report.articles) ||
    !/^\d+$/.test(run) ||
    report.run !== run ||
    !count(report.unit) ||
    !count(report.browser) ||
    !Number.isSafeInteger(report.flaky) ||
    report.flaky < 0 ||
    !Number.isFinite(Date.parse(report.date)) ||
    new Date(report.date).toISOString() !== report.date
  )
    throw new Error('Invalid validation metadata');
  /** @type {Record<string,number>} */
  const scores = {};
  for (const { values } of groups)
    for (const [label] of values) {
      const score = report.scores?.[label];
      if (!Number.isFinite(score) || score < 0 || score > 100)
        throw new Error('Invalid measurement for ' + label);
      scores[label] = score;
    }
  const { version, articles, date, unit, browser, flaky } = report;
  return { version, commit, run, articles, date, unit, browser, flaky, scores };
}

export function loadReport(groups, collect) {
  const { QUALITY_COMMIT: commit, QUALITY_RUN: run } = process.env;
  if (!commit || !run) return null;
  try {
    const raw = JSON.parse(
      readFileSync('.external/validation/quality.json', 'utf8'),
    );
    const report = validateReport(raw, commit, run, groups);
    if (raw.timings) return { report, ...summarize(raw, collect) };
    return { report, rows: [], summary: null };
  } catch {
    console.warn(
      'No matching validation report. Showing configured thresholds only.',
    );
    return null;
  }
}
