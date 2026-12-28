import { externalLinks } from './lib/external-links';
import { defineMiddleware } from 'astro:middleware';
import { DOMParser } from 'linkedom';

// Apply the same rule to Astro components and rendered Markdown before publication.
export const onRequest = defineMiddleware(async ({ site, url }, next) => {
  const response = await next();
  if (!response.headers.get('content-type')?.startsWith('text/html'))
    return response;
  const doc = new DOMParser().parseFromString(
    await response.text(),
    'text/html',
  );
  externalLinks(doc, url, site);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(doc.toString(), { status: response.status, headers });
});
