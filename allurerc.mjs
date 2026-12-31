// Allure 3 report settings. It does not read the categories.json used by Allure 2.
export default {
  // Site outages and known defects get their own groups, apart from new failures.
  categories: [
    { name: 'API blocked (not verified)', matchers: { message: /\[API BLOCKED\]/ } },
    { name: 'Cleanup failed (account may remain)', matchers: { message: /\[CLEANUP FAILED\]/ } },
    { name: 'Site unavailable (HTTP 503)', matchers: { message: /\[SITE 503\]/ } },
    { name: 'Known defects (expected failures)', matchers: { message: /\[DEFECT / } },
  ],
};
