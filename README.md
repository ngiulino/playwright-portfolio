# playwright-portfolio

Playwright + TypeScript test automation for [automationexercise.com](https://automationexercise.com),
a public practice shop. This is a personal portfolio project: it shows how the framework is built and how
it handles a third-party site that is not always stable.

## Coverage

UI tests, written in Gherkin with [playwright-bdd](https://github.com/vitalets/playwright-bdd):

| Feature  | Scenarios                                                                      |
| -------- | ------------------------------------------------------------------------------ |
| Login    | Valid credentials; wrong password                                              |
| Cart     | Add a product; add it twice; remove it; quantities `-1` and `0` (known defect) |
| Checkout | Logged-in user places an order; a guest is asked to register or log in         |

That is 9 UI tests on each of 4 projects, 36 runs in total. The two invalid-quantity tests are expected
failures (see [Known issues](#known-issues)), so they are counted as passed while the defect exists.

API tests, in plain Playwright (`tests/api/`), run once on the `api` project:

| File              | Checks                                                                               |
| ----------------- | ------------------------------------------------------------------------------------ |
| `catalog.spec.ts` | Product and brand lists, search, unsupported method, missing search term             |
| `account.spec.ts` | Login verification errors; account lifecycle: create, verify, read, delete and check |

That is 9 API tests. `tests/unit/` adds 8 offline tests of the response classifier, without network or
retries. In total: 53 runs.

Not covered yet: account update, payment errors, search and product filters in the UI, the contact form. Accessibility,
performance and visual checks are out of scope.

### Projects

| Project     | Engine   | What it is                    |
| ----------- | -------- | ----------------------------- |
| `chromium`  | Chromium | Desktop Chrome settings       |
| `firefox`   | Firefox  | Desktop Firefox settings      |
| `pixel-8`   | Chromium | **Emulation** of a Pixel 8    |
| `iphone-16` | WebKit   | **Emulation** of an iPhone 16 |

`pixel-8` and `iphone-16` are not real devices. Playwright runs a desktop build of the engine with the
phone's viewport, pixel ratio, user agent and touch support. They do not test Chrome on Android, Safari on
iOS, device hardware or native apps.

### Why BDD only for the UI

The UI scenarios describe user behaviour, so Gherkin lets a reader check what is covered without reading
code. API tests check `responseCode`, messages and data structure: the reader is a developer, and a
Gherkin layer would add step definitions to maintain without making the checks clearer.

## API results: defect, outage or block

The API answers HTTP 200 for its own errors and labels JSON as `text/html`, so the tests read the body,
never the status, to decide whether a call succeeded.

| Answer                                                             | Reported as             |
| ------------------------------------------------------------------ | ----------------------- |
| Page titled "One moment, please...", or `cf-mitigated: challenge`  | `[API BLOCKED]`, failed |
| HTTP 503                                                           | `[SITE 503]`, failed    |
| Anything else that is not JSON, or JSON that differs from expected | Failure to analyse      |

- A block or an outage means **not verified**. It is never skipped, so it turns the CI `api` job red.
- No attempt is made to get past the protection: no spoofed headers, no borrowed cookies, no other client.
- The response behind a block, outage or non-JSON answer is attached to the report.
- Tests that create an account, UI and API, use a new `@example.com` address on every attempt and delete
  it in teardown. If the deletion fails, the test fails with `[CLEANUP FAILED]` and the address. A UI
  registration that fails half way is not cleaned up.

## Continuous integration

GitHub Actions runs on every push and pull request to `main`, in three jobs:

| Job    | Runs                                   | Site    | Retries | When                                   |
| ------ | -------------------------------------- | ------- | ------- | -------------------------------------- |
| `unit` | Format check, typecheck, `tests/unit/` | Offline | 0       | At once                                |
| `test` | The four UI projects                   | Live    | 2       | At once                                |
| `api`  | `tests/api/`, one request at a time    | Live    | 2       | After `test`, whether it passed or not |

Separate jobs keep the results readable: a blocked API does not hide the UI result, and `unit` still says
whether the test code is sound when the site is down. `test` and `api` each upload a report.

**What has been observed on GitHub Actions** (up to run of commit `3535e08`, 2026-12-31):

- A red run, on `3535e08`. All 9 API tests reported `[API BLOCKED]` on each of 3 attempts, and the account
  test also reported `[CLEANUP FAILED]`. In the same run `test` had 33 passed, 2 failed and 1 flaky, the
  failures and the flaky test all on `[SITE 503]`. `unit` passed 8/8.
- The run before it, on `ce61492`, was green, `api` included. The block is intermittent.

**Not observed so far:** a 503 in the `api` job, a failure caused by a new defect, and a known defect
"passing unexpectedly". The uploaded Allure reports have not been opened and checked.

## Setup from scratch

1. Install [Node.js](https://nodejs.org) 22.18 or later in the 22 line. CI uses Node 22.
2. Clone and install the dependencies exactly as locked:

   ```bash
   git clone https://github.com/ngiulino/playwright-portfolio.git
   cd playwright-portfolio
   npm ci
   ```

3. Download the three browser engines. `--with-deps` also installs the system libraries they need, and
   asks for administrator rights on Linux.

   ```bash
   npx playwright install --with-deps chromium firefox webkit
   ```

   `--with-deps` is verified by CI on a GitHub-hosted Ubuntu 24.04 runner. It has not been tried on a bare
   Linux install.

4. Run the tests and build the report, then open `allure-report/index.html`:

   ```bash
   npm test
   npm run report
   ```

No account or secret is needed: each test that logs in creates a throwaway account with synthetic data
and deletes it afterwards. The tests need network access to automationexercise.com.

## Commands

| Command                          | What it does                                     |
| -------------------------------- | ------------------------------------------------ |
| `npm test`                       | Generates the BDD specs and runs every project   |
| `npm run test:api`               | Runs the API tests only, no browser needed       |
| `npm run test:unit`              | Runs the offline classifier tests                |
| `npm run test:ui`                | Runs the four UI projects                        |
| `npm test -- --project=chromium` | Runs one project                                 |
| `npm run report`                 | Builds `allure-report/index.html` from last runs |
| `npm run typecheck`              | Type-checks without emitting                     |
| `npm run format:check`           | Checks formatting with Prettier                  |

## Site outages (HTTP 503)

automationexercise.com is a public third-party site. It sometimes answers
"503, this website is under heavy load (queue full)" on page loads, form posts and cart calls.

**How it is reported.** Page Objects wrap navigations and cart calls in `pages/siteResponse.ts`. A 503
fails the step at once with `SiteUnavailableError: [SITE 503] <method> <path>`, so it cannot be mistaken
for an assertion failure. The Allure report groups these under "Site unavailable (HTTP 503)". New Page
Object actions that reach the server must use the same helpers.

**Retries.**

- Local: 0 retries, so every outage is seen.
- CI: 2 retries. A test that passes on retry is reported as **flaky**, with the first error as its
  cause (`scripts/mark-flaky.mjs` carries that into Allure).
- Nothing is suppressed: if the 503 persists through the retries, the test fails.
- On a known-defect test (CART-1), an outage on the first attempt followed by the expected failure is
  **not** counted as flaky by Playwright's console summary. The "Passed after an error" list at the end
  of the log (`reporters/passedAfterError.ts`) shows it with its cause, and so does the Allure report. This
  hidden case has been verified only with a simulated 503, locally, not in CI.

Retries are there because an outage says nothing about the code under test. The cost is that a green CI
run can hide an unstable site, so read the flaky count, not only the pass/fail status.

**Measured rate.** On 2026-12-30, the login feature run with `--repeat-each=5`, 2 workers and no
retries gave **4 failures out of 40**, all 503. A later run of the cart feature gave 1 out of 60, and one of the checkout feature 2 out of 40. These
samples are small and were taken minutes apart on one day: they do not establish a stable rate, and it
is not known whether the test load itself contributes.

**Not covered.** A 503 on a static asset (CSS, script, image) is not flagged.

## Known issues

Site defects and test environment limits, with steps, are in [KNOWN_ISSUES.md](KNOWN_ISSUES.md).
