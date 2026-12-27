import { readFileSync, writeFileSync } from 'node:fs';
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
      const values = runs
        .map((run) => percent(100 * run.summary[key]))
        .sort((a, b) => a - b);
      const middle = Math.floor(values.length / 2);
      return values.length % 2
        ? values[middle]
        : (values[middle - 1] + values[middle]) / 2;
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
    const scores = {
      ...coverage,
      ...lighthouseScores(read('.lighthouseci/manifest.json')),
    };
    console.log(
      JSON.stringify({
        commit,
        run,
        articles,
        unit,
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
