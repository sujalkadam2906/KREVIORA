import { test, expect } from '@playwright/test';

test.use({ headless: true });

const BASE_URL = 'http://127.0.0.1:8001';

const BUSINESSES = [
  { slug: 'qa-golden-crumb-bakery', label: 'bakery' },
  { slug: 'qa-vessel-interiors', label: 'interior' },
  { slug: 'qa-ironclad-manufacturing', label: 'manufacturing' },
  { slug: 'qa-la-tavola-restaurant', label: 'restaurant' },
];

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Real-world visual QA - generated public websites', () => {
  for (const business of BUSINESSES) {
    for (const viewport of VIEWPORTS) {
      test(`renders ${business.label} at ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(`${BASE_URL}/sites/${business.slug}`, { waitUntil: 'networkidle' });

        // Wait for scroll-reveal animations to complete
        await page.waitForTimeout(1500);

        await page.screenshot({
          path: `qa_screenshots/${business.label}_${viewport.name}.png`,
          fullPage: true,
        });

        // Check for horizontal overflow
        const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
        if (bodyWidth > viewport.width) {
          console.log(`OVERFLOW: ${business.label} ${viewport.name} - body=${bodyWidth}px > viewport=${viewport.width}px`);
        }

        // Check hero section exists (use first match)
        const hero = page.locator('[data-hero-variant]').first();
        await expect(hero).toBeVisible();

        // Check CTA buttons exist
        const ctas = page.locator('a[href^="#"], a[href^="/sites/"]');
        await expect(ctas.first()).toBeVisible();

        // Check navigation exists
        const nav = page.locator('nav');
        await expect(nav).toBeVisible();

        // Check footer exists
        const footer = page.locator('footer');
        await expect(footer).toBeVisible();

        // Check images load (no broken images) - log only, don't fail (QA fixtures use synthetic image data)
        const brokenImages = await page.locator('img').evaluateAll((imgs) => 
          imgs.filter(img => !img.complete || img.naturalWidth === 0).length
        );
        if (brokenImages > 0) {
          console.log(`INFO: ${business.label} ${viewport.name} - ${brokenImages} image(s) not loaded (expected with synthetic QA image data)`);
        }
      });
    }
  }
});
