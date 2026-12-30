import type { Page, Response } from '@playwright/test';

/** The target site, not the test or the assertion, is the reason for the failure. */
export class SiteUnavailableError extends Error {
  override name = 'SiteUnavailableError';
}

/**
 * Runs an action and checks the site's response to it. Without this, a 503 shows up
 * later as a missing element, which looks like a product or test defect.
 * It does not retry or swallow anything.
 */
async function expectSiteResponse(
  page: Page,
  matches: (response: Response) => boolean,
  action: () => Promise<unknown>,
): Promise<void> {
  const [response] = await Promise.all([page.waitForResponse(matches), action()]);
  assertSiteAvailable(response);
}

export function assertSiteAvailable(response: Response): void {
  if (response.status() !== 503) return;
  const { pathname } = new URL(response.url());
  throw new SiteUnavailableError(
    `[SITE 503] ${response.request().method()} ${pathname}: the site is unavailable (HTTP 503)`,
  );
}

/** For actions that load a new page. Redirects are followed to the final response. */
export function navigate(page: Page, action: () => Promise<unknown>): Promise<void> {
  return expectSiteResponse(
    page,
    (response) =>
      response.request().isNavigationRequest() &&
      response.frame() === page.mainFrame() &&
      (response.status() < 300 || response.status() >= 400),
    action,
  );
}

/** For actions that call the server in the background (AJAX). */
export function request(page: Page, path: string, action: () => Promise<unknown>): Promise<void> {
  return expectSiteResponse(
    page,
    (response) => new URL(response.url()).pathname.startsWith(path),
    action,
  );
}
