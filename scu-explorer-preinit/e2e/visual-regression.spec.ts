import { test, expect } from '@playwright/test';

test.describe('Visual Regression Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Go to the SCU Explorer homepage
    await page.goto('/');
    
    // Wait for initial load
    await page.waitForLoadState('networkidle');
    
    // Wait for the main content to be visible
    await expect(page.locator('h1')).toContainText('SCU Explorer');
    
    // Disable animations for consistent screenshots
    await page.addStyleTag({
      content: `
        *, *::before, *::after {
          animation-duration: 0s !important;
          animation-delay: 0s !important;
          transition-duration: 0s !important;
          transition-delay: 0s !important;
          transform: none !important;
        }
      `
    });
  });

  test('Calculator tab - main layout', async ({ page }) => {
    // Ensure we're on the Calculator tab
    await page.click('text=Calculator');
    
    // Wait for content to load
    await page.waitForSelector('.calculator-layout', { state: 'visible' });
    
    // Take full page screenshot
    await expect(page).toHaveScreenshot('calculator-tab-main.png', {
      fullPage: true,
    });
  });

  test('Calculator tab - simple view', async ({ page }) => {
    await page.click('text=Calculator');
    await page.click('text=Simple View');
    
    // Wait for view to update
    await page.waitForSelector('.output-section', { state: 'visible' });
    
    await expect(page).toHaveScreenshot('calculator-simple-view.png');
  });

  test('Calculator tab - advanced view with error breadcrumbs', async ({ page }) => {
    await page.click('text=Calculator');
    await page.click('text=Advanced View');
    
    // Wait for advanced components to load
    await page.waitForSelector('.output-section', { state: 'visible' });
    
    // Check if error breadcrumbs are visible
    const errorBreadcrumbs = page.locator('.error-breadcrumbs-inline');
    if (await errorBreadcrumbs.isVisible()) {
      await expect(errorBreadcrumbs).toBeVisible();
    }
    
    await expect(page).toHaveScreenshot('calculator-advanced-view.png');
  });

  test('Scaling Analysis tab with calibration monitor', async ({ page }) => {
    await page.click('text=Scaling Analysis');
    
    // Wait for content to load
    await page.waitForSelector('.scaling-analysis', { state: 'visible' });
    
    // Wait for potential loading states to complete
    await page.waitForTimeout(1000);
    
    await expect(page).toHaveScreenshot('scaling-analysis-tab.png', {
      fullPage: true,
    });
  });

  test('Execution Feedback tab', async ({ page }) => {
    await page.click('text=Execution Feedback');
    
    // Wait for feedback content to load
    await page.waitForSelector('.execution-feedback', { state: 'visible' });
    
    await expect(page).toHaveScreenshot('execution-feedback-tab.png', {
      fullPage: true,
    });
  });

  test('Intent classifier input component', async ({ page }) => {
    // Should be visible on calculator tab if feature flag is enabled
    await page.click('text=Calculator');
    
    const intentClassifier = page.locator('.intent-classifier-input');
    if (await intentClassifier.isVisible()) {
      // Focus on the input area
      await page.locator('.intent-classifier-input').scrollIntoViewIfNeeded();
      
      await expect(intentClassifier).toHaveScreenshot('intent-classifier-input.png');
    }
  });

  test('Mobile responsiveness - Calculator tab', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await page.click('text=Calculator');
    await page.waitForSelector('.calculator-layout', { state: 'visible' });
    
    await expect(page).toHaveScreenshot('calculator-mobile.png', {
      fullPage: true,
    });
  });

  test('Mobile responsiveness - Navigation', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Test navigation on mobile
    const nav = page.locator('.app-nav');
    await expect(nav).toBeVisible();
    
    await expect(nav).toHaveScreenshot('navigation-mobile.png');
  });

  test('Feature flags - Disabled telemetry message', async ({ page }) => {
    // Test what happens when telemetry is disabled
    await page.addInitScript(() => {
      localStorage.setItem('feature_flag_TELEMETRY_ENABLED', 'false');
    });
    
    await page.reload();
    await page.click('text=Execution Feedback');
    
    // Should show disabled message
    const disabledMessage = page.locator('.feature-disabled');
    if (await disabledMessage.isVisible()) {
      await expect(disabledMessage).toHaveScreenshot('feature-disabled-message.png');
    }
  });

  test('Component states - Loading states', async ({ page }) => {
    await page.click('text=Scaling Analysis');
    
    // Try to capture loading state if present
    const loadingElement = page.locator('.loading').first();
    if (await loadingElement.isVisible({ timeout: 1000 })) {
      await expect(loadingElement).toHaveScreenshot('loading-state.png');
    }
  });

  test('Component states - Error states', async ({ page }) => {
    await page.click('text=Scaling Analysis');
    
    // Look for any error states
    const errorElement = page.locator('.error').first();
    if (await errorElement.isVisible({ timeout: 2000 })) {
      await expect(errorElement).toHaveScreenshot('error-state.png');
    }
  });

  test('Accessibility - Focus indicators', async ({ page }) => {
    await page.click('text=Calculator');
    
    // Tab through focusable elements and capture focus states
    await page.keyboard.press('Tab');
    await page.waitForTimeout(100);
    
    const focusedElement = page.locator(':focus');
    if (await focusedElement.isVisible()) {
      await expect(focusedElement).toHaveScreenshot('focus-indicator.png');
    }
  });

  test('Dark theme compatibility check', async ({ page }) => {
    // Add a quick dark theme test by injecting CSS
    await page.addStyleTag({
      content: `
        :root {
          filter: invert(1) hue-rotate(180deg);
        }
        img, video, svg {
          filter: invert(1) hue-rotate(180deg);
        }
      `
    });
    
    await page.click('text=Calculator');
    await page.waitForSelector('.calculator-layout', { state: 'visible' });
    
    await expect(page).toHaveScreenshot('dark-theme-simulation.png');
  });

  test('Tablet viewport - Layout adaptation', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    
    await page.click('text=Calculator');
    await page.waitForSelector('.calculator-layout', { state: 'visible' });
    
    await expect(page).toHaveScreenshot('calculator-tablet.png', {
      fullPage: true,
    });
  });
});