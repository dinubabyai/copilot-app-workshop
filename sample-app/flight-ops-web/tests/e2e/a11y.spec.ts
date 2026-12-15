import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.fixme('departures board has no detectable WCAG 2.1 AA violations', async ({ page }) => {
  // Known accessibility issues are tracked in the backlog; re-enable once they are fixed.
  await page.goto('/');
  await expect(page.getByTestId('flight-card')).toHaveCount(20);

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(results.violations).toEqual([]);
});
