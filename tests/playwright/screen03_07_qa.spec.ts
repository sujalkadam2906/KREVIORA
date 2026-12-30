import { test, expect } from '@playwright/test';

test.use({ headless: true });

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:8011';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Screen 03 & Screen 07 Responsive Browser QA', () => {
  test('registers user, verifies Screen 03 modes/theme/layout, and verifies Screen 07 billing/credits across viewports', async ({ page }) => {
    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    const uniqueEmail = `qa_s03_s07_${Date.now()}@example.com`;

    // 1. Register fresh user via real UI (AuthSplitShell renders both login & register forms in DOM)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await page.getByRole('textbox', { name: 'Full name' }).fill('QA Reviewer');
    await page.getByRole('textbox', { name: 'Email address' }).fill(uniqueEmail);
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill('SecurePass123!');
    await page.getByRole('textbox', { name: 'Confirm password' }).fill('SecurePass123!');
    await Promise.all([
      page.waitForURL('**/dashboard'),
      page.getByRole('button', { name: 'Create account' }).click(),
    ]);

    // 2. Verify Screen 03 (/projects/create) across viewports
    await page.goto(`${BASE_URL}/projects/create`, { waitUntil: 'networkidle' });
    await expect(page.getByText('Tell us about your business')).toBeVisible();

    // Verify Upload-first mode now exposes Website theme direction picker
    await page.getByRole('radio', { name: /Upload-first/i }).click();
    await expect(page.getByText('Website theme direction')).toBeVisible();
    await page.getByRole('radio', { name: /Hybrid/i }).click();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `Screen 03 overflow at ${vp.name}`).toBeLessThanOrEqual(vp.width);
      await page.screenshot({
        path: `qa_screenshots/screen03_create_${vp.name}.png`,
        fullPage: true,
      });
    }

    // 3. Submit a real project via Screen 03 and verify Screen 04 handoff
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.fill('input[name="name"]', 'Kreviora QA Bakery');
    await page.fill('input[name="city"]', 'Pune');
    await Promise.all([
      page.waitForURL(/\/projects\/\d+\/review/),
      page.click('button[type="submit"]'),
    ]);
    await expect(page.getByRole('heading', { name: 'Kreviora QA Bakery' })).toBeVisible();

    // 4. Verify Screen 07 (/billing) across viewports
    await page.goto(`${BASE_URL}/billing`, { waitUntil: 'networkidle' });
    await expect(page.getByText('Available Credits')).toBeVisible();
    await expect(page.getByText('Plans & entitlements')).toBeVisible();
    await expect(page.getByText('Free Starter').first()).toBeVisible();

    // Test interactive filter tabs (Credit Ledger & Usage History)
    await page.getByRole('tab', { name: /Usage history/i }).click();
    await expect(page.getByText('No metered AI usage events recorded yet.')).toBeVisible();
    await page.getByRole('tab', { name: /Credit ledger/i }).click();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `Screen 07 overflow at ${vp.name}`).toBeLessThanOrEqual(vp.width);
      await page.screenshot({
        path: `qa_screenshots/screen07_billing_${vp.name}.png`,
        fullPage: true,
      });
    }

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(failedResponses, `Failed HTTP responses: ${failedResponses.join('; ')}`).toEqual([]);
  });
});
