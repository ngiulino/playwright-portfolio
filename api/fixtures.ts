import { test as base, type APIRequestContext, type TestInfo } from '@playwright/test';
import { buildUser, type User } from '../data/user';
import { parseApiResponse, type ApiBody } from './response';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
type Form = Record<string, string>;

export type Api = (method: Method, path: string, form?: Form) => Promise<ApiBody>;

export interface Account {
  user: User;
  /** Call once the API has confirmed the deletion, so teardown does not repeat it. */
  markDeleted(): void;
}

function apiClient(request: APIRequestContext, testInfo: TestInfo): Api {
  return async (method, path, form) => {
    const response = await request.fetch(path, { method, form });
    const raw = {
      method,
      path,
      status: response.status(),
      headers: response.headers(),
      text: await response.text(),
    };
    try {
      return parseApiResponse(raw);
    } catch (error) {
      // Evidence, so the classification can be checked in the report.
      const { 'set-cookie': _cookies, ...headers } = raw.headers;
      await testInfo.attach(`response ${method} ${path}`, {
        body: JSON.stringify({ status: raw.status, headers, body: raw.text }, null, 2),
        contentType: 'application/json',
      });
      throw error;
    }
  };
}

export const test = base.extend<{ api: Api; account: Account }>({
  api: async ({ request }, use, testInfo) => {
    await use(apiClient(request, testInfo));
  },
  // A new synthetic user on every attempt, retries included. Teardown removes the account
  // even when the test fails half way, and says so when it cannot.
  account: [
    async ({ api }, use) => {
      const user = buildUser();
      let deleted = false;
      await use({ user, markDeleted: () => (deleted = true) });
      if (deleted) return;

      let cause: string;
      try {
        const body = await api('DELETE', '/api/deleteAccount', {
          email: user.email,
          password: user.password,
        });
        // 404: the account was never created, there is nothing to remove.
        if (body.responseCode === 200 || body.responseCode === 404) return;
        cause = JSON.stringify(body);
      } catch (error) {
        cause = String(error);
      }
      throw new Error(`[CLEANUP FAILED] account ${user.email} may still exist: ${cause}`);
    },
    { timeout: 30_000 },
  ],
});

export { expect } from '@playwright/test';
