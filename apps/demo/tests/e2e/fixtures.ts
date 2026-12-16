import { test as base, type Page } from '@playwright/test';
import { expectNoProblems, watchForProblems, type Problems } from './helpers';

const records = new WeakMap<Page, Problems>();

/**
 * `test` with the clean-console requirement built in: after every test, the page it was given
 * must have logged no error or warning, thrown nothing, and made no request that failed or came
 * back with status 400 or above. Import `test` and `expect` from this file, not from
 * '@playwright/test', so no test can forget the check.
 */
export const test = base.extend({
  // Playwright calls the second parameter `use`. It has another name here because the React
  // hooks lint rule takes any call to `use()` for the React hook and rejects it.
  page: async ({ page }, provide) => {
    const problems = watchForProblems(page);
    records.set(page, problems);
    await provide(page);
    expectNoProblems(problems);
  },
});

/**
 * What has gone wrong so far on a page that comes from the `page` fixture. A test that provokes
 * a problem on purpose (the 404 page) asserts it here and removes it, so anything else it did
 * not expect still fails the test.
 */
export function problemsOf(page: Page): Problems {
  const problems = records.get(page);
  if (!problems) throw new Error('This page does not come from the `page` fixture.');
  return problems;
}

export { expect } from '@playwright/test';
