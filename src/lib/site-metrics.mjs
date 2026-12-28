export const metrics = [
  ['FCP', 'First Contentful Paint', 'first-contentful-paint'],
  ['LCP', 'Largest Contentful Paint', 'largest-contentful-paint'],
  ['TBT', 'Total Blocking Time', 'total-blocking-time'],
  ['CLS', 'Cumulative Layout Shift', 'cumulative-layout-shift'],
];

function count(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('Invalid audit count');
  return n;
}

export function linkSummary(
  { healthy, broken, redirected, unreachable },
  run,
  date,
) {
  if (!/^\d+$/.test(run) || !Number.isFinite(Date.parse(date)))
    throw new Error('Invalid link audit');
  return {
    run,
    date,
    healthy: count(healthy),
    broken: count(broken),
    redirected: count(redirected),
    unreachable: count(unreachable),
  };
}

/** @param {{url: string[]}} collect */
export function summarize({ seo, timings }, collect) {
  const { pages, indexable, listed, errors, warnings } = seo;
  if (
    !count(indexable) ||
    count(pages) < indexable ||
    count(listed) > indexable ||
    timings.length !== collect.url.length
  )
    throw new Error('Invalid SEO or page count');
  const rows = collect.url.map((url, i) => {
    const path = new URL(url).pathname;
    const row = timings[i];
    if (row.path !== path || row.values.length !== metrics.length)
      throw new Error('Unexpected Lighthouse page');
    const values = metrics.map((_, j) => {
      const value = row.values[j];
      if (!Number.isFinite(value) || value < 0)
        throw new Error('Invalid timing');
      return value;
    });
    return { path, values };
  });
  const performance = Object.fromEntries(
    metrics.map(([key], j) => [
      key,
      Math.max(...rows.map((row) => row.values[j])),
    ]),
  );
  return {
    rows,
    summary: {
      seo: {
        pages,
        indexable,
        listed,
        errors: count(errors),
        warnings: count(warnings),
      },
      performance,
    },
  };
}

export function stale(date, now = Date.now()) {
  return now - Date.parse(date) > 14 * 86400000;
}
