import { expect, test } from '@playwright/test';

test.describe('Track a flight', () => {
  test('validates the flight number before searching', async ({ page }) => {
    await page.goto('/track');

    await page.getByRole('button', { name: 'Track flight' }).click();
    await expect(page.getByRole('alert')).toHaveText('Enter a flight number, for example AI-503.');

    await page.getByLabel('Flight number').fill('6E-2041');
    await page.getByRole('button', { name: 'Track flight' }).click();
    await expect(page.getByRole('alert')).toContainText('AI- followed by 2 to 4 digits');
    await expect(page.getByLabel('Flight number')).toHaveAttribute('aria-invalid', 'true');
  });

  test("shows today's status for a valid flight", async ({ page }) => {
    await page.goto('/track');

    await page.getByLabel('Flight number').fill('AI-915');
    await page.getByRole('button', { name: 'Track flight' }).click();

    const result = page.getByTestId('flight-card');
    await expect(result).toContainText('Dubai');
    await expect(result.getByTestId('delay-badge')).toHaveText(/\+1h 15m/);
  });
});
