const basePath = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const page = (path) => `http://127.0.0.1:4321${basePath}${path}`;

// Match the per-page medians published by the quality report.
const score = (minScore) => [
  'error',
  { minScore, aggregationMethod: 'median' },
];
const observe = (maxNumericValue) => [
  'warn',
  { maxNumericValue, aggregationMethod: 'median' },
];

module.exports = {
  ci: {
    collect: {
      chromePath: process.env.CHROME_PATH,
      startServerCommand: 'npm run preview -- --host 127.0.0.1 --port 4321',
      startServerReadyPattern: 'Local',
      url: [
        '/',
        '/articles/',
        '/about/',
        '/articles/why-quality-makes-you-faster/',
        '/open-source/',
        '/talks/',
        '/manifesto/',
        '/case-studies/ci-cd-for-python-data-products/',
        '/about-this-website/',
      ].map(page),
      numberOfRuns: 3,
      settings: {
        chromeFlags: '--no-sandbox --disable-dev-shm-usage',
      },
    },
    assert: {
      assertions: {
        'categories:performance': score(0.95),
        'categories:accessibility': score(1),
        'categories:best-practices': score(0.95),
        'categories:seo': score(1),
        'first-contentful-paint': observe(1800),
        'largest-contentful-paint': observe(2500),
        'total-blocking-time': observe(200),
        'cumulative-layout-shift': observe(0.1),
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: '.lighthouseci',
    },
  },
};
