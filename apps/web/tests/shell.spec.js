/* global document, window -- references run inside Playwright's page context */
import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const screenshotDir = new URL('../../../docs/phase-02/', import.meta.url);
async function screenshot(page, name) {
  if (process.env.BLUTASK_PHASE02_SCREENSHOTS === '1') {
    await page.screenshot({ path: fileURLToPath(new URL(`${name}.png`, screenshotDir)), animations: 'disabled', fullPage: !name.startsWith('drawer-') });
  }
}

for (const [width, height] of [[1440, 900], [1280, 800], [768, 1024], [390, 844]]) {
  test(`workspace and sign-in fit ${width}px without errors`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.setViewportSize({ width, height });
    const response = await page.goto('/');
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-security-policy']).toContain("script-src 'self'");
    const scriptPath = await page.locator('script[type="module"][src]').first().getAttribute('src');
    expect((await page.request.get(scriptPath)).headers()['cache-control']).toContain('immutable');
    const logo = page.getByRole('img', { name: /BLUTASK/ });
    await expect(logo).toBeVisible();
    await expect.poll(() => logo.evaluate((image) => image.naturalWidth)).toBe(2172);
    expect((await page.request.get('/blutask-mark.png')).headers()['content-type']).toContain('image/png');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/blutask-mark.png');
    await expect(page.getByRole('button', { name: 'Global search (not available)' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Notifications (not available)' })).toBeDisabled();
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(await fits()).toBe(true);
    if (width === 1440 || width === 390) await screenshot(page, `workspace-${width}`);
    if (width < 1024) {
      const toggle = page.getByRole('button', { name: 'Open navigation' });
      await toggle.focus();
      await page.keyboard.press('Enter');
      const drawer = page.getByRole('dialog', { name: 'Workspace navigation' });
      await expect(drawer).toBeVisible();
      const close = drawer.getByRole('button', { name: 'Close navigation' });
      await expect(close).toBeFocused();
      await expect(close).toHaveCSS('color', 'rgb(255, 255, 255)');
      for (let step = 0; step < 13; step += 1) {
        await page.keyboard.press('Tab');
        expect(await drawer.evaluate((node) => node.contains(document.activeElement) || document.activeElement === document.body)).toBe(true);
      }
      if (width === 390) {
        await drawer.getByRole('button', { name: 'Close navigation' }).focus();
        await screenshot(page, 'drawer-390');
      }
      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expect(toggle).toBeFocused();
      await toggle.click();
      await drawer.getByRole('link', { name: 'Projects', exact: true }).click();
      await expect(drawer).toBeHidden();
      await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeFocused();
      await toggle.click();
      await expect(drawer.getByRole('link', { name: 'Projects', exact: true })).toHaveAttribute('aria-current', 'page');
      await page.keyboard.press('Escape');
    } else {
      const nav = page.getByRole('navigation', { name: 'Main navigation' });
      await expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
      await page.getByRole('button', { name: 'Collapse sidebar' }).click();
      const projects = nav.getByRole('link', { name: 'Projects' });
      await projects.focus();
      await expect(page.getByRole('tooltip', { name: 'Projects' })).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(projects).toHaveAttribute('aria-current', 'page');
      await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeFocused();
      await page.getByRole('button', { name: 'Expand sidebar' }).click();
    }
    await expect(page).toHaveURL(/\/projects$/);
    expect((await page.reload()).ok()).toBe(true);
    await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
    expect(await fits()).toBe(true);
    await page.getByLabel('Profile options').click();
    await page.getByRole('link', { name: 'Sign-in concept' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in to BLUTASK' })).toBeVisible();
    expect(await fits()).toBe(true);
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeDisabled();
    if (width === 1440 || width === 390) await screenshot(page, `sign-in-${width}`);
    const password = page.getByLabel('Password', { exact: true });
    await expect(password).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(password).toHaveAttribute('type', 'password');
    expect(errors).toEqual([]);
  });
}

test('deep links and keyboard component demonstrations', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  for (const [path, title] of [
    ['/', 'Enterprise workspace'], ['/my-tasks', 'My Tasks'], ['/tasks', 'Tasks'], ['/projects', 'Projects'], ['/teams', 'Teams'], ['/calendar', 'Calendar'], ['/reports', 'Reports'], ['/notifications', 'Notifications'], ['/settings', 'Settings'], ['/employees', 'Employee Administration'], ['/not-a-real-route', 'Page not found'],
  ]) {
    expect((await page.goto(path)).ok()).toBe(true);
    await expect(page.getByRole('heading', { name: title, exact: true, level: 1 })).toBeVisible();
  }
  await page.goto('/about');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Nothing to show yet' })).toBeVisible();
  await page.getByRole('tab', { name: 'Empty' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Loading' })).toBeFocused();
  await expect(page.getByRole('status')).toHaveText('Loading example');
  await page.keyboard.press('End');
  await expect(page.getByRole('alert')).toContainText('No service was contacted');
  await page.getByLabel('Profile options').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'Sign-in concept' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('link', { name: 'Sign-in concept' })).toBeHidden();
  expect(errors).toEqual([]);
});
