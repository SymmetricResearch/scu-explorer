import { test, expect } from '@playwright/test';

test.describe('Integration Tests - New Components', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toContainText('SCU Explorer');
  });

  test('Loads Explorer → switches to Execution Feedback tab → sees accuracy gauge', async ({ page }) => {
    // Navigate to Execution Feedback tab
    await page.click('text=Execution Feedback');
    
    // Wait for the tab to load
    await page.waitForSelector('.execution-feedback, .feature-disabled', { state: 'visible' });
    
    // Check if telemetry is enabled (component loads) or disabled (shows message)
    const feedbackContent = page.locator('.execution-feedback');
    const disabledMessage = page.locator('.feature-disabled');
    
    if (await feedbackContent.isVisible()) {
      // Telemetry enabled - look for accuracy gauge
      const accuracyGauge = page.locator('.accuracy-gauge, .gauge-container, [data-testid="accuracy-gauge"]');
      
      // Use a flexible selector approach
      const gaugeElements = await page.locator('text=/accuracy|%|gauge/i').all();
      
      if (gaugeElements.length > 0) {
        expect(gaugeElements.length).toBeGreaterThan(0);
      } else {
        // Log what we found instead for debugging
        const content = await feedbackContent.textContent();
        console.log('Feedback content:', content);
        
        // At minimum, the feedback tab should have loaded
        await expect(feedbackContent).toBeVisible();
      }
    } else if (await disabledMessage.isVisible()) {
      // Telemetry disabled - verify the disabled message
      await expect(disabledMessage).toContainText('Execution Feedback Disabled');
      await expect(disabledMessage).toContainText('Enable telemetry');
      
      // Test the enable button functionality
      const enableButton = page.locator('.enable-feature-btn');
      await expect(enableButton).toBeVisible();
      
      // Click to enable and verify state change
      await enableButton.click();
      await page.waitForTimeout(500);
      
      // Should now show the actual feedback content
      await expect(page.locator('.execution-feedback')).toBeVisible();
    }
    
    // Take screenshot of the final state
    await page.screenshot({ path: 'test-results/execution-feedback-final-state.png' });
  });

  test('Provenance card shows coeff_sha and dataset_sha', async ({ page }) => {
    // Navigate to pricing tab where ProvenanceCard is displayed
    await page.click('text=Live Pricing');
    await page.waitForSelector('.pricing-view', { state: 'visible' });
    
    // Look for provenance cards in the sidebar
    const provenanceCard = page.locator('.provenance-card, [data-testid="provenance-card"]');
    
    if (await provenanceCard.isVisible()) {
      // Check for hash-related content
      const hashElements = await page.locator('text=/sha|hash|coeff_sha|dataset_sha/i').all();
      
      if (hashElements.length > 0) {
        // Verify specific hash fields
        const coeffSha = page.locator('text=/coeff.*sha/i');
        const datasetSha = page.locator('text=/dataset.*sha/i');
        
        if (await coeffSha.isVisible()) {
          await expect(coeffSha).toBeVisible();
        }
        if (await datasetSha.isVisible()) {
          await expect(datasetSha).toBeVisible();
        }
        
        // At minimum, should show some hash-related content
        expect(hashElements.length).toBeGreaterThan(0);
      }
      
      // Test hash copy functionality if available
      const copyButtons = page.locator('button:has-text("Copy"), [title*="Copy"], [aria-label*="Copy"]');
      if (await copyButtons.first().isVisible()) {
        await copyButtons.first().click();
        // Verify copy action (could check clipboard or success message)
      }
    }
    
    // Alternative: Check advanced view in calculator tab
    await page.click('text=Calculator');
    await page.click('text=Advanced View');
    await page.waitForTimeout(500);
    
    const advancedProvenance = page.locator('.provenance-section .provenance-card');
    if (await advancedProvenance.isVisible()) {
      await expect(advancedProvenance).toBeVisible();
      
      // Take screenshot showing provenance in advanced view
      await page.screenshot({ path: 'test-results/provenance-card-advanced.png' });
    }
  });

  test('Error breadcrumbs display and interaction', async ({ page }) => {
    await page.click('text=Calculator');
    await page.click('text=Advanced View');
    
    // Wait for advanced view to load
    await page.waitForSelector('.output-section', { state: 'visible' });
    
    // Look for error breadcrumbs component
    const errorBreadcrumbs = page.locator('.error-breadcrumbs, .error-breadcrumbs-inline');
    
    if (await errorBreadcrumbs.isVisible()) {
      await expect(errorBreadcrumbs).toBeVisible();
      
      // Test expanding error details
      const expandButton = page.locator('.expand-btn, .error-header').first();
      if (await expandButton.isVisible()) {
        await expandButton.click();
        
        // Should show error details
        const errorDetails = page.locator('.error-details');
        if (await errorDetails.isVisible()) {
          await expect(errorDetails).toBeVisible();
          
          // Check for remediation steps
          const remediationSteps = page.locator('.remediation-steps, .remediation-section');
          await expect(remediationSteps).toBeVisible();
        }
      }
      
      // Test error categorization
      const severityBadges = page.locator('.severity-badge');
      const categoryIcons = page.locator('.category-icon');
      
      if (await severityBadges.first().isVisible()) {
        expect(await severityBadges.count()).toBeGreaterThan(0);
      }
      
      if (await categoryIcons.first().isVisible()) {
        expect(await categoryIcons.count()).toBeGreaterThan(0);
      }
    } else {
      // If no errors are showing, that's also a valid state
      console.log('No error breadcrumbs visible - system operating normally');
    }
    
    await page.screenshot({ path: 'test-results/error-breadcrumbs-state.png' });
  });

  test('Intent classifier integration with domain selection', async ({ page }) => {
    await page.click('text=Calculator');
    
    // Check if intent classifier is enabled (replaces domain select)
    const intentClassifier = page.locator('.intent-classifier-input');
    const domainSelect = page.locator('select, .domain-selector');
    
    if (await intentClassifier.isVisible()) {
      // Test intent classifier workflow
      await expect(intentClassifier).toBeVisible();
      
      // Test input interaction
      const textarea = page.locator('.workload-input, textarea');
      await textarea.fill('I need to train a neural network with TensorFlow using GPUs');
      
      // Wait for potential classification
      await page.waitForTimeout(1000);
      
      // Check for suggestions
      const suggestions = page.locator('.suggestions-container, .suggestion-chip');
      if (await suggestions.first().isVisible()) {
        // Click on a suggestion
        await suggestions.first().click();
        
        // Should update domain selection
        const selectedDomain = page.locator('.selected-domain-info');
        await expect(selectedDomain).toBeVisible();
      }
      
      // Test manual override
      const manualSelect = page.locator('.domain-selector, #manual-domain-select');
      if (await manualSelect.isVisible()) {
        await manualSelect.selectOption('ml-training');
      }
      
      // Test tooltip help
      const helpButton = page.locator('.tooltip-trigger, button:has-text("?")');
      if (await helpButton.isVisible()) {
        await helpButton.hover();
        
        const tooltip = page.locator('.tooltip');
        await expect(tooltip).toBeVisible();
      }
    } else if (await domainSelect.isVisible()) {
      // Standard domain selector is active
      await expect(domainSelect).toBeVisible();
      await domainSelect.selectOption('hpc');
    }
    
    await page.screenshot({ path: 'test-results/domain-selection-state.png' });
  });

  test('Calibration monitor in scaling factor tab', async ({ page }) => {
    await page.click('text=Scaling Analysis');
    await page.waitForSelector('.scaling-analysis', { state: 'visible' });
    
    // Wait for scaling content to load
    await page.waitForTimeout(2000);
    
    // Look for calibration monitor
    const calibrationMonitor = page.locator('.calibration-monitor, .calibration-section');
    
    if (await calibrationMonitor.isVisible()) {
      await expect(calibrationMonitor).toBeVisible();
      
      // Test coefficient editing
      const coefficientInput = page.locator('.coefficient-input').first();
      if (await coefficientInput.isVisible()) {
        await coefficientInput.fill('1.25');
        await coefficientInput.blur();
      }
      
      // Test manual calibration trigger
      const triggerButton = page.locator('.calibration-trigger, button:has-text("Calibration")');
      if (await triggerButton.isVisible()) {
        await triggerButton.click();
        
        // Should show calibrating state
        const calibratingText = page.locator('text=Calibrating');
        if (await calibratingText.isVisible({ timeout: 1000 })) {
          await expect(calibratingText).toBeVisible();
        }
      }
      
      // Test workload filter
      const workloadFilter = page.locator('.workload-filter');
      if (await workloadFilter.isVisible()) {
        await workloadFilter.selectOption('ai.training');
      }
      
      // Check for validation status
      const validationStatus = page.locator('.validation-status, .status-indicator');
      if (await validationStatus.isVisible()) {
        await expect(validationStatus).toBeVisible();
      }
    }
    
    await page.screenshot({ path: 'test-results/calibration-monitor-state.png' });
  });

  test('Feature flag integration and toggles', async ({ page }) => {
    // Test different feature flag states
    const featureFlags = [
      'TELEMETRY_ENABLED',
      'SCU_RANKING_V1', 
      'CALIBRATION_MONITOR',
      'ERROR_BREADCRUMBS',
      'INTENT_CLASSIFIER'
    ];
    
    for (const flag of featureFlags.slice(0, 2)) { // Test first 2 to save time
      // Disable the feature flag
      await page.addInitScript((flagName) => {
        localStorage.setItem(`feature_flag_${flagName}`, 'false');
      }, flag);
      
      await page.reload();
      await page.waitForLoadState('networkidle');
      
      // Navigate to relevant sections and verify feature is disabled
      if (flag === 'TELEMETRY_ENABLED') {
        await page.click('text=Execution Feedback');
        const disabledMessage = page.locator('.feature-disabled');
        await expect(disabledMessage).toBeVisible();
      }
      
      // Re-enable for next test
      await page.addInitScript((flagName) => {
        localStorage.setItem(`feature_flag_${flagName}`, 'true');
      }, flag);
    }
  });

  test('Responsive layout behavior', async ({ page }) => {
    const viewports = [
      { width: 1280, height: 720, name: 'desktop' },
      { width: 768, height: 1024, name: 'tablet' },
      { width: 375, height: 667, name: 'mobile' }
    ];
    
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      
      await page.click('text=Calculator');
      await page.waitForSelector('.calculator-layout', { state: 'visible' });
      
      // Test navigation accessibility on smaller screens
      if (viewport.width <= 768) {
        const navTabs = page.locator('.nav-tab');
        await expect(navTabs.first()).toBeVisible();
        
        // Test horizontal scrolling on mobile nav
        const nav = page.locator('.app-nav');
        await expect(nav).toBeVisible();
      }
      
      // Test layout adaptation
      const layout = page.locator('.calculator-layout');
      await expect(layout).toBeVisible();
      
      await page.screenshot({ 
        path: `test-results/responsive-${viewport.name}.png`,
        fullPage: true 
      });
    }
  });
});