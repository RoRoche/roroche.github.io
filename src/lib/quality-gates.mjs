function percentage(value, label) {
  if (!Number.isFinite(value) || value < 0 || value > 100)
    throw new Error('Invalid quality threshold for ' + label);
  return Number(value.toFixed(6)) + '%';
}

export function qualityGates(command, mutation, lighthouse) {
  const coverage = ['Lines', 'Branches', 'Functions'].map((label) => {
    const option = '--test-coverage-' + label.toLowerCase();
    const matches = [
      ...command.matchAll(
        new RegExp('(?:^|\\s)' + option + '(?:=|\\s+)([0-9.]+)(?=\\s|$)', 'g'),
      ),
    ];
    if (matches.length !== 1) throw new Error('Expected one ' + option);
    return [label, percentage(Number(matches[0][1]), label)];
  });
  const budgets = Object.entries({
    performance: 'Performance',
    accessibility: 'Accessibility',
    'best-practices': 'Best practices',
    seo: 'SEO',
  }).map(([key, label]) => {
    const rule = lighthouse.assert.assertions['categories:' + key];
    if (rule?.[0] !== 'error' || !Number.isFinite(rule[1]?.minScore))
      throw new Error('Missing blocking budget for ' + label);
    return [label, percentage(100 * rule[1].minScore, label)];
  });
  return [
    {
      title: 'Unit test coverage',
      file: 'package.json',
      scope: 'Code exercised by the Node.js test suite.',
      values: coverage,
    },
    {
      title: 'Mutation testing',
      file: 'stryker.config.json',
      scope: 'Stryker targets ' + mutation.mutate.length + ' selected modules.',
      values: [
        [
          'Mutation score',
          percentage(mutation.thresholds.break, 'mutation score'),
        ],
      ],
    },
    {
      title: 'Lighthouse CI',
      file: 'lighthouserc.cjs',
      scope:
        lighthouse.collect.numberOfRuns +
        ' runs per page across ' +
        lighthouse.collect.url.length +
        ' pages.',
      values: budgets,
    },
  ];
}
