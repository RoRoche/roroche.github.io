import { readFileSync, writeFileSync } from 'node:fs';
import { metrics, summarize } from '../src/lib/site-metrics.mjs';
import lighthouse from '../lighthouserc.cjs';

export default async function* reporter(events) {
  let totals;
  for await (const { type, data } of events) {
    if (type === 'test:coverage') totals = data.summary.totals;
    if (type === 'test:summary' && !data.file && data.success && totals) {
      yield JSON.stringify({
        unit: data.counts.passed,
        coverage: {
          Lines: totals.coveredLinePercent,
          Branches: totals.coveredBranchPercent,
          Functions: totals.coveredFunctionPercent,
        },
      });
    }
  }
}

function percent(n) {
  if (!Number.isFinite(n) || n < 0 || n > 100)
    throw new Error('Invalid measurement');
  return n;
}
function median(values) {
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

export function measurements(
  records,
  audit,
  collect = lighthouse.ci.collect,
  load = read,
) {
  const { pages, indexable, listed, errors, warnings } = audit;
  const seo = {
    pages,
    indexable,
    listed,
    errors: errors.length,
    warnings: warnings.length,
  };
  const timings = collect.url.map((url) => {
    const runs = records
      .filter((row) => row.url === url)
      .map((row) => load(row.jsonPath).audits);
    if (runs.length !== collect.numberOfRuns)
      throw new Error('Incomplete timings');
    const values = metrics.map(([, , key]) =>
      median(
        runs.map((run) => {
          const n = run[key].numericValue;
          if (!Number.isFinite(n) || n < 0) throw new Error('Invalid ' + key);
          return n;
        }),
      ),
    );
    return { path: new URL(url).pathname, values };
  });
  summarize({ seo, timings }, collect);
  return { seo, timings };
}
export function lighthouseScores(records, collect = lighthouse.ci.collect) {
  const pages = collect.url.map((url) => {
    const runs = records.filter((row) => row.url === url);
    if (runs.length !== collect.numberOfRuns)
      throw new Error('Incomplete Lighthouse runs for ' + url);
    return runs;
  });
  const scores = {};
  for (const [label, key] of Object.entries({
    Performance: 'performance',
    Accessibility: 'accessibility',
    'Best practices': 'best-practices',
    SEO: 'seo',
  })) {
    const medians = pages.map((runs) => {
      const values = runs.map((run) => percent(100 * run.summary[key]));
      return median(values);
    });
    scores[label] = Math.min(...medians);
  }
  return scores;
}

export function mutationScore(files) {
  let detected = 0,
    valid = 0;
  for (const { mutants } of Object.values(files)) {
    for (const { status } of mutants) {
      if (['RuntimeError', 'CompileError', 'Ignored'].includes(status))
        continue;
      if (['Killed', 'Timeout'].includes(status)) detected++;
      else if (!['Survived', 'NoCoverage'].includes(status))
        throw new Error('Incomplete mutation run');
      valid++;
    }
  }
  return percent((100 * detected) / valid);
}

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
if (import.meta.main) {
  const {
    GITHUB_SHA: commit,
    GITHUB_RUN_ID: run,
    ARTICLE_SHA: articles,
    CHECKS,
  } = process.env;
  if (process.argv[2] === 'check') {
    const { unit, coverage } = read('.external/unit.json');
    const { stats } = read('.external/browser.json');
    if (stats.unexpected || !stats.expected)
      throw new Error('Missing successful Playwright run');
    const records = read('.lighthouseci/manifest.json');
    const scores = {
      ...coverage,
      ...lighthouseScores(records),
    };
    console.log(
      JSON.stringify({
        commit,
        run,
        articles,
        unit,
        ...measurements(records, read('reports/seo/audit.json')),
        browser: stats.expected,
        flaky: stats.flaky,
        scores,
      }),
    );
  } else if (process.argv[2] === 'finish') {
    const checks = JSON.parse(CHECKS);
    if (checks.commit !== commit || checks.run !== run)
      throw new Error('Mismatched validation run');
    checks.scores['Mutation score'] = mutationScore(
      read('reports/mutation/mutation.json').files,
    );
    writeFileSync(
      'quality.json',
      JSON.stringify({ ...checks, version: 1, date: new Date().toISOString() }),
    );
  } else throw new Error('Expected check or finish');
}
