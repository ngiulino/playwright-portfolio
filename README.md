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

That is 9 tests on each of 4 projects, 36 runs in total. The two invalid-quantity tests are expected
failures (see [Known issues](#known-issues)), so they are counted as passed while the defect exists.

Not covered yet: API tests, payment errors, search, product filters, the contact form. Accessibility,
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
code. API tests check status codes, response format and body fields: the reader is a developer, and a
Gherkin layer would add step definitions to maintain without making the checks clearer. They will be plain
Playwright tests in `tests/api/`, which is empty for now.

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

   `--with-deps` has not been verified on a clean machine yet: it was only run where the system libraries
   were already installed. CI has to confirm it.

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

Retries are there because an outage says nothing about the code under test. The cost is that a green CI
run can hide an unstable site, so read the flaky count, not only the pass/fail status.

**Measured rate.** On 2026-12-30, the login feature run with `--repeat-each=5`, 2 workers and no
retries gave **4 failures out of 40**, all 503. A later run of the cart feature gave 1 out of 60, and one of the checkout feature 2 out of 40. These
samples are small and were taken minutes apart on one day: they do not establish a stable rate, and it
is not known whether the test load itself contributes.

**Not covered.** A 503 on a static asset (CSS, script, image) is not flagged.

## Known issues

Site defects and test environment limits, with steps, are in [KNOWN_ISSUES.md](KNOWN_ISSUES.md).
