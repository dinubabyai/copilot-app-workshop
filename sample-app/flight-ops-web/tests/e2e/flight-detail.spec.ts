import { expect, test } from '@playwright/test';

test.describe('Flight detail', () => {
  test('navigates from the board to AI-503', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-flight-number="AI-503"]').getByRole('link').click();

    await expect(page).toHaveURL(/\/flights\/AI-503$/);
    await expect(page.getByRole('heading', { level: 1, name: 'AI-503' })).toBeVisible();
    await expect(page.getByTestId('estimated-departure')).toHaveText('10:40 IST');
    await expect(page.getByTestId('detail-gate')).toHaveText('12');
    await expect(page.getByText('Bengaluru', { exact: true })).toBeVisible();

    const timeline = page.getByRole('list', { name: 'Flight updates' });
    await expect(timeline.getByRole('listitem')).toHaveCount(3);
    await expect(timeline).toContainText('Departure delayed by 40 min');

    await page.getByRole('link', { name: /All departures/ }).click();
    await expect(page.getByTestId('flight-card')).toHaveCount(20);
  });

  test('shows a friendly 404 for unknown flights', async ({ page }) => {
    await page.goto('/flights/AI-999');
    await expect(page.getByText("We couldn't find flight AI-999")).toBeVisible();
  });
});
