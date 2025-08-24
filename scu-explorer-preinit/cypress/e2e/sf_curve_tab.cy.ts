/**
 * SF Curve Tab Regression Test
 * 
 * Tests for BUG-01: SF Analysis Null Reference error
 * Ensures the Scaling Factor analysis tab opens without console errors
 * and verifies that the chart renders with data correctly.
 */

describe('SF Curve Tab - BUG-01 Regression Test', () => {
  beforeEach(() => {
    // Clear console logs before each test
    cy.window().then((win) => {
      win.console.clear();
    });
    
    // Visit the SCU Explorer app
    cy.visit('http://localhost:8005');
    
    // Wait for initial load
    cy.get('[data-testid="scu-explorer-app"]', { timeout: 10000 }).should('be.visible');
  });

  it('should open SF analysis tab without console errors', () => {
    // Set up console log monitoring
    let consoleErrors: string[] = [];
    cy.on('window:before:load', (win) => {
      const originalError = win.console.error;
      win.console.error = (...args) => {
        consoleErrors.push(args.join(' '));
        originalError.apply(win.console, args);
      };
    });

    // Fill in basic configuration to enable SF analysis
    cy.get('[data-testid="vcpu-slider"]').should('be.visible').then($slider => {
      cy.wrap($slider).invoke('val', 8).trigger('input').trigger('change');
    });
    
    cy.get('[data-testid="memory-slider"]').should('be.visible').then($slider => {
      cy.wrap($slider).invoke('val', 32).trigger('input').trigger('change');
    });
    
    cy.get('[data-testid="workload-selector"]').select('training');

    // Open the SF analysis tab
    cy.get('[data-testid="sf-analysis-tab"], [data-testid="scaling-factor-tab"], button:contains("Scaling Factor"), button:contains("SF Analysis")')
      .first()
      .click();

    // Wait for the SF curve to render
    cy.get('[data-testid="sf-curve"], [data-testid="sf-curve-chart"], .sf-curve-container, canvas', { timeout: 5000 })
      .should('be.visible');

    // Verify no console errors related to fullResponse
    cy.wait(1000).then(() => {
      const fullResponseErrors = consoleErrors.filter(error => 
        error.includes("Cannot read properties of undefined (reading 'fullResponse')")
      );
      expect(fullResponseErrors, 'Should not have fullResponse errors').to.have.length(0);
    });
  });

  it('should render SF curve chart with data points', () => {
    // Fill configuration
    cy.get('[data-testid="vcpu-slider"]').invoke('val', 8).trigger('input').trigger('change');
    cy.get('[data-testid="memory-slider"]').invoke('val', 32).trigger('input').trigger('change');
    cy.get('[data-testid="workload-selector"]').select('training');

    // Intercept the SF curve API call
    cy.intercept('POST', '**/sf_curve_params', (req) => {
      req.reply({
        statusCode: 200,
        body: {
          status: 'success',
          k: 2.189,
          C: 6.48924,
          baseline: 0.846582,
          workload_type: 'training',
          topology: 'fat-tree',
          nodes: 1,
          fullResponse: {
            status: 'success',
            parameters: {
              k: 2.189,
              C: 6.48924,
              baseline: 0.846582
            },
            metadata: {
              model_version: 'v1.0.0',
              source: 'test',
              workload_type: 'training',
              topology: 'fat-tree',
              nodes: 1
            }
          }
        }
      });
    }).as('sfCurveRequest');

    // Open SF analysis tab
    cy.get('[data-testid="sf-analysis-tab"], [data-testid="scaling-factor-tab"], button:contains("Scaling Factor"), button:contains("SF Analysis")')
      .first()
      .click();

    // Wait for API call
    cy.wait('@sfCurveRequest');

    // Verify chart renders
    cy.get('[data-testid="sf-curve"], [data-testid="sf-curve-chart"], .sf-curve-container, canvas')
      .should('be.visible');

    // Verify curve parameters are displayed
    cy.contains(/k\s*[:=]\s*2\.189/i).should('be.visible');
    cy.contains(/C\s*[:=]\s*6\.489/i).should('be.visible');
    cy.contains(/baseline\s*[:=]\s*0\.847/i).should('be.visible');
  });

  it('should handle both API response formats gracefully', () => {
    // Test with old format (without fullResponse)
    cy.intercept('POST', '**/sf_curve_params', {
      statusCode: 200,
      body: {
        status: 'success',
        k: 2.0,
        C: 6.0,
        baseline: 0.85,
        workload_type: 'general'
      }
    }).as('oldFormatResponse');

    cy.get('[data-testid="vcpu-slider"]').invoke('val', 4).trigger('input').trigger('change');
    cy.get('[data-testid="memory-slider"]').invoke('val', 16).trigger('input').trigger('change');
    
    cy.get('[data-testid="sf-analysis-tab"], [data-testid="scaling-factor-tab"], button:contains("Scaling Factor"), button:contains("SF Analysis")')
      .first()
      .click();

    cy.wait('@oldFormatResponse');

    // Should still render without errors
    cy.get('[data-testid="sf-curve"], [data-testid="sf-curve-chart"], .sf-curve-container, canvas')
      .should('be.visible');

    // Test with new format (with fullResponse)
    cy.intercept('POST', '**/sf_curve_params', {
      statusCode: 200,
      body: {
        status: 'success',
        k: 2.5,
        C: 7.0,
        baseline: 0.9,
        fullResponse: {
          status: 'success',
          parameters: { k: 2.5, C: 7.0, baseline: 0.9 },
          metadata: { version: 'v2' }
        }
      }
    }).as('newFormatResponse');

    // Change workload to trigger new request
    cy.get('[data-testid="workload-selector"]').select('inference');

    cy.wait('@newFormatResponse');

    // Should render with new data
    cy.contains(/k\s*[:=]\s*2\.5/i).should('be.visible');
  });

  it('should recover from SF API errors gracefully', () => {
    // Simulate API error
    cy.intercept('POST', '**/sf_curve_params', {
      statusCode: 500,
      body: { error: 'Internal Server Error' }
    }).as('sfError');

    cy.get('[data-testid="vcpu-slider"]').invoke('val', 4).trigger('input').trigger('change');
    cy.get('[data-testid="memory-slider"]').invoke('val', 16).trigger('input').trigger('change');
    
    cy.get('[data-testid="sf-analysis-tab"], [data-testid="scaling-factor-tab"], button:contains("Scaling Factor"), button:contains("SF Analysis")')
      .first()
      .click();

    cy.wait('@sfError');

    // Should show error state or fallback, not crash
    cy.get('body').should('not.contain', 'Cannot read properties of undefined');
    
    // Should show some indication of error or use fallback values
    cy.get('[data-testid="sf-error"], [data-testid="sf-fallback"], .error-message, .sf-unavailable')
      .should('exist');
  });

  it('should update SF curve when configuration changes', () => {
    let requestCount = 0;
    
    cy.intercept('POST', '**/sf_curve_params', (req) => {
      requestCount++;
      const k = requestCount === 1 ? 2.0 : 2.5;
      
      req.reply({
        statusCode: 200,
        body: {
          status: 'success',
          k: k,
          C: 6.0,
          baseline: 0.85,
          fullResponse: {
            status: 'success',
            parameters: { k: k, C: 6.0, baseline: 0.85 },
            metadata: { request_number: requestCount }
          }
        }
      });
    }).as('sfUpdate');

    // Initial configuration
    cy.get('[data-testid="vcpu-slider"]').invoke('val', 4).trigger('input').trigger('change');
    cy.get('[data-testid="memory-slider"]').invoke('val', 16).trigger('input').trigger('change');
    
    // Open SF tab
    cy.get('[data-testid="sf-analysis-tab"], [data-testid="scaling-factor-tab"], button:contains("Scaling Factor"), button:contains("SF Analysis")')
      .first()
      .click();

    cy.wait('@sfUpdate');
    cy.contains(/k\s*[:=]\s*2\.0/i).should('be.visible');

    // Change configuration
    cy.get('[data-testid="workload-selector"]').select('hpc');
    
    cy.wait('@sfUpdate');
    cy.contains(/k\s*[:=]\s*2\.5/i).should('be.visible');
  });
});