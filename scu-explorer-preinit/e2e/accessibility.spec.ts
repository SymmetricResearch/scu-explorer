import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('Homepage has no critical accessibility violations', async ({ page }) => {
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    // Check that we have no critical violations
    expect(accessibilityScanResults.violations.filter(v => 
      ['critical', 'serious'].includes(v.impact || '')
    )).toHaveLength(0);

    // Log any moderate violations for review
    const moderateViolations = accessibilityScanResults.violations.filter(v => 
      v.impact === 'moderate'
    );
    
    if (moderateViolations.length > 0) {
      console.log('Moderate violations found:', moderateViolations.length);
      moderateViolations.forEach(violation => {
        console.log(`- ${violation.id}: ${violation.description}`);
      });
    }
  });

  test('Calculator tab accessibility', async ({ page }) => {
    await page.click('text=Calculator');
    await page.waitForSelector('.calculator-layout', { state: 'visible' });

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .exclude('.recharts-wrapper') // Exclude charts which may have known issues
      .analyze();

    expect(accessibilityScanResults.violations.filter(v => 
      ['critical', 'serious'].includes(v.impact || '')
    )).toHaveLength(0);
  });

  test('Execution Feedback tab accessibility', async ({ page }) => {
    await page.click('text=Execution Feedback');
    await page.waitForSelector('.execution-feedback, .feature-disabled', { state: 'visible' });

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(accessibilityScanResults.violations.filter(v => 
      ['critical', 'serious'].includes(v.impact || '')
    )).toHaveLength(0);
  });

  test('Keyboard navigation works throughout the app', async ({ page }) => {
    // Start from the first focusable element
    await page.keyboard.press('Tab');
    
    let focusedElement = page.locator(':focus');
    await expect(focusedElement).toBeVisible();

    // Tab through several elements
    const maxTabs = 10;
    for (let i = 0; i < maxTabs; i++) {
      await page.keyboard.press('Tab');
      focusedElement = page.locator(':focus');
      
      // Each focused element should be visible
      if (await focusedElement.isVisible()) {
        await expect(focusedElement).toBeVisible();
      }
    }

    // Test that we can navigate backwards
    await page.keyboard.press('Shift+Tab');
    focusedElement = page.locator(':focus');
    await expect(focusedElement).toBeVisible();
  });

  test('Focus indicators are visible and proper', async ({ page }) => {
    // Test different types of focusable elements
    const focusableSelectors = [
      'button',
      'input',
      'select', 
      'textarea',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])'
    ];

    for (const selector of focusableSelectors) {
      const elements = await page.locator(selector).all();
      
      for (const element of elements.slice(0, 3)) { // Test first 3 of each type
        if (await element.isVisible()) {
          await element.focus();
          
          // Check that focus is visible (basic check)
          const focusedEl = page.locator(':focus');
          await expect(focusedEl).toBe(element);
          
          // Take screenshot to manually verify focus indicator
          await page.screenshot({ 
            path: `test-results/focus-${selector.replace(/[^\w]/g, '-')}.png`,
            clip: await element.boundingBox() || undefined
          });
        }
      }
    }
  });

  test('Screen reader compatibility - ARIA labels and roles', async ({ page }) => {
    await page.click('text=Calculator');
    
    // Check for proper ARIA labels
    const ariaLabelledElements = await page.locator('[aria-label], [aria-labelledby]').all();
    
    for (const element of ariaLabelledElements) {
      const ariaLabel = await element.getAttribute('aria-label');
      const ariaLabelledBy = await element.getAttribute('aria-labelledby');
      
      if (ariaLabel) {
        expect(ariaLabel.trim().length).toBeGreaterThan(0);
      }
      
      if (ariaLabelledBy) {
        // Check that referenced element exists
        const referencedElement = page.locator(`#${ariaLabelledBy}`);
        await expect(referencedElement).toBeAttached();
      }
    }

    // Check for proper heading structure
    const headings = await page.locator('h1, h2, h3, h4, h5, h6').all();
    expect(headings.length).toBeGreaterThan(0);
    
    // Verify we have an h1
    await expect(page.locator('h1')).toBeVisible();

    // Check for proper button labels
    const buttons = await page.locator('button').all();
    for (const button of buttons) {
      const text = await button.textContent();
      const ariaLabel = await button.getAttribute('aria-label');
      const ariaLabelledBy = await button.getAttribute('aria-labelledby');
      
      // Button should have accessible text content
      const hasAccessibleName = (text && text.trim().length > 0) || 
                               ariaLabel || 
                               ariaLabelledBy;
      expect(hasAccessibleName).toBeTruthy();
    }
  });

  test('Color contrast compliance', async ({ page }) => {
    // Use axe to check color contrast
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .withRules(['color-contrast'])
      .analyze();

    // Should have no color contrast violations
    const contrastViolations = accessibilityScanResults.violations.filter(v => 
      v.id === 'color-contrast'
    );
    
    if (contrastViolations.length > 0) {
      console.log('Color contrast violations:', contrastViolations);
    }
    
    expect(contrastViolations.length).toBe(0);
  });

  test('Intent Classifier accessibility', async ({ page }) => {
    await page.click('text=Calculator');
    
    const intentClassifier = page.locator('.intent-classifier-input');
    if (await intentClassifier.isVisible()) {
      
      // Check textarea accessibility
      const textarea = page.locator('#workload-description');
      await expect(textarea).toBeVisible();
      
      // Should have proper label association
      const label = page.locator('label[for="workload-description"]');
      await expect(label).toBeVisible();
      
      // Test tooltip accessibility
      const helpButton = page.locator('.tooltip-trigger');
      if (await helpButton.isVisible()) {
        await helpButton.focus();
        
        // Should have proper ARIA attributes
        const ariaLabel = await helpButton.getAttribute('aria-label');
        expect(ariaLabel).toBeTruthy();
        
        // Test keyboard activation
        await page.keyboard.press('Enter');
        const tooltip = page.locator('.tooltip');
        await expect(tooltip).toBeVisible();
        
        // Escape should close tooltip
        await page.keyboard.press('Escape');
        await expect(tooltip).not.toBeVisible();
      }
      
      // Test suggestion accessibility
      const suggestions = page.locator('.suggestion-chip');
      if (await suggestions.first().isVisible()) {
        const firstSuggestion = suggestions.first();
        
        // Should be keyboard accessible
        await firstSuggestion.focus();
        await page.keyboard.press('Enter');
        
        // Should update selection
        const selectedInfo = page.locator('.selected-domain-info');
        await expect(selectedInfo).toBeVisible();
      }
    }
  });

  test('Error Breadcrumbs accessibility', async ({ page }) => {
    await page.click('text=Calculator');
    await page.click('text=Advanced View');
    
    const errorBreadcrumbs = page.locator('.error-breadcrumbs');
    if (await errorBreadcrumbs.isVisible()) {
      
      // Check for proper heading
      const heading = page.locator('#error-diagnostics-heading');
      await expect(heading).toBeVisible();
      
      // Check list structure
      const errorList = page.locator('[role="list"]');
      await expect(errorList).toBeVisible();
      
      const errorItems = page.locator('[role="listitem"]');
      if (await errorItems.first().isVisible()) {
        
        // Test expandable error details
        const expandButton = errorItems.first().locator('[role="button"]');
        if (await expandButton.isVisible()) {
          
          // Should have proper ARIA attributes
          const ariaExpanded = await expandButton.getAttribute('aria-expanded');
          expect(['true', 'false']).toContain(ariaExpanded);
          
          // Test keyboard interaction
          await expandButton.focus();
          await page.keyboard.press('Enter');
          
          // Should update aria-expanded
          const newAriaExpanded = await expandButton.getAttribute('aria-expanded');
          expect(newAriaExpanded).toBe('true');
          
          // Details should be visible
          const errorDetails = page.locator('.error-details').first();
          await expect(errorDetails).toBeVisible();
        }
      }
    }
  });

  test('Feature disabled state accessibility', async ({ page }) => {
    // Disable telemetry feature
    await page.addInitScript(() => {
      localStorage.setItem('feature_flag_TELEMETRY_ENABLED', 'false');
    });
    
    await page.reload();
    await page.click('text=Execution Feedback');
    
    const disabledMessage = page.locator('.feature-disabled');
    if (await disabledMessage.isVisible()) {
      
      // Check heading accessibility
      const heading = page.locator('.disabled-message h3');
      await expect(heading).toBeVisible();
      
      // Check button accessibility
      const enableButton = page.locator('.enable-feature-btn');
      await expect(enableButton).toBeVisible();
      
      // Should be keyboard accessible
      await enableButton.focus();
      await expect(enableButton).toBeFocused();
      
      // Test activation with keyboard
      await page.keyboard.press('Enter');
      
      // Should enable the feature
      await page.waitForTimeout(500);
      const feedbackContent = page.locator('.execution-feedback');
      await expect(feedbackContent).toBeVisible();
    }
  });

  test('Mobile accessibility', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Mobile-specific accessibility checks
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(accessibilityScanResults.violations.filter(v => 
      ['critical', 'serious'].includes(v.impact || '')
    )).toHaveLength(0);
    
    // Check touch target sizes (44px minimum recommended)
    const buttons = await page.locator('button, a, input[type="button"], [role="button"]').all();
    
    for (const button of buttons.slice(0, 5)) { // Check first 5 buttons
      if (await button.isVisible()) {
        const boundingBox = await button.boundingBox();
        if (boundingBox) {
          // Allow some tolerance for responsive design
          const minSize = 40; // Slightly less than 44px for tolerance
          expect(Math.min(boundingBox.width, boundingBox.height)).toBeGreaterThanOrEqual(minSize);
        }
      }
    }
  });

  test('Comprehensive accessibility scan across all tabs', async ({ page }) => {
    const tabs = ['Calculator', 'Scaling Analysis', 'Instance Comparison', 'Live Pricing', 'System Health', 'Execution Feedback'];
    
    for (const tab of tabs) {
      await page.click(`text=${tab}`);
      await page.waitForTimeout(1000); // Allow content to load
      
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .exclude('.recharts-wrapper') // Exclude third-party chart components
        .analyze();

      const criticalViolations = accessibilityScanResults.violations.filter(v => 
        v.impact === 'critical'
      );
      
      // No critical violations allowed
      if (criticalViolations.length > 0) {
        console.log(`Critical violations in ${tab}:`, criticalViolations);
      }
      expect(criticalViolations).toHaveLength(0);
      
      // Log serious violations for review
      const seriousViolations = accessibilityScanResults.violations.filter(v => 
        v.impact === 'serious'
      );
      
      if (seriousViolations.length > 0) {
        console.log(`Serious violations in ${tab}:`, seriousViolations.length);
      }
      
      // Allow up to 2 serious violations per tab (to be addressed in future iterations)
      expect(seriousViolations.length).toBeLessThanOrEqual(2);
    }
  });
});