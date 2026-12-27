export function stagedTestPlan(files) {
  const seo = ['scripts/seo.mjs', 'scripts/audit-seo.mjs'];
  const browser = files.some(
    (file) =>
      seo.includes(file) ||
      /^(src|public|tests\/e2e|tests\/fixtures)\//.test(file) ||
      [
        'astro.config.mjs',
        'lighthouserc.cjs',
        'playwright.config.ts',
        'tsconfig.json',
        'package.json',
        'package-lock.json',
      ].includes(file),
  );
  const unitTests = new Set();
  for (const file of files) {
    if (/^scripts\/.*\.test\.mjs$/.test(file)) unitTests.add(file);
    if (
      [
        'scripts/lighthouse-all.mjs',
        'scripts/run-lighthouse.mjs',
        'lighthouserc.cjs',
      ].includes(file)
    )
      unitTests.add('scripts/lighthouse.test.mjs');
    if (file === 'lighthouserc.cjs') {
      unitTests.add('scripts/quality-gates.test.mjs');
      unitTests.add('scripts/quality-report.test.mjs');
    }
    if (['scripts/audit-links.mjs', 'link-check-allowlist.json'].includes(file))
      unitTests.add('scripts/audit-links.test.mjs');
    if (
      ['scripts/link-issue.mjs', '.github/workflows/links.yml'].includes(file)
    )
      unitTests.add('scripts/link-issue.test.mjs');
    if (seo.includes(file)) unitTests.add('scripts/seo.test.mjs');
    const fixture =
      /^scripts\/fixtures\/(analytics|check-staged|staged-test-plan|sync-articles)\.mjs$/.exec(
        file,
      );
    if (fixture) unitTests.add(`scripts/${fixture[1]}.test.mjs`);
    if (file === 'scripts/fixtures/fake-git.mjs') {
      unitTests.add('scripts/sync-articles.test.mjs');
    }
    if (file === 'src/scripts/analytics.mjs') {
      unitTests.add('scripts/analytics.test.mjs');
    }
    if (file === 'scripts/sync-articles.mjs') {
      unitTests.add('scripts/sync-articles.test.mjs');
    }
    if (
      [
        'scripts/check-staged.mjs',
        'scripts/test-staged.mjs',
        'scripts/staged-test-plan.mjs',
      ].includes(file)
    ) {
      unitTests.add('scripts/check-staged.test.mjs');
      unitTests.add('scripts/staged-test-plan.test.mjs');
    }
    if (['package.json', 'package-lock.json'].includes(file)) {
      unitTests.add('scripts/*.test.mjs');
    }
  }
  return { browser, unitTests: [...unitTests] };
}
