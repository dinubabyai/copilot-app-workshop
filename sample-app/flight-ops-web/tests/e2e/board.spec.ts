import { expect, test } from '@playwright/test';

test.describe('Departures board', () => {
  test('loads all 20 departures from the offline demo data', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1, name: 'Departures' })).toBeVisible();
    await expect(page.getByTestId('flight-card')).toHaveCount(20);
    await expect(page.getByTestId('results-count')).toHaveText('Showing 20 of 20 flights');
    await expect(page.getByTestId('offline-indicator')).toBeVisible();
  });

  test('filters departures by status', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('flight-card')).toHaveCount(20);

    await page.locator('select[name="status"]').selectOption('DELAYED');

    const cards = page.getByTestId('flight-card');
    await expect(cards).toHaveCount(4);
    await expect(page).toHaveURL(/status=DELAYED/);
    for (const card of await cards.all()) {
      await expect(card.locator('[data-status]')).toHaveAttribute('data-status', 'DELAYED');
    }

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(cards).toHaveCount(20);
  });

  test('searches by destination city', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[name="q"]').fill('London');
    await expect(page.getByTestId('flight-card')).toHaveCount(1);
    await expect(page.getByTestId('flight-card')).toContainText('AI-111');
  });
});
