export const browserFiles = [
  'src/pages/talks.astro',
  'src/styles/global.css',
  'public/index.html',
  'tests/e2e/site.spec.ts',
  'astro.config.mjs',
  'playwright.config.ts',
  'tsconfig.json',
  'package.json',
];

export const testPlans = [
  [
    'scripts/link-issue.mjs',
    { browser: false, unitTests: ['scripts/link-issue.test.mjs'] },
  ],
  [
    '.github/workflows/links.yml',
    { browser: false, unitTests: ['scripts/link-issue.test.mjs'] },
  ],
  [
    'link-check-allowlist.json',
    { browser: false, unitTests: ['scripts/audit-links.test.mjs'] },
  ],
  [
    'scripts/audit-links.mjs',
    { browser: false, unitTests: ['scripts/audit-links.test.mjs'] },
  ],
  [
    'scripts/lighthouse-all.mjs',
    { browser: false, unitTests: ['scripts/lighthouse.test.mjs'] },
  ],
  [
    'scripts/run-lighthouse.mjs',
    { browser: false, unitTests: ['scripts/lighthouse.test.mjs'] },
  ],
  [
    'lighthouserc.cjs',
    {
      browser: true,
      unitTests: [
        'scripts/lighthouse.test.mjs',
        'scripts/quality-gates.test.mjs',
        'scripts/quality-report.test.mjs',
      ],
    },
  ],
  ['scripts/seo.mjs', { browser: true, unitTests: ['scripts/seo.test.mjs'] }],
  [
    'scripts/audit-seo.mjs',
    { browser: true, unitTests: ['scripts/seo.test.mjs'] },
  ],
  ['README.md', { browser: false, unitTests: [] }],
  ['elsewhere/src/pages/index.astro', { browser: false, unitTests: [] }],
  ['other/scripts/analytics.test.mjs', { browser: false, unitTests: [] }],
  ['scripts/analytics.test.mjs.bak', { browser: false, unitTests: [] }],
  ['other/scripts/fixtures/analytics.mjs', { browser: false, unitTests: [] }],
  ['scripts/fixtures/analytics.mjs.bak', { browser: false, unitTests: [] }],
  [
    'scripts/check-staged.mjs',
    {
      browser: false,
      unitTests: [
        'scripts/check-staged.test.mjs',
        'scripts/staged-test-plan.test.mjs',
      ],
    },
  ],
  [
    'scripts/test-staged.mjs',
    {
      browser: false,
      unitTests: [
        'scripts/check-staged.test.mjs',
        'scripts/staged-test-plan.test.mjs',
      ],
    },
  ],
  [
    'scripts/staged-test-plan.mjs',
    {
      browser: false,
      unitTests: [
        'scripts/check-staged.test.mjs',
        'scripts/staged-test-plan.test.mjs',
      ],
    },
  ],
  ['package.json', { browser: true, unitTests: ['scripts/*.test.mjs'] }],
  [
    'scripts/sync-articles.mjs',
    { browser: false, unitTests: ['scripts/sync-articles.test.mjs'] },
  ],
  [
    'src/scripts/analytics.mjs',
    { browser: true, unitTests: ['scripts/analytics.test.mjs'] },
  ],
  [
    'scripts/analytics.test.mjs',
    { browser: false, unitTests: ['scripts/analytics.test.mjs'] },
  ],
  ['package-lock.json', { browser: true, unitTests: ['scripts/*.test.mjs'] }],
  [
    'scripts/fixtures/analytics.mjs',
    { browser: false, unitTests: ['scripts/analytics.test.mjs'] },
  ],
  [
    'scripts/fixtures/check-staged.mjs',
    { browser: false, unitTests: ['scripts/check-staged.test.mjs'] },
  ],
  [
    'scripts/fixtures/sync-articles.mjs',
    { browser: false, unitTests: ['scripts/sync-articles.test.mjs'] },
  ],
  [
    'scripts/fixtures/fake-git.mjs',
    { browser: false, unitTests: ['scripts/sync-articles.test.mjs'] },
  ],
  [
    'scripts/fixtures/staged-test-plan.mjs',
    { browser: false, unitTests: ['scripts/staged-test-plan.test.mjs'] },
  ],
];
