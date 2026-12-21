# Copilot Instructions — RoRoche/roroche.github.io

## Goal

Deliver **reliable, tested, CI-compliant** changes for this static Astro site, with a focus on clarity, accessibility, and visual stability.

## Working principles

- Make **surgical** changes and avoid out-of-scope edits.
- Follow existing patterns (Astro, CSS, Playwright tests, npm scripts).
- Always format edited files with **Prettier** before finishing (`npm run format` or `npm run format:check`).
- Do not break no-JavaScript user flows (links, navigation, essential content).
- If expected behavior is unclear, propose a clear option, then implement.
- For added/updated unit tests, use **Arrange / Act / Assert** structure.

## Technical context

- Node: `>=24` (see `package.json` / `mise.toml`)
- Install dependencies with: `npm ci`
- If the change touches articles/imports/prose:
  - run `npm run sync:articles` before global lint/check commands

## Quality gates by change type

### 1) UI/CSS/Astro changes (most common)

Run at minimum:

```bash
npm run check
```

Then, based on scope:

- If visual behavior or interaction changed on existing page(s): run targeted Playwright (`-g`).
- Choose e2e scope from modified files:
  - narrow impact: run targeted Playwright (`npm run test:e2e -- -g "<pattern>"`)
  - broader UI/routing impact: run full e2e (`npm run test:e2e`)
- If generated HTML may be impacted (iframes/dialog/images/dynamic attributes):

```bash
npm run build && npm run lint:html
```

- To prevent generated-output regressions, also run Lighthouse checks on impacted UI changes:

```bash
npm run audit:lighthouse
```

### 2) JavaScript/TypeScript logic or scripts

Run:

```bash
npm run check
npm run test
```

And for broader impact:

```bash
npm run test:coverage
```

### 3) Broad changes / before opening a PR

Run full local validation:

```bash
npm run validate
```

## Pre-commit and staging

- Husky validates **staged** content.
- Before committing, ensure correct files are staged, then run:

```bash
npm run check:staged
npm run test:staged
```

- `npm run test:staged` already computes test scope from staged files and runs unit/e2e accordingly; prefer it before each commit.

- If a staged test result does not match your expected edits, check **staged vs unstaged** differences.

## Rendering and accessibility requirements

- Always preserve:
  - visible keyboard focus,
  - keyboard navigation for interactive UI,
  - correct behavior with `prefers-reduced-motion`.
- Ensure generated markup never misses required attributes (`src`, `alt`, etc.).
- When adding an `iframe` embed:
  - `title` is mandatory and explicit,
  - verify the embed URL is actually valid (e.g. Notist may use `/{id}/embed` rather than `/{id}/{slug}/embed`).

## Talks / media guidelines (project-specific learnings)

- For new event photos:
  - add files under `src/assets/events/`,
  - provide meaningful descriptive `alt` text.
- For interactive galleries:
  - support mouse + keyboard controls,
  - provide a graceful fallback when JS is unavailable.
- For Notist decks:
  - keep public link and iframe embed consistent,
  - verify URL response (HTTP 200) before finalizing.

## Completion policy

- Do not mark work as “done” before running checks relevant to the change.
- If a known limitation remains (flaky test, external dependency), state it explicitly with impact and workaround.
