import { SiteUnavailableError } from '../pages/siteResponse';

/** The site's anti-bot layer answered instead of the API: nothing was verified. */
export class ApiBlockedError extends Error {
  override name = 'ApiBlockedError';
}

export interface RawResponse {
  method: string;
  path: string;
  status: number;
  headers: Record<string, string>;
  text: string;
}

export type ApiBody = Record<string, unknown> & { responseCode: number };

// A closed list on purpose: unknown HTML must stay a failure to analyse, never a "block".
const isBlockPage = ({ headers, text }: RawResponse) =>
  headers['cf-mitigated'] === 'challenge' || /<title>\s*One moment, please\.\.\./i.test(text);

/**
 * The API answers HTTP 200 for its own errors and labels JSON as text/html, so neither the
 * status nor the content type says what happened. The body decides.
 */
export function parseApiResponse(response: RawResponse): ApiBody {
  const { method, path, status, text } = response;
  const call = `${method} ${path}`;
  if (isBlockPage(response)) {
    throw new ApiBlockedError(`[API BLOCKED] ${call}: waiting page instead of JSON, not verified`);
  }
  if (status === 503) {
    throw new SiteUnavailableError(`[SITE 503] ${call}: the site is unavailable (HTTP 503)`);
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`${call}: expected JSON, got HTTP ${status}: ${text.slice(0, 200)}`);
  }
  if (typeof (body as ApiBody | null)?.responseCode !== 'number') {
    throw new Error(`${call}: JSON without a numeric responseCode: ${text.slice(0, 200)}`);
  }
  return body as ApiBody;
}
