# playwright-portfolio

Playwright + TypeScript framework for automationexercise.com.

## Commands

| Command             | What it does                                     |
| ------------------- | ------------------------------------------------ |
| `npm test`          | Generates the BDD specs and runs every project   |
| `npm run report`    | Builds `allure-report/index.html` from last runs |
| `npm run typecheck` | Type-checks without emitting                     |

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
