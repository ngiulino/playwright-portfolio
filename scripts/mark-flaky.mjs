// Allure 3 calls a test flaky only from run history, so a test that passed on retry
// shows as a plain pass. Playwright calls it flaky: copy that verdict, with its cause,
// into the results before the report is built.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const dir = 'allure-results';
const attempts = new Map();
for (const file of readdirSync(dir).filter((name) => name.endsWith('-result.json'))) {
  const result = JSON.parse(readFileSync(`${dir}/${file}`, 'utf8'));
  const list = attempts.get(result.historyId) ?? [];
  attempts.set(result.historyId, [...list, { file, result }]);
}

for (const list of attempts.values()) {
  list.sort((a, b) => a.result.start - b.result.start);
  const last = list.at(-1);
  const failure = list.find(({ result }) => ['failed', 'broken'].includes(result.status));
  if (last.result.status !== 'passed' || !failure) continue;

  const cause = failure.result.statusDetails?.message ?? 'no message';
  last.result.statusDetails = {
    ...last.result.statusDetails,
    flaky: true,
    message: `Flaky: passed on retry. First failure: ${cause}`,
  };
  writeFileSync(`${dir}/${last.file}`, JSON.stringify(last.result));
}
