import { test, expect } from '@playwright/test';
import { injectAxe, checkA11y, getViolations } from 'axe-playwright';

test.describe('Accessibility Compliance Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await injectAxe(page);
    await page.waitForLoadState('networkidle');
  });

  test('homepage accessibility compliance', async ({ page }) => {
    // Check overall page accessibility
    await checkA11y(page, undefined, {
      detailedReport: true,
      detailedReportOptions: {
        html: true,
      },
    });
    
    // Get specific violations for reporting
    const violations = await getViolations(page);
    expect(violations).toHaveLength(0);
  });

  test('keyboard navigation compliance', async ({ page }) => {
    // Test tab order and keyboard navigation
    await page.keyboard.press('Tab');
    
    // Verify focus is visible on interactive elements
    const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(['BUTTON', 'INPUT', 'A', 'SELECT']).toContain(focusedElement);
    
    // Test navigation through all interactive elements
    const interactiveElements = await page.locator('button, input, a, select').count();
    
    for (let i = 0; i < interactiveElements; i++) {
      await page.keyboard.press('Tab');
      
      // Verify focus is still visible
      const hasFocusOutline = await page.evaluate(() => {
        const activeEl = document.activeElement;
        if (!activeEl) return false;
        
        const styles = window.getComputedStyle(activeEl);
        return styles.outlineWidth !== '0px' || styles.boxShadow.includes('inset') || 
               activeEl.matches(':focus-visible');
      });
      
      expect(hasFocusOutline).toBeTruthy();
    }
  });

  test('screen reader compatibility', async ({ page }) => {
    // Test ARIA labels and roles
    const ariaLabels = await page.locator('[aria-label]').count();
    const ariaDescriptions = await page.locator('[aria-describedby]').count();
    const landmarks = await page.locator('[role="main"], [role="navigation"], [role="complementary"]').count();
    
    // Verify sufficient ARIA markup is present
    expect(ariaLabels + ariaDescriptions + landmarks).toBeGreaterThan(0);
    
    // Check for proper heading structure
    const headings = await page.locator('h1, h2, h3, h4, h5, h6').count();
    expect(headings).toBeGreaterThan(0);
    
    // Verify h1 exists and is unique
    const h1Count = await page.locator('h1').count();
    expect(h1Count).toBe(1);
  });

  test('color contrast compliance', async ({ page }) => {
    // Test color contrast using axe-core rules
    await checkA11y(page, undefined, {
      rules: {
        'color-contrast': { enabled: true },
      },
    });
    
    // Additional custom color contrast checks for specific elements
    const criticalElements = [
      '[data-testid="scu-display"]',
      '[data-testid="resource-controls"]',
      'button',
      'a',
      '.error-message',
      '.warning-message',
    ];
    
    for (const selector of criticalElements) {
      const element = page.locator(selector).first();
      if (await element.isVisible()) {
        await checkA11y(page, selector, {
          rules: {
            'color-contrast': { enabled: true },
          },
        });
      }
    }
  });

  test('form accessibility', async ({ page }) => {
    // Test form elements have proper labels
    const inputs = page.locator('input, select, textarea');
    const inputCount = await inputs.count();
    
    for (let i = 0; i < inputCount; i++) {
      const input = inputs.nth(i);
      
      // Check for label association
      const hasLabel = await input.evaluate((el) => {
        return !!(el.labels?.length || 
                 el.getAttribute('aria-label') || 
                 el.getAttribute('aria-labelledby'));
      });
      
      expect(hasLabel).toBeTruthy();
    }
    
    // Test error handling accessibility
    const errorMessages = page.locator('[role="alert"], .error-message, [aria-live="polite"]');
    if (await errorMessages.count() > 0) {
      await checkA11y(page, undefined, {
        rules: {
          'aria-valid-attr': { enabled: true },
          'aria-allowed-role': { enabled: true },
        },
      });
    }
  });

  test('interactive elements accessibility', async ({ page }) => {
    // Test buttons have accessible names
    const buttons = page.locator('button');
    const buttonCount = await buttons.count();
    
    for (let i = 0; i < buttonCount; i++) {
      const button = buttons.nth(i);
      
      const accessibleName = await button.evaluate((el) => {
        return el.textContent?.trim() || 
               el.getAttribute('aria-label') || 
               el.getAttribute('title');
      });
      
      expect(accessibleName).toBeTruthy();
    }
    
    // Test links have accessible names and purposes
    const links = page.locator('a');
    const linkCount = await links.count();
    
    for (let i = 0; i < linkCount; i++) {
      const link = links.nth(i);
      
      const linkText = await link.evaluate((el) => {
        return el.textContent?.trim() || 
               el.getAttribute('aria-label') || 
               el.getAttribute('title');
      });
      
      expect(linkText).toBeTruthy();
    }
  });

  test('tooltip accessibility', async ({ page }) => {
    // Find tooltip triggers
    const tooltipTriggers = page.locator('[data-testid="tooltip-trigger"]');
    const triggerCount = await tooltipTriggers.count();
    
    for (let i = 0; i < triggerCount; i++) {
      const trigger = tooltipTriggers.nth(i);
      
      // Test hover activation
      await trigger.hover();
      
      const tooltip = page.locator('[data-testid="tooltip-content"]');
      if (await tooltip.isVisible()) {
        // Verify tooltip is properly associated
        const ariaDescribedBy = await trigger.getAttribute('aria-describedby');
        const tooltipId = await tooltip.getAttribute('id');
        
        expect(ariaDescribedBy).toBe(tooltipId);
        
        // Test keyboard activation
        await trigger.focus();
        await page.keyboard.press('Enter');
        await expect(tooltip).toBeVisible();
      }
    }
  });

  test('mobile accessibility', async ({ page, isMobile }) => {
    if (isMobile) {
      // Test touch target sizes
      const touchTargets = page.locator('button, a, input[type="range"]');
      const targetCount = await touchTargets.count();
      
      for (let i = 0; i < targetCount; i++) {
        const target = touchTargets.nth(i);
        
        const boundingBox = await target.boundingBox();
        if (boundingBox) {
          // WCAG AAA requires 44x44px minimum touch targets
          expect(boundingBox.width).toBeGreaterThanOrEqual(44);
          expect(boundingBox.height).toBeGreaterThanOrEqual(44);
        }
      }
      
      // Test mobile-specific accessibility features
      await checkA11y(page, undefined, {
        rules: {
          'target-size': { enabled: true },
        },
      });
    }
  });

  test('dynamic content accessibility', async ({ page }) => {
    // Test live regions for dynamic SCU updates
    const scuDisplay = page.locator('[data-testid="scu-display"]');
    
    // Change resource values to trigger SCU recalculation
    const vcpuSlider = page.locator('[data-testid="vcpu-slider"]');
    const memorySlider = page.locator('[data-testid="memory-slider"]');
    
    await vcpuSlider.fill('8');
    await memorySlider.fill('32');
    
    // Wait for update
    await page.waitForTimeout(1000);
    
    // Verify live region announces changes
    const hasLiveRegion = await page.evaluate(() => {
      return !!document.querySelector('[aria-live], [role="status"], [role="alert"]');
    });
    
    expect(hasLiveRegion).toBeTruthy();
  });

  test('error state accessibility', async ({ page }) => {
    // Simulate API error to test error state accessibility
    await page.route('**/v0.9/effective_scu', route => 
      route.fulfill({ status: 500, body: 'Server Error' })
    );
    
    await page.reload();
    await page.waitForTimeout(2000);
    
    // Check error message accessibility
    const errorDisplay = page.locator('[data-testid="error-display"], [role="alert"]');
    
    if (await errorDisplay.isVisible()) {
      // Verify error has proper ARIA attributes
      const hasAriaRole = await errorDisplay.getAttribute('role');
      const hasAriaLive = await errorDisplay.getAttribute('aria-live');
      
      expect(['alert', 'status'].includes(hasAriaRole || '')).toBeTruthy();
      
      // Check error message accessibility compliance
      await checkA11y(page, '[data-testid="error-display"], [role="alert"]');
    }
  });
});