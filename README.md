# Romain Rochegude — professional website

[![Validate](https://github.com/RoRoche/roroche.github.io/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/RoRoche/roroche.github.io/actions/workflows/ci.yml)
[![Publish to GitHub Pages](https://github.com/RoRoche/roroche.github.io/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/RoRoche/roroche.github.io/actions/workflows/deploy.yml)
![We recommend IntelliJ IDEA](https://www.elegantobjects.org/intellij-idea.svg)

A static, English-language Astro site for software architecture, quality, automation and technical leadership. Dark visual identity, self-hosted Roboto, responsive layouts and minimal browser JavaScript for analytics. Talk slides use a lazy-loaded Notist iframe; its interactive player runs third-party JavaScript inside the frame. Articles use Shiki syntax highlighting and permanent, topic-filtered pages.

## The Engineering Excellence Manifesto

Edit the twelve Markdown files in `src/content/manifesto/`. Keep their filenames stable because each filename defines a public anchor. Update the version, publication month, values and resource catalog in `src/data/manifesto.ts`. Use a minor version for clarifications and a major version for changes to the convictions or structure.

Run `npx playwright install chromium` once before the first production build. The Astro build uses Playwright to print the generated manifesto with all disclosures expanded. It loads local styles and fonts and produces `dist/manifesto/manifesto.pdf`. The download link appears in the built site. Use `npm run preview` to check it.

## Local development

```sh
mise install
npm ci
npm run sync:articles            # clones RoRoche/articles at its current main
npm run dev
```

Use a local articles checkout without a network request:

```sh
npm run sync:articles -- ../articles
```

Use local demo articles (generated lorem-ipsum-like examples) to iterate quickly on layout without waiting for CI or external repositories:

```sh
npm run dev:demo
```

Or just refresh generated demo content once:

```sh
npm run sync:articles:demo
```

Content is generated explicitly before a build, rather than fetched by the browser. `npm run build` also works without imported articles and displays an honest empty state. Generated articles and assets are ignored by Git.

```sh
npm run validate                # all quality checks, then the production build
npm run preview
```

## Quality checks and commit hooks

`npm ci` installs the Husky pre-commit hook through the `prepare` script. It checks staged whitespace, formatting and applicable ESLint and Stylelint rules using the staged file contents and the local tool configuration. Unstaged edits to the checked files are not validated or modified. The complete validation runs separately in CI and can also be run locally:

The hook also runs relevant unit tests for staged scripts, and builds and runs the complete Playwright suite when site sources, assets, browser tests or their configuration change. Tests run from an isolated snapshot of the index using locally installed dependencies, so partially staged edits do not affect them. Browser tests use a small published-article fixture because imported articles are not tracked; CI tests the actual imported articles. Browser tests require the local Playwright Chromium installation.

1. **ESLint and Stylelint**: JavaScript, TypeScript, Astro accessibility rules and the global stylesheet. Warnings fail validation.
2. **Editorial contract**: article import tests verify publication metadata, permanent source links, categories, draft privacy and rewritten assets. `textlint`/`write-good` checks published articles for repeated words, sentence-initial “So” and clichés; subjective style checks are disabled to avoid false positives in technical prose.
3. **Prettier and Astro Check**: check formatting, Astro components and TypeScript types.
4. **Unit tests, V8 coverage and Knip**: Node's built-in test runner covers article import and analytics with minimum 85% line/function and 70% branch coverage; Knip detects unused files, exports and dependencies.
   Stryker mutation testing runs in the validation workflow against the tested analytics, article import and staged-test selection modules. CI requires a mutation score of at least 90% and publishes an HTML/JSON report as the `mutation-report` artifact, including when the threshold fails.
5. **Dependency security**: CI runs `npm audit` and blocks high/critical advisories. OSV-Scanner checks new vulnerabilities on pull requests and performs a scheduled full scan; CodeQL analyzes JavaScript/TypeScript; Gitleaks scans repository history for secrets.
6. **Build and generated HTML**: generates the static site, then `html-validate` checks the HTML Astro actually emits.
7. **Browser, SEO and performance**: Playwright tests UI, internal links, canonical/Open Graph metadata and the sitemap; axe checks WCAG A/AA; screenshot baselines catch visual regressions; Lighthouse CI checks the median of three runs per page. Minimum scores are 95 for performance and best practices, and 100 for accessibility and SEO. During calibration, medians above 1.8 s for FCP, 2.5 s for LCP, 200 ms for TBT or 0.1 for CLS trigger warnings. Review CI variability before making these four limits blocking.
8. **External links**: the Validate workflow checks new destinations on pull requests and pushes to main. Only new HTTP 404 and 410 responses without a valid exception block validation. The separate weekly audit tracks outstanding broken links in a single GitHub issue.

### Lighthouse coverage

After building the site, run `npm run audit:lighthouse` for the nine representative pages. Each page gets three runs. The sample covers Home, Articles, About, _Why Quality Makes You Faster_, Open Source, Speaking, the Manifesto, the Python data products case study and Engineering This Website. Sync the published articles before building so the selected article is available.

Run `npm run audit:lighthouse -- --all` for every indexable page in `dist`. The **Full Lighthouse audit** workflow runs this check on Mondays at 04:17 UTC and supports manual runs. Its reports are separate from the representative scores published on the website.

### External link inventory

Run `npm run audit:links` after building the site with Docker running. This manual audit uses a pinned Lychee image and sends public HTTP(S) URLs to their destinations. It checks generated HTML (including non-indexable pages), RSS and README links. It ignores email addresses, same-origin links and LinkedIn share actions. LinkedIn profile links remain in scope. Requests keep query strings and omit fragments.

Open `reports/links/audit.md` for findings or `reports/links/audit.json` for all destinations and their sources. The directory also contains the input inventory and detailed Lychee output. HTTP 404 and 410 are broken. Other unsuccessful responses and timeouts need verification. Successful chains containing a 301 or 308 are candidates for editorial updates. Findings in the full manual audit are advisory. A failed scan or an incomplete result fails the command. The pre-commit hook runs offline classification tests only for this check.

Keep temporary exceptions in `link-check-allowlist.json`. Each entry needs an exact HTTP(S) `url` without a fragment, a nonempty `reason` and an `effectiveUntil` date in `YYYY-MM-DD` format. The date is inclusive in UTC. The audit still checks these URLs and lists unresolved exceptions separately. Invalid, duplicate or expired entries fail both the offline tests and the audit.

#### Weekly monitoring

The **External links** workflow builds the website with the current articles and checks every external destination on Mondays at 06:17 UTC or on manual dispatch. The run summary lists findings and the `external-links-full` artifact retains the full reports for 14 days.

Only a successful full audit of the default branch can update **Repair broken external links**. The workflow manages the issue body and preserves discussion in comments. New 404 and 410 responses without exceptions open or reopen the same issue. A previously broken URL stays on the list if a temporary failure prevents verification. The issue closes when every tracked URL has recovered, disappeared or received a valid exception. Redirects and other temporary failures appear in the report without opening an issue. Failed audits leave the issue untouched. Local audits never write to GitHub.

#### Checking a change

Run `npm run audit:links -- --base /path/to/built-checkout` after building both revisions with the same articles and site settings. The command compares distinct URLs across the entire site, RSS and README. Moving an existing link to another page or changing its fragment adds no destination. Query strings remain significant. Only new URLs receive network requests. Use `--initial` only for the first push without a previous revision.

The external-links job in Validate uses the PR target revision or the previous main tip. Both builds share one article checkout and use versioned project data (`PROJECTS_OFFLINE=true`). This isolates site changes from independent article publications and GitHub or Maven fluctuations. The published site still uses live project data. HTTP 403, 429, server errors, timeouts and redirects remain advisory. Invalid exceptions, missing builds and incomplete scans fail the job. See the job summary or download the external-links artifact within 14 days. Local differential reports are in `reports/links/new/`. This job runs separately from the pre-commit hook.

### SEO checks

Run `npm run audit:seo` after the build to check the generated pages, internal links, metadata, robots policy and sitemap. The audit writes `reports/seo/audit.json`. Titles over 60 characters and descriptions over 160 characters produce warnings. Other findings block validation. Only supply `updated_at` in article front matter for an actual editorial revision. The site uses this date for JSON-LD, Open Graph and sitemap modification dates.

Run `npm run sync:articles` before `npm run lint:prose` or `npm run quality` to validate the latest published articles. `npm run quality` runs local source checks and tests; `npm run audit:dependencies` runs the npm registry audit separately. `npm run validate` runs the complete local sequence including the production build, generated HTML, browser checks and Lighthouse. To run browser tests separately, install the browser with `npx playwright install chromium` and build the site, then run `npm run test:e2e`. Review screenshot changes and update baselines intentionally with `npx playwright test --update-snapshots`. Use `npm run format` and `npm run lint:fix` to apply supported fixes, review them and stage the resulting changes before committing again. Full validation checks the entire working tree, including unstaged changes; it does not automatically stage or rewrite files. Run `npm run lint:links:warn` to perform the same external-link scan locally in warn-only mode (Docker with daemon running required).

Run `npm run test:mutation` separately to execute Stryker locally and inspect `reports/mutation/mutation.html`. Mutation testing is not part of the pre-commit hook or `npm run validate`.

The hook does not fetch content or require network access. Run `npm run sync:articles` first when you want to validate the latest published content. Generated content, dependencies and build output are excluded from source linting and formatting; Astro Check and the build still validate imported articles.

Both GitHub Actions workflows retrieve articles and run the main quality checks in the pinned Playwright container; mutation testing runs in the validation workflow. This keeps Chromium and system-font rendering consistent with the Linux screenshot baselines. Separate security workflows run CodeQL, OSV-Scanner and Gitleaks; a scheduled Lychee workflow checks external references. Husky installation is disabled in CI with `HUSKY=0`; the checks run directly in the workflows.

## Article source contract

The importer supports the existing `RoRoche/articles` layout:

```text
articles/
  permanent-article-slug/
    post.md
    header.png
    other-local-assets.png
```

```yaml
---
title: 'An article title'
description: 'A concise summary.'
status: published
published_at: 2026-10-29
tags: [java, software-architecture]
category: architecture
# Optional; otherwise the parent directory name becomes the URL.
slug: permanent-article-slug
# Optional; defaults to header.png.
image: header.png
---
```

Only `status: published` (or explicit `draft: false`) is published; an explicit draft marker always takes precedence. A publication date is mandatory. Drafts and undated work remain unpublished. Set `INCLUDE_DRAFTS=true` for local previews only; preview articles are marked and have `noindex`. Undated drafts display “Unpublished draft” in preview. Never enable this variable in production.

Categories are `architecture`, `testing`, `devops`, `leadership`, `software-engineering`, `ai`. When omitted, the importer infers a category from tags and defaults to architecture. Keep a slug unchanged to preserve `/articles/<slug>/` permanently. The importer rejects duplicate or unsafe slugs. Each imported article gets its title, summary, date, image, tags and GitHub source link from the source metadata. Article-local Markdown images and attachment links are rewritten to local assets, including when using a base path. Use Markdown asset references and keep assets inside the article directory; external images must use HTTPS URLs. Raw HTML asset references are not rewritten.

The importer generates AVIF and WebP card images at 400, 640, 800 and 1200 pixels wide for local still covers that support a 1200 × 630 crop without upscaling. Social previews keep the full WebP cover. Small covers use a single WebP. Remote, animated and SVG covers keep their original URLs.

Local article imagery is copied as supplied; optimize oversized images in the articles repository before publishing. The content source is trusted Markdown maintained by the site owner, not user-submitted content.

## GitHub Pages deployment

The site is configured for **https://roroche.github.io/**, using the user-site repository **RoRoche/roroche.github.io**. `SITE_URL` defaults to `https://roroche.github.io` and `BASE_PATH` defaults to `/`; no repository variable overrides are needed.

1. Push the code to `main` in the destination repository.
2. In **Settings → Pages → Build and deployment**, select **GitHub Actions**.
3. Check **Validate** and **Publish to GitHub Pages** in Actions.
4. Check the workflow's deployment URL before sharing the site.

No custom domain or `CNAME` is needed. The workflow imports the public `RoRoche/articles` repository at build time, validates the site, builds static output, uploads the Pages artifact, then deploys it using short-lived OIDC permissions. No personal access token is needed for article reads.

### Publishing updates from the articles repository

A successful Validate run for a push to main triggers deployment. The daily build at 05:27 UTC also retrieves current articles and project data. Both paths run the dependency audit and full site validation before publishing.

## Editing the site

- `src/data/site.ts`: profile links, expertise and site metadata.
- `src/data/projects.ts`: project descriptions, technical choices and artifact coordinates.
- `src/pages/about.astro`: career narrative, based on the existing résumé.
- `src/pages/talks.astro`: first talk and teaching activity; add verified Slidev, demo and recording URLs when ready.
- `src/data/books.ts`: maintain public book details, writing status and optional purchase links by hand. Add a cover to `src/assets/books/` and an entry with a stable ID to publish another book at `/books/#<id>`. The site never reads manuscript sources. The former `/book/` URL forwards to `/books/` on static hosting.
- `src/styles/global.css`: colors, typography, responsive styles and reduced-motion support.

Article filters are static links, so they work without JavaScript, are keyboard accessible and have shareable URLs. The site includes a skip link, visible keyboard focus, semantic headings, canonical links, social metadata, sitemap and a custom 404 page. The social card is served as a PNG for sharing compatibility; its editable SVG source is included.

The articles RSS 2.0 feed is available at `/rss.xml` and includes published articles only. Its URL is advertised in the page metadata and linked from the articles index.

## Maintenance

`mise.toml` pins Node 24. `package-lock.json` locks npm dependencies. Renovate covers npm, GitHub Actions and mise using its recommended presets; install/enable the Renovate GitHub App for this repository. CI validates pull requests and `main`. Deployment is limited to `main` and explicit workflow events; pull requests never deploy.

Deployment reference: [GitHub Pages site types](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

## Analytics and public article counters

GoatCounter collects visits on production pages at `roroche.github.io`, using the account at https://roroche.goatcounter.com/. A small asynchronous tracker is loaded without an SDK or private API key. Development pages, draft-preview builds and pages marked `noindex` omit the integration. A hostname guard also prevents local previews of production output from loading the tracker or requesting counters.

Published article pages and cards display a discreet visit count next to the date. Enable **Allow adding visitor counts on your website** in the GoatCounter site settings; the rest of the dashboard can remain private. Counters use the full article path including the trailing slash, matching the site's canonical URLs. GoatCounter's default session deduplication means these are visits, not every page reload.

For an article not yet recorded, GoatCounter returns HTTP 404 with an explicit zero; the site displays that value as “0 visits”. The count stays hidden when public counters are disabled or the request is blocked, fails, or returns invalid data. It never substitutes a fabricated zero for an error. GoatCounter may cache public counts for up to four hours. See the [official counter documentation](https://www.goatcounter.com/help/visitor-counter).

The integration lives in `src/scripts/analytics.mjs`. Update its account origin and production hostname if the site moves. Statistics start after deployment; existing traffic is not reconstructed. Export history regularly from GoatCounter if you want an independent archive.

## Open source catalogue

Only entries in `src/data/projects.ts` appear in the catalogue and homepage count.
Astro fetches Maven Central metadata and POMs at build time. GitHub release notes
are independent of the installable version. Examples come from the matching
README tag, then a v-prefixed tag, then the main branch with its source shown.
The build also collects public GitHub statistics, Actions results, Codecov
coverage and Stryker mutation scores for main. Missing scores link to badges.

Set `PROJECTS_OFFLINE=true` to skip project requests. After a timeout or
unavailable service the site uses the reference version and examples in
`src/data/project-docs.json` where needed. Refresh those entries by checking
the published POM and running `extractDocs` on the tagged README. Keep the
example labels in catalogue order. The Pages workflow runs validation again
daily at 05:27 UTC to refresh public data before deployment.

## Speaking

Run `node scripts/sync-talks.mjs` to refresh the bilingual catalogue from
`~/workspace/gitlab.com/talks`, or pass another root directory as the first
argument. Review and commit `src/data/decks.json` with the site. CI builds
from this snapshot without access to the local decks. Each Slidev directory
supplies a duration in `slides.md` and the title and abstract in
`abstract-en.md` and `abstract-fr.md`. The importer skips common, wishlist and whishlist.
It rejects unsupported durations to avoid publishing the wrong format.

Edit biographies in `src/data/speaker.ts` and past appearances in
`src/data/talks.ts`. Sessionize supplies live public sessions separately.
English is the default reading language. Both PDF downloads are generated
from the printable catalogue and biographies, on demand in Astro dev and
at build time for production. Preview `/talks/speaker-kit-en.pdf` and
`/talks/speaker-kit-fr.pdf` after editing either language.

## Case Studies

Each Markdown file in `src/content/case-studies/` supplies a stable URL
under `/case-studies/`. Keep its filename unchanged after publication.
Set `draft: false` and provide a publication date to publish. Drafts are
hidden by default. Preview them with `INCLUDE_DRAFTS=true npm run dev`.
Production excludes them from routes, diagrams and social previews.

Use level-two headings for the table of contents. Place one
`<!-- workflow -->` marker where the Mermaid diagram belongs. The build
renders the `diagram` field as light and dark SVGs and uses `diagramAlt`
as the visible text equivalent. The three lines in `card` supply the social
preview. Check that internal references resolve and that professional
examples contain no identifying client information before publication.

## Site search

Use Cmd+K, Ctrl+K or / to search, then the arrow keys and Enter to follow a result. Cmd+Enter or Ctrl+Enter opens a new tab. Type > to list actions and Esc to close.

Astro generates Pagefind files from published collections, project summaries, bilingual talk abstracts and short page descriptions in `src/pages/pagefind/[...path].ts`. Each talk has one result. Extend the synonym groups in `src/lib/search.mjs`. Search loads on demand and runs in the browser without storing or tracking queries.

## Explore further

Pagefind and the recommendation cards share the published catalog in `src/lib/content-catalog.ts`. Each bilingual talk has one entry. Drafts never enter the catalog.

- Edit labels and matching patterns in `src/data/topics.ts`. The classifier reuses search synonyms and weights matches in titles (4), summaries and tags (2), and body text (1).
- Use `include` and `exclude` in `src/data/relationships.ts` to adjust the inferred topics. The first topic is primary. Automatic classification fills up to four slots. An explicit list can exceed four topics. Add each editorial pair once, using paths relative to the site root. The build checks both directions and rejects duplicate or unknown references. External articles can be absent in fixture builds.
- Recommendations use published catalog items only. Exclude the current item, links in rendered article and case study content, and resources already selected by the page. Explicit relationships still appear in structured metadata.
- An editorial link adds 100 points and takes precedence over automatic matches. A shared primary topic adds 30, each additional shared topic adds 10, and a different format adds 10. A later primary topic on the same learning path adds 15, with another 20 for the immediate next step. Count the strongest forward step only. Format alone never qualifies a candidate.
- Lead with the first available editorial link in declaration order. Favor distinct formats among the remaining editorial links before filling automatic slots. For each preferred format in `src/lib/recommendations.ts`, pick the highest score, breaking ties by URL. Fill remaining slots by format diversity and then score. Show up to three cards per manifesto principle and four elsewhere.
- Recommendations are static links. Topic badges link to the static topic pages. Structured data exposes topics and explicit references independently of the ranking.

## Engineering Topics

The directory at `/topics/` groups twelve subjects under four pillars. Set the pillar order, short descriptions, SVG paths and optional editorial picks in `src/data/topic-guides.ts`. Use catalog paths in `start` and topic IDs in `related`.

Each page lists published resources by format. The introduction offers up to three picks, filling available slots from different formats. Related topics are ranked by shared resources after any editorial choices. The directory, recommendations and resource lists work without JavaScript. **Search within this topic** keeps Pagefind scoped to the current subject until the dialog closes.

### Learning progress

Readers can mark a selected resource as completed on its page or under **Selected resources**. The browser stores each completed path and topic pair with its resource URL in `learning-progress:v1` in local storage. A replacement resource gets a **New resource** link without revoking credit. Progress stays on this device. Readers can undo a step or confirm a reset for one path or all paths in the directory. All resource links work without storage or JavaScript.

### Publishing validation results

The **Validate** workflow records Node test coverage, passing tests, Playwright outcomes and Lighthouse scores. For each Lighthouse category it takes the median for each audited URL and displays the lowest page median. Stryker counts killed and timed-out mutants as detected and includes survivors and uncovered mutants in the denominator. The mutation job combines these measurements in the `quality-<site SHA>` artifact on pushes to main. Full browser and mutation logs stay out of the public JSON.

The Pages workflow downloads the summary from a successful validation of the same commit. A scheduled build looks up the latest successful main push for that SHA. The site and article revisions are separate because articles can change between validation and publication. Astro checks the report schema, the commit, the run ID and all eight measurements before rendering the comparison and generating `/quality/<site SHA>.json`. Missing, expired or invalid reports leave the configured thresholds and a workflow link visible.

The Results section also shows technical SEO counts and the highest page median for each mobile lab metric. The public JSON includes aggregate FCP, LCP and TBT in milliseconds and unitless CLS. The HTML comparison table shows individual page medians. Pages retrieves the latest successful full link audit on main separately and publishes only its counts, run ID and date. The page flags results older than 14 days at build time. To preview that audit, place its `audit.json` in `.external/links/` and set `LINK_RUN` and `LINK_DATE` (UTC timestamp).

To preview a real report locally, extract its `quality.json` into `.external/validation/` and set `QUALITY_COMMIT` and `QUALITY_RUN` to the artifact's site SHA and Actions run ID for both build and browser tests. Without those variables the build ignores local reports.

### Search engine ownership and indexing

1. In [Google Search Console](https://search.google.com/search-console), add the URL-prefix property `https://roroche.github.io/`. Choose HTML tag verification.
2. In the GitHub repository, open **Settings → Secrets and variables → Actions → Variables**. Select **New repository variable** and set `GOOGLE_SITE_VERIFICATION` to the verification tag's `content` value only. For [Bing Webmaster Tools](https://www.bing.com/webmasters/), import the verified Google property or set `BING_SITE_VERIFICATION` to the Bing HTML tag's content value. These identifiers appear in public HTML. Never enter account credentials.
3. After the next successful Pages deployment, verify the property in each console. Keep the variables set for subsequent builds. Check that the [robots file](https://roroche.github.io/robots.txt) and [sitemap index](https://roroche.github.io/sitemap-index.xml) return HTTP 200.
4. Submit `https://roroche.github.io/sitemap-index.xml`. Inspect the homepage and About page in Search Console, confirm the selected canonical URLs and request indexing if needed.
5. Link public professional profiles to the canonical homepage. Monitor impressions, clicks and average position for the query `Romain Rochegude` in the Performance report.
