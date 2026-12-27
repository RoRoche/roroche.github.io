import { readFileSync } from 'node:fs';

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

export function loadReport(groups) {
  const { QUALITY_COMMIT: commit, QUALITY_RUN: run } = process.env;
  if (!commit || !run) return null;
  try {
    return validateReport(
      JSON.parse(readFileSync('.external/validation/quality.json', 'utf8')),
      commit,
      run,
      groups,
    );
  } catch {
    console.warn(
      'No matching validation report. Showing configured thresholds only.',
    );
    return null;
  }
}
