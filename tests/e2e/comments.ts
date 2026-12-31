import type { Page } from '@playwright/test';

// The external comments client can delay the load event even with lazy embeds.
export async function isolateComments(page: Page) {
  await page.route('https://giscus.app/client.js', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }),
  );
}
