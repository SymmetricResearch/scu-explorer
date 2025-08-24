import { test, expect } from '@playwright/test';

test.describe('Demo Quality Visual Regression', () => {
  test.beforeEach(async ({ page }) => {
    // Wait for API to be ready
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('homepage demo layout', async ({ page }) => {
    // Wait for SCU calculation to complete
    await page.waitForSelector('[data-testid="scu-display"]', { timeout: 10000 });
    
    // Hide dynamic elements that change frequently
    await page.addStyleTag({
      content: `
        [data-testid="timestamp"],
        [data-testid="price-ticker"] {
          visibility: hidden !important;
        }
      `
    });

    await expect(page).toHaveScreenshot('homepage-demo-layout.png');
  });

  test('resource sliders interaction', async ({ page }) => {
    // Test slider component visual consistency
    const vcpuSlider = page.locator('[data-testid="vcpu-slider"]');
    const memorySlider = page.locator('[data-testid="memory-slider"]');
    
    await vcpuSlider.fill('8');
    await memorySlider.fill('32');
    
    // Wait for SCU recalculation
    await page.waitForTimeout(1000);
    
    await expect(page.locator('[data-testid="resource-controls"]')).toHaveScreenshot('resource-sliders-updated.png');
  });

  test('SCU breakdown display', async ({ page }) => {
    // Test SCU breakdown visualization
    const breakdown = page.locator('[data-testid="scu-breakdown"]');
    await expect(breakdown).toBeVisible();
    
    // Hide dynamic values but keep layout
    await page.addStyleTag({
      content: `
        [data-testid="dynamic-scu-value"] {
          color: transparent !important;
        }
        [data-testid="dynamic-scu-value"]:before {
          content: "9.18";
          color: inherit;
        }
      `
    });
    
    await expect(breakdown).toHaveScreenshot('scu-breakdown-display.png');
  });

  test('data provenance links', async ({ page }) => {
    // Test data provenance card appearance
    const provenanceCard = page.locator('[data-testid="data-provenance"]');
    
    if (await provenanceCard.isVisible()) {
      // Verify validation links are clickable and styled correctly
      const validationLink = provenanceCard.locator('[data-testid="validation-link"]');
      await expect(validationLink).toBeVisible();
      
      // Test hover state
      await validationLink.hover();
      await expect(provenanceCard).toHaveScreenshot('provenance-card-hover.png');
    }
  });

  test('system health indicators', async ({ page }) => {
    // Test system health display
    const healthIndicators = page.locator('[data-testid="system-health"]');
    
    if (await healthIndicators.isVisible()) {
      await expect(healthIndicators).toHaveScreenshot('system-health-indicators.png');
    }
  });

  test('mobile responsive layout', async ({ page, isMobile }) => {
    if (isMobile) {
      // Test mobile layout specific elements
      await page.waitForSelector('[data-testid="scu-display"]');
      
      // Hide dynamic content
      await page.addStyleTag({
        content: `
          [data-testid="timestamp"],
          [data-testid="price-ticker"] {
            visibility: hidden !important;
          }
        `
      });
      
      await expect(page).toHaveScreenshot('mobile-demo-layout.png');
    }
  });

  test('onboarding flow completion', async ({ page }) => {
    // Test onboarding overlay if present
    const onboardingOverlay = page.locator('[data-testid="onboarding-overlay"]');
    
    if (await onboardingOverlay.isVisible()) {
      await expect(onboardingOverlay).toHaveScreenshot('onboarding-initial.png');
      
      // Test progression through steps
      const nextButton = onboardingOverlay.locator('[data-testid="onboarding-next"]');
      if (await nextButton.isVisible()) {
        await nextButton.click();
        await expect(onboardingOverlay).toHaveScreenshot('onboarding-step-2.png');
      }
    }
  });

  test('tooltips functionality', async ({ page }) => {
    // Test tooltip appearance and positioning
    const tooltipTrigger = page.locator('[data-testid="tooltip-trigger"]').first();
    
    if (await tooltipTrigger.isVisible()) {
      await tooltipTrigger.hover();
      
      const tooltip = page.locator('[data-testid="tooltip-content"]');
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toHaveScreenshot('tooltip-display.png');
    }
  });

  test('price comparison display', async ({ page }) => {
    // Test price comparison table if available
    const priceComparison = page.locator('[data-testid="price-comparison"]');
    
    if (await priceComparison.isVisible()) {
      // Normalize dynamic pricing data for visual testing
      await page.addStyleTag({
        content: `
          [data-testid="price-value"] {
            color: transparent !important;
          }
          [data-testid="price-value"]:before {
            content: "$0.12";
            color: inherit;
          }
          [data-testid="savings-value"] {
            color: transparent !important;
          }
          [data-testid="savings-value"]:before {
            content: "23%";
            color: #22c55e;
          }
        `
      });
      
      await expect(priceComparison).toHaveScreenshot('price-comparison-table.png');
    }
  });

  test('error state handling', async ({ page }) => {
    // Test error state display by simulating API failure
    await page.route('**/v0.9/effective_scu', route => 
      route.fulfill({ status: 500, body: 'Server Error' })
    );
    
    await page.reload();
    
    const errorDisplay = page.locator('[data-testid="error-display"]');
    await expect(errorDisplay).toBeVisible({ timeout: 10000 });
    await expect(errorDisplay).toHaveScreenshot('error-state-display.png');
  });
});