import assert from 'node:assert/strict';
import { dev } from 'astro';

// A static preview cannot catch Vite module loading failures in development.
const server = await dev({
  server: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
});
try {
  const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
  const response = await fetch(
    `http://127.0.0.1:${server.address.port}${base}/about-this-website/`,
    { signal: AbortSignal.timeout(30000) },
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Engineering This Website/);
  assert.match(html, /Lighthouse CI/);
} finally {
  await server.stop();
}
