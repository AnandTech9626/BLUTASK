import { expect, test } from '@playwright/test';

test('loads the supplied logo and supports fresh navigation to SPA routes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const home = await page.goto('/');
  expect(home.status()).toBe(200);
  expect(home.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  const scriptPath = await page.locator('script[type="module"][src]').first().getAttribute('src');
  const script = await page.request.get(scriptPath);
  expect(script.headers()['cache-control']).toContain('immutable');
  const logo = page.getByRole('img', { name: /BLUTASK/ });
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { name: 'Enterprise workspace' })).toBeVisible();
  await page.getByRole('link', { name: 'About this workspace' }).click();
  await expect(page).toHaveURL(/\/about$/);
  expect((await page.reload()).status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'About this workspace' })).toBeVisible();
});
