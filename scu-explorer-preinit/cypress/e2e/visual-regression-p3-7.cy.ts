/**
 * P-3.7 Visual Regression Tests
 * 
 * Visual regression testing for P-3.7 sprint UI components:
 * - Storybook component screenshot comparison
 * - Pixel difference detection (>5% threshold)
 * - Cross-browser visual consistency
 * - Responsive layout validation
 * - Theme consistency checks
 */

describe('P-3.7 Visual Regression Tests', () => {
  const PIXEL_DIFF_THRESHOLD = 0.05 // 5% pixel difference threshold
  const SCREENSHOT_OPTIONS = {
    threshold: PIXEL_DIFF_THRESHOLD,
    thresholdType: 'percent',
    errorThreshold: 0.1,
    capture: 'viewport',
    clip: { x: 0, y: 0, width: 1280, height: 720 }
  }

  beforeEach(() => {
    // Ensure consistent visual state
    cy.clearCookies()
    cy.clearLocalStorage()
    cy.clearSessionStorage()
    
    // Set consistent viewport for baseline screenshots
    cy.viewport(1280, 720)
    
    // Wait for fonts and assets to load
    cy.visit('/')
    cy.wait(2000) // Allow for font loading and hydration
  })

  describe('Core Component Visual Tests', () => {
    it('should match baseline for provision sliders component', () => {
      cy.visitSCUExplorer()
      
      // Wait for sliders to be fully rendered
      cy.get('[data-testid="cpu-slider"]').should('be.visible')
      cy.get('[data-testid="bandwidth-slider"]').should('be.visible')
      
      // Set consistent values for repeatability
      cy.get('[data-testid="cpu-slider"]').invoke('val', 8).trigger('change')
      cy.get('[data-testid="bandwidth-slider"]').invoke('val', 50).trigger('change')
      
      // Wait for any animations to settle
      cy.wait(500)
      
      // Take screenshot of provision sliders area
      cy.get('[data-testid="provision-sliders-container"]').matchImageSnapshot('provision-sliders-baseline', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    })

    it('should match baseline for WEM-SF breakdown panels', () => {
      cy.visitSCUExplorer()
      
      // Fill configuration to trigger WEM-SF breakdown
      cy.fillConfiguration({
        cpu: 16,
        memory: 64,
        workload: 'training',
        provider: 'aws'
      })
      
      // Wait for API response and panel rendering
      cy.get('[data-testid="wem-breakdown-panel"]', { timeout: 10000 }).should('be.visible')
      cy.get('[data-testid="sf-breakdown-panel"]', { timeout: 10000 }).should('be.visible')
      
      // Ensure panels are fully populated
      cy.get('[data-testid="wem-coefficient-value"]').should('not.be.empty')
      cy.get('[data-testid="sf-scaling-factor"]').should('not.be.empty')
      
      // Screenshot WEM panel
      cy.get('[data-testid="wem-breakdown-panel"]').matchImageSnapshot('wem-breakdown-panel-baseline', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
      
      // Screenshot SF panel
      cy.get('[data-testid="sf-breakdown-panel"]').matchImageSnapshot('sf-breakdown-panel-baseline', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    })

    it('should match baseline for price stale badge component', () => {
      cy.visitSCUExplorer()
      
      // Mock stale price data response
      cy.intercept('POST', '**/effective-scu', {
        fixture: 'stale-price-response.json'
      }).as('stalePrice')
      
      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })
      
      cy.wait('@stalePrice')
      
      // Wait for stale badge to appear
      cy.get('[data-testid="price-stale-badge"]', { timeout: 5000 }).should('be.visible')
      
      // Screenshot price stale badge
      cy.get('[data-testid="price-stale-badge"]').matchImageSnapshot('price-stale-badge-baseline', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    })

    it('should match baseline for configuration panel layout', () => {
      cy.visitSCUExplorer()
      
      // Ensure all configuration controls are visible
      cy.get('[data-testid="configuration-panel"]').should('be.visible')
      cy.get('[data-testid="workload-selector"]').should('be.visible')
      cy.get('[data-testid="provider-selector"]').should('be.visible')
      
      // Screenshot entire configuration panel
      cy.get('[data-testid="configuration-panel"]').matchImageSnapshot('configuration-panel-baseline', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    })

    it('should match baseline for results display area', () => {
      cy.visitSCUExplorer()
      
      // Fill configuration and wait for results
      cy.fillConfiguration({
        cpu: 8,
        memory: 32,
        workload: 'inference',
        provider: 'azure'
      })
      
      // Wait for all result components
      cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
      cy.get('[data-testid="cost-estimate"]', { timeout: 5000 }).should('be.visible')
      cy.get('[data-testid="recommendations-panel"]', { timeout: 5000 }).should('be.visible')
      
      // Screenshot results area
      cy.get('[data-testid="results-container"]').matchImageSnapshot('results-display-baseline', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    })
  })

  describe('Theme and State Visual Tests', () => {
    it('should maintain visual consistency across different configurations', () => {
      const configurations = [
        { cpu: 2, memory: 8, workload: 'web', provider: 'aws' },
        { cpu: 32, memory: 128, workload: 'hpc', provider: 'gcp' },
        { cpu: 16, memory: 64, workload: 'training', provider: 'azure' }
      ]

      configurations.forEach((config, index) => {
        cy.visitSCUExplorer()
        
        cy.fillConfiguration(config)
        
        // Wait for rendering
        cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
        
        // Take full page screenshot for each configuration
        cy.matchImageSnapshot(`full-page-config-${index + 1}`, {
          ...SCREENSHOT_OPTIONS,
          capture: 'fullPage',
          failureThreshold: PIXEL_DIFF_THRESHOLD,
          failureThresholdType: 'percent'
        })
      })
    })

    it('should handle loading states consistently', () => {
      cy.visitSCUExplorer()
      
      // Intercept API to add delay for loading state
      cy.intercept('POST', '**/effective-scu', (req) => {
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve({ fixture: 'scu-response.json' })
          }, 2000)
        })
      }).as('delayedSCU')
      
      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })
      
      // Screenshot loading state
      cy.get('[data-testid="loading-spinner"]', { timeout: 1000 }).should('be.visible')
      cy.get('[data-testid="results-container"]').matchImageSnapshot('loading-state-baseline', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
      
      cy.wait('@delayedSCU')
    })

    it('should handle error states consistently', () => {
      cy.visitSCUExplorer()
      
      // Mock error response
      cy.intercept('POST', '**/effective-scu', {
        statusCode: 500,
        body: { error: 'Internal Server Error', message: 'SCU calculation failed' }
      }).as('errorResponse')
      
      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })
      
      cy.wait('@errorResponse')
      
      // Wait for error state to render
      cy.contains('Error', { timeout: 5000 }).should('be.visible')
      
      // Screenshot error state
      cy.get('[data-testid="results-container"]').matchImageSnapshot('error-state-baseline', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    })
  })

  describe('Responsive Visual Tests', () => {
    const viewports = [
      { width: 375, height: 667, name: 'mobile' },
      { width: 768, height: 1024, name: 'tablet' },
      { width: 1024, height: 768, name: 'desktop-small' },
      { width: 1920, height: 1080, name: 'desktop-large' }
    ]

    viewports.forEach((viewport) => {
      it(`should maintain visual consistency at ${viewport.name} viewport (${viewport.width}x${viewport.height})`, () => {
        cy.viewport(viewport.width, viewport.height)
        cy.visitSCUExplorer()
        
        // Wait for responsive layout to settle
        cy.wait(1000)
        
        // Fill configuration appropriate for viewport
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: 'training'
        })
        
        // Wait for results
        cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
        
        // Take full page screenshot for responsive layout
        cy.matchImageSnapshot(`responsive-${viewport.name}-baseline`, {
          ...SCREENSHOT_OPTIONS,
          capture: 'fullPage',
          clip: { x: 0, y: 0, width: viewport.width, height: viewport.height },
          failureThreshold: PIXEL_DIFF_THRESHOLD,
          failureThresholdType: 'percent'
        })
      })
    })

    it('should handle mobile touch targets appropriately', () => {
      cy.viewport(375, 667)
      cy.visitSCUExplorer()
      
      // Screenshot mobile-specific touch interfaces
      cy.get('[data-testid="mobile-menu-button"]').should('be.visible')
      cy.get('[data-testid="configuration-panel"]').matchImageSnapshot('mobile-touch-targets-baseline', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    })
  })

  describe('Cross-Browser Visual Consistency', () => {
    // Note: This would typically be run across different browsers in CI
    it('should maintain consistent rendering across browser engines', () => {
      cy.visitSCUExplorer()
      
      // Test critical visual elements that might render differently
      cy.fillConfiguration({
        cpu: 16,
        memory: 64,
        workload: 'training'
      })
      
      cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
      
      // Focus on elements that commonly have cross-browser differences
      const criticalElements = [
        '[data-testid="cpu-slider"]',
        '[data-testid="workload-selector"]',
        '[data-testid="provider-selector"]',
        '[data-testid="results-chart"]'
      ]
      
      criticalElements.forEach((selector, index) => {
        cy.get(selector).should('be.visible')
        cy.get(selector).matchImageSnapshot(`cross-browser-element-${index + 1}`, {
          ...SCREENSHOT_OPTIONS,
          failureThreshold: PIXEL_DIFF_THRESHOLD,
          failureThresholdType: 'percent'
        })
      })
    })
  })

  describe('Animation and Transition Visual Tests', () => {
    it('should handle smooth transitions during configuration changes', () => {
      cy.visitSCUExplorer()
      
      // Test slider animation
      cy.get('[data-testid="cpu-slider"]').should('be.visible')
      
      // Take screenshot before change
      cy.get('[data-testid="provision-sliders-container"]').matchImageSnapshot('slider-before-change', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
      
      // Make change and wait for animation
      cy.get('[data-testid="cpu-slider"]').invoke('val', 32).trigger('change')
      cy.wait(300) // Wait for animation to complete
      
      // Take screenshot after change
      cy.get('[data-testid="provision-sliders-container"]').matchImageSnapshot('slider-after-change', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    })

    it('should handle chart animations consistently', () => {
      cy.visitSCUExplorer()
      
      cy.fillConfiguration({
        cpu: 8,
        memory: 32,
        workload: 'training'
      })
      
      // Wait for chart to load and animate
      cy.get('[data-testid="results-chart"]', { timeout: 10000 }).should('be.visible')
      cy.wait(2000) // Allow for chart animations
      
      // Screenshot final chart state
      cy.get('[data-testid="results-chart"]').matchImageSnapshot('animated-chart-final-state', {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    })
  })

  describe('Visual Regression Monitoring', () => {
    it('should detect significant visual changes in critical components', () => {
      cy.visitSCUExplorer()
      
      // Test critical user journey visually
      const journey = [
        { step: 'initial-load', action: () => cy.wait(1000) },
        { 
          step: 'config-selection', 
          action: () => {
            cy.fillConfiguration({
              cpu: 8,
              memory: 32,
              workload: 'training'
            })
          }
        },
        { 
          step: 'results-display', 
          action: () => {
            cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
            cy.wait(1000)
          }
        },
        {
          step: 'recommendations-view',
          action: () => {
            cy.get('[data-testid="recommendations-panel"]').should('be.visible')
            cy.wait(500)
          }
        }
      ]
      
      journey.forEach(({ step, action }) => {
        action()
        
        // Take full-page screenshot for each step
        cy.matchImageSnapshot(`user-journey-${step}`, {
          ...SCREENSHOT_OPTIONS,
          capture: 'fullPage',
          failureThreshold: PIXEL_DIFF_THRESHOLD,
          failureThresholdType: 'percent'
        })
      })
    })

    it('should provide detailed diff analysis for failures', () => {
      cy.visitSCUExplorer()
      
      cy.fillConfiguration({
        cpu: 16,
        memory: 64,
        workload: 'hpc'
      })
      
      cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
      
      // Test with custom comparison options for detailed analysis
      cy.matchImageSnapshot('detailed-diff-analysis', {
        ...SCREENSHOT_OPTIONS,
        capture: 'fullPage',
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent',
        customDiffConfig: {
          threshold: 0.2,
          includeAA: false,
          alpha: 0.2,
          diffColor: [255, 0, 255],
          diffColorAlt: [0, 255, 0]
        },
        customSnapshotsDir: 'cypress/snapshots/detailed-diffs',
        customDiffDir: 'cypress/snapshots/diffs'
      })
    })
  })

  // Helper function to ensure consistent test state
  function ensureVisualConsistency() {
    // Disable animations for consistent screenshots
    cy.window().then((win) => {
      const style = win.document.createElement('style')
      style.innerHTML = `
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          animation-delay: 0.01ms !important;
          transition-duration: 0.01ms !important;
          transition-delay: 0.01ms !important;
        }
      `
      win.document.head.appendChild(style)
    })
  }

  // Custom command to take conditional screenshots
  Cypress.Commands.add('takeConditionalScreenshot', (name: string, condition: boolean) => {
    if (condition) {
      cy.matchImageSnapshot(name, {
        ...SCREENSHOT_OPTIONS,
        failureThreshold: PIXEL_DIFF_THRESHOLD,
        failureThresholdType: 'percent'
      })
    }
  })
})