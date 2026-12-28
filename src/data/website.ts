import { work } from './manifesto';
import type { Topic } from './topics';

export const website = {
  title: 'Engineering This Website',
  path: 'about-this-website/',
  description:
    'A case study by Romain Rochegude on building an Astro site, reviewing AI-assisted changes and measuring quality before each release.',
  topics: [
    'architecture',
    'quality',
    'testing',
    'mutation-testing',
    'automation',
    'developer-experience',
    'ai',
  ] satisfies Topic[],
};

export const practices = [
  {
    title: 'Test the Git index',
    principle: '07-automation',
    body: 'I sometimes stage one change while another is still in progress. Checking out the index in a temporary directory lets me test exactly what the next commit will contain.',
    source: 'scripts/test-staged.mjs',
    start: 'const snapshot = mkdtempSync',
    end: "symlinkSync(resolve('node_modules')",
    lang: 'js',
    related: 'talks/#nobody-should-release-from-their-laptop',
  },
  {
    title: 'Challenge the tests',
    principle: '05-testing',
    body: 'A test can execute a line and miss a defect. Stryker changes the code in three selected modules so I can see which changes survive the test suite.',
    source: 'stryker.config.json',
    start: '"mutate":',
    end: '],',
    lang: 'json',
    related: 'talks/#mutation-testing',
  },
  {
    title: 'Review visual changes',
    principle: '04-quality',
    body: 'A heading can still contain the right words after a layout breaks. Playwright compares the introduction on this page with reference images at mobile and desktop widths.',
    source: 'tests/e2e/website.spec.ts',
    start: "await expect(page.locator('.engineering .page-intro'))",
    end: ');',
    lang: 'ts',
    related: work.quality,
  },
  {
    title: 'Treat content as code',
    principle: '02-executable-decisions',
    body: 'Readers should be able to bookmark an article. The importer enforces a stable slug format and checks the publication date before the article enters the build.',
    source: 'scripts/sync-articles.mjs',
    start: 'const date = data.published_at',
    end: 'throw new Error(`Invalid permanent slug:',
    lang: 'js',
  },
  {
    title: 'Check accessibility before release',
    principle: '11-developer-experience',
    body: 'I run axe on each page in both themes. When a contrast check fails, the test name tells me which page and theme to inspect. Keyboard navigation still needs a separate check.',
    source: 'tests/e2e/site.spec.ts',
    start: 'const results = await new AxeBuilder',
    end: 'expect(results.violations)',
    lang: 'ts',
    related: 'talks/#quality-gates',
  },
  {
    title: 'Generate documents from the source',
    principle: '08-documentation',
    body: 'The speaker kit uses the biographies and talk descriptions from the site. When I revise an abstract, the next build regenerates the printable version from the same material.',
    source: 'scripts/manifesto-pdf.mjs',
    start: 'return page.pdf(',
    lang: 'js',
  },
  {
    title: 'Keep reading progress local',
    principle: '03-simplicity',
    body: 'Resuming a learning path only requires a record of completed steps. I store that record in the browser and remove it when the reader clears the last step.',
    source: 'src/scripts/learning-progress.ts',
    start: 'if (saved.size)',
    end: 'else localStorage.removeItem(storageKey)',
    lang: 'ts',
  },
] as const;
