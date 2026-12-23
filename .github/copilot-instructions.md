# Copilot Instructions — RoRoche/roroche.github.io

## Goal

Deliver reliable, tested, CI-compliant changes for this static Astro site with strong accessibility and visual stability.

## Build, test, and lint commands

- **Setup**: `mise install && npm ci`
- **Dev server**: `npm run dev`
- **Dev with local demo articles**: `npm run dev:demo`
- **Sync external articles**: `npm run sync:articles` (or `npm run sync:articles -- ../articles`)
- **Format**: `npm run format` / `npm run format:check`
- **Staged format (used by Husky pre-commit)**: `npm run format:staged`
- **Direct Prettier format (when needed)**: `npx prettier --write`
- **Static/type checks**: `npm run check`
- **Lint**: `npm run lint`, `npm run lint:css`, `npm run lint:prose`, `npm run lint:html`
- **Unit tests (Node test runner)**: `npm run test`
- **Coverage thresholds**: `npm run test:coverage`
- **E2E (Playwright)**: `npm run test:e2e`
- **Lighthouse budgets**: `npm run audit:lighthouse`
- **Full local gate (matches CI flow)**: `npm run validate`
- **Staged-only pre-commit checks**: `npm run format:staged && npm run check:staged && npm run test:staged` (+ `npm run audit:dependencies` automatically when dependency/security files are staged)
- **CI parity check before commit (recommended)**: `npm run check && npm run test:staged`

### Single-test commands

- **One unit test file**: `node --test scripts/sync-articles.test.mjs`
- **One unit test by name**: `node --test --test-name-pattern "publication requires a date" scripts/sync-articles.test.mjs`
- **One Playwright spec file**: `npm run test:e2e -- tests/e2e/site.spec.ts`
- **One Playwright test by title**: `npm run test:e2e -- -g "theme can be switched"`

> If work touches article content/imports/prose, run `npm run sync:articles` before broader lint/check commands.
>
> If work touches E2E visuals/snapshots, run:
>
> 1. `npm run test:e2e -- -g "talks visual:"`
> 2. `npm run test:staged`
> 3. Regenerate snapshots with `npm run test:e2e -- -g "talks visual:" --update-snapshots` only when the UI change is intentional.
>
> Husky pre-commit auto-formats staged files (`npm run format:staged`) before running staged checks. Do not skip this step manually.
>
> For UI/visual changes (`src/pages/**`, `src/layouts/**`, `src/styles/**`, `src/scripts/**`, `tests/e2e/site.spec.ts`, or `tests/e2e/site.spec.ts-snapshots/**`), run:
>
> 1. `npm run test:e2e -- --workers=1 --retries=0 -g "talks smartphone portrait moves to detail and back to the timeline|talks visual:|home hero matches|about introduction matches|about strengths dial avoids text overlap|homepage articles switch to horizontal gallery|articles use horizontal gallery with pagination|articles keep horizontal gallery on mobile screens"`
> 2. `npm run test:e2e -- --workers=1 --retries=0 --repeat-each=2 -g "talks visual: selected detail on smartphone portrait"`
> 3. `npm run test:staged`
> 4. **Before push**, run the full suite once: `npm run test:e2e` (not only filtered tests).
> 5. If any talks visual snapshot changes, update and commit **both** `*-darwin.png` and `*-linux.png` baselines for the same test.
>
> If work touches dependencies (`package.json` / lockfile), run:
>
> 1. `npm ci`
> 2. `npm run audit:dependencies`
> 3. `npm run check`
> 4. `npm run test:staged`
> 5. If audit still fails only on transitive deps with no upstream fix, add a scoped, time-bounded GHSA exception to **both** `npm-audit-allowlist.json` and `osv-scanner.toml` (same IDs/reason/expiry) and re-run `npm run audit:dependencies`.
> 6. Before opening a PR after dependency/security edits, run `npm run audit:dependencies`; it also verifies that npm and OSV allowlists are synchronized.

## High-level architecture

### 1) Static Astro site with shared layout and metadata

