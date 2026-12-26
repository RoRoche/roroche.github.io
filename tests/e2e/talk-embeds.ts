import type { Page } from '@playwright/test';

// Keep the site's iframe elements and fallback content, even when the
// third-party slide and speaker services are unavailable.
export async function isolateTalkEmbeds(page: Page) {
  await page.route('https://noti.st/**', (route) => route.abort());
  await page.route('https://sessionize.com/api/speaker/**', (route) =>
    route.abort(),
  );
}
