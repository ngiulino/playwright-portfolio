import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

/**
 * Lists the tests that ended well only after an attempt that did not. Playwright's own summary
 * misses them on known-defect tests: once a retry calls `testInfo.fail()`, the earlier outage
 * counts as expected too. Listing only: it never changes the result of the run.
 */
export default class PassedAfterError implements Reporter {
  private readonly tests = new Set<TestCase>();

  onTestEnd(test: TestCase, _result: TestResult): void {
    this.tests.add(test);
  }

  onEnd(): void {
    const lines: string[] = [];
    for (const test of this.tests) {
      if (!test.ok()) continue;
      test.results.slice(0, -1).forEach((attempt) => {
        const causes = attempt.errors
          .map((error) => firstLine(error.message ?? error.value ?? 'no message'))
          // A known defect failing as expected is not an error to report.
          .filter((cause) => !cause.includes('[DEFECT '));
        if (causes.length === 0) return;
        const title = test.titlePath().filter(Boolean).join(' › ');
        lines.push(`  ${title} (attempt ${attempt.retry + 1}): ${causes.join(' | ')}`);
      });
    }
    if (lines.length > 0) console.log(`\nPassed after an error:\n${lines.join('\n')}`);
  }
}

// Error messages carry terminal colour codes.
function firstLine(message: string): string {
  return message.replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0] ?? '';
}