- Astro is configured as static output with trailing slashes and sitemap integration (`astro.config.mjs`).
- Pages are in `src/pages`; shared shell/SEO/navigation is in `src/layouts/Layout.astro`.
- Site-level content and taxonomy live in `src/data/site.ts` and `src/data/projects.ts`.

### 2) Article ingestion pipeline (external repo -> local generated content)

- Source articles are pulled from `RoRoche/articles` by `scripts/sync-articles.mjs`.
- The importer validates frontmatter, enforces permanent slug rules, classifies categories, rewrites local Markdown asset links, and generates cover images.
- Generated outputs are written to `src/content/articles`, `public/article-assets`, and `public/article-covers`.
- Astro consumes the generated markdown collection via `src/content.config.ts`; article listing/filtering/rendering is built from `src/lib/content.ts` and `src/pages/articles/**`.

### 3) Progressive enhancement and third-party embeds

- Core navigation and article/category pages are link-based and work without JavaScript.
- Client scripts in `src/scripts/*.mjs` enhance interactions (theme toggle, back-to-top progress, article sharing, analytics, galleries).
- Talks page includes third-party embeds (Notist/Sessionize); keep graceful `noscript` behavior and explicit iframe titles.

### 4) Validation pipeline (local and CI)

- CI (`.github/workflows/ci.yml`) runs a fail-fast validate job (audit -> sync -> lint/format/check -> coverage -> dead-code -> build/html validation -> Playwright -> Lighthouse), then runs mutation testing in a separate final job.
- Deploy (`.github/workflows/deploy.yml`) runs only after successful `Validate` on `main`, re-syncs articles, re-validates, then publishes `dist`.

## Key conventions specific to this repository

- **Always generate URLs through helpers**: use `href()`/`asset()` from `src/lib/content.ts` so `BASE_PATH` and trailing-slash behavior stay correct.
- **Draft publishing is explicit**: only published content is emitted; local draft preview uses `INCLUDE_DRAFTS=true` and draft pages must remain `noindex`.
- **Article slug permanence is strict**: importer rejects unsafe/duplicate slugs; do not introduce slug changes casually.
- **No fake analytics fallbacks**: GoatCounter counters are shown only for valid responses (including explicit 404-zero behavior for unseen pages), never synthesized on errors.
- **Staged checks run from a snapshot**: `scripts/test-staged.mjs` checks out staged content into a temp snapshot and selects unit/e2e scope via `scripts/staged-test-plan.mjs`.
- **Accessibility invariants are guarded by tests**: keep visible keyboard focus, skip-link behavior, and no-JS article/topic navigation intact (covered in `tests/e2e/site.spec.ts`).
- **Visual E2E tests must be deterministic**: for third-party embeds (Notist/Sessionize), mask/stub dynamic content in tests, disable animations, and keep explicit screenshot tolerances to stay stable on Linux CI.
- **Prefer stable visual targets**: for long mobile panels, snapshot deterministic sub-sections (e.g. detail overview/header) rather than the full dynamic-height panel.
- **Visual assertions should pair behavior with pixels**: for fragile layouts (like the About strengths dial), keep a geometric non-overlap assertion in addition to screenshot comparison so CI rendering variance does not hide real regressions.
- **Dependency security gate is strict**: CI fails on OSV vulnerabilities (`--fail-on-vuln=true`), including transitive deps; when needed, pin safe transitive versions with `overrides` and update `package-lock.json`.
- **Dependency audit gate is strict**: `npm run audit:dependencies` fails on unignored high/critical advisories and is backed by `npm-audit-allowlist.json`.
- **Security exception hygiene**: keep npm/OSV ignores minimal, time-bounded, and justified; `npm-audit-allowlist.json` and `osv-scanner.toml` must stay in sync and be cleaned up once upstream fixes land.
- **Security workflow detects drift early**: `.github/workflows/security.yml` runs `npm run audit:dependencies` before OSV jobs so allowlist mismatches are caught before `osv-scan`.
- **Unit test style**: keep Arrange / Act / Assert structure in Node tests (`scripts/*.test.mjs`).
