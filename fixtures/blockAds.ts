import type { BrowserContext } from '@playwright/test';

// Ads and trackers overlay the page and make clicks flaky. Block them everywhere,
// so local runs and CI behave the same.
const BLOCKED_DOMAINS = [
  'googlesyndication.com',
  'doubleclick.net',
  'googleadservices.com',
  'adtrafficquality.google',
  'fundingchoicesmessages.google.com',
  'googletagmanager.com',
  'google-analytics.com',
  'cloudflareinsights.com',
];

const isBlocked = ({ hostname }: URL) =>
  BLOCKED_DOMAINS.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));

export async function blockAds(context: BrowserContext): Promise<void> {
  await context.route(isBlocked, (route) => route.abort('blockedbyclient'));
}
