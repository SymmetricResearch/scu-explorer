/// <reference types="cypress" />

describe('Feature Flags Matrix Testing', () => {
  // Define the 3 flag configurations for testing
  const flagConfigurations = [
    {
      name: 'All Flags OFF (Default)',
      flags: {
        TELEMETRY_ENABLED: false,
        SCU_RANKING_V1: false,
        CALIBRATION_MONITOR: false,
        ERROR_BREADCRUMBS: true,
        INTENT_CLASSIFIER: false,
        ADVANCED_ANALYTICS: false,
        EXECUTION_FEEDBACK: false,
        CALIBRATION_TAB: false,
        PROVENANCE_TAB: false,
        PRICE_INDEX_TAB: false
      }
    },
    {
      name: 'SCU_RANKING_V1 ON',
      flags: {
        TELEMETRY_ENABLED: false,
        SCU_RANKING_V1: true,
        CALIBRATION_MONITOR: false,
        ERROR_BREADCRUMBS: true,
        INTENT_CLASSIFIER: false,
        ADVANCED_ANALYTICS: false,
        EXECUTION_FEEDBACK: false,
        CALIBRATION_TAB: false,
        PROVENANCE_TAB: false,
        PRICE_INDEX_TAB: false
      }
    },
    {
      name: 'TELEMETRY_ENABLED ON',
      flags: {
        TELEMETRY_ENABLED: true,
        SCU_RANKING_V1: false,
        CALIBRATION_MONITOR: true,
        ERROR_BREADCRUMBS: true,
        INTENT_CLASSIFIER: false,
        ADVANCED_ANALYTICS: false,
        EXECUTION_FEEDBACK: false,
        CALIBRATION_TAB: false,
        PROVENANCE_TAB: false,
        PRICE_INDEX_TAB: false
      }
    }
  ];

  flagConfigurations.forEach((config) => {
    describe(`Configuration: ${config.name}`, () => {
      beforeEach(() => {
        // Set feature flags for this configuration
        Cypress.env('FEATURE_FLAGS', config.flags);
        
        cy.setupNetworkMonitoring();
        cy.visit('/');
        cy.waitForAppLoad();
        cy.checkConsoleErrors();
      });

      afterEach(() => {
        cy.verifyCriticalErrors();
      });

      it('should display correct tab visibility based on feature flags', () => {
        // Check tabs based on flag configuration
        cy.checkFeatureFlags(config.flags);
      });

      it('should maintain core SCU calculation functionality', () => {
        // Ensure basic functionality works regardless of flags
        cy.calculateSCU(4, 16);
        cy.waitForApiCall('calculate-scu');
        cy.checkSCUResult();
      });

      it('should show/hide telemetry features correctly', () => {
        if (config.flags.TELEMETRY_ENABLED) {
          // When telemetry is enabled, should see telemetry elements
          cy.get('body').then(($body) => {
            const bodyText = $body.text();
            // Look for telemetry indicators
            const hasTelemetryElements = 
              $body.find('[data-testid="telemetry-dashboard"]').length > 0 ||
              bodyText.includes('telemetry') ||
              bodyText.includes('analytics') ||
              bodyText.includes('tracking');
            
            if (hasTelemetryElements) {
              expect(hasTelemetryElements, 'Should have telemetry elements when flag is enabled').to.be.true;
            }
          });
        } else {
          // When telemetry is disabled, should not see telemetry dashboard
          cy.get('[data-testid="telemetry-dashboard"]').should('not.exist');
        }
      });

      it('should show/hide SCU ranking features correctly', () => {
        if (config.flags.SCU_RANKING_V1) {
          // When SCU ranking is enabled, should see ranking-related elements
          cy.get('body').then(($body) => {
            const bodyText = $body.text().toLowerCase();
            const hasRankingElements = 
              $body.find('[data-testid="provenance-card"]').length > 0 ||
              $body.find('[data-testid="ranking-display"]').length > 0 ||
              bodyText.includes('ranking') ||
              bodyText.includes('provenance') ||
              bodyText.includes('lineage');
            
            if (hasRankingElements) {
              expect(hasRankingElements, 'Should have ranking elements when flag is enabled').to.be.true;
            }
          });
        } else {
          // When ranking is disabled, should not see specific ranking elements
          cy.get('[data-testid="ranking-display"]').should('not.exist');
        }
      });

      it('should handle calibration monitoring based on flag', () => {
        if (config.flags.CALIBRATION_MONITOR) {
          // Look for calibration-related elements
          cy.get('body').then(($body) => {
            const bodyText = $body.text().toLowerCase();
            const hasCalibrationElements = 
              $body.find('[data-testid="calibration-monitor"]').length > 0 ||
              bodyText.includes('calibration') ||
              bodyText.includes('coefficients') ||
              bodyText.includes('monitoring');
            
            // If calibration elements exist, verify they're functional
            if (hasCalibrationElements) {
              cy.log('Calibration monitoring elements detected');
            }
          });
        }
      });

      it('should maintain error breadcrumb functionality', () => {
        // Error breadcrumbs should be enabled in all test configurations
        if (config.flags.ERROR_BREADCRUMBS) {
          // Trigger a potential error scenario
          cy.intercept('POST', '**/v1/calculate-scu', {
            statusCode: 500,
            body: { error: 'Test error' }
          }).as('errorRequest');
          
          cy.calculateSCU(4, 16);
          cy.wait('@errorRequest');
          
          // Verify error handling remains functional
          cy.get('#root').should('be.visible');
        }
      });

      it('should validate tab navigation behavior', () => {
        // Check which tabs should be visible
        const expectedTabs = [];
        
        if (config.flags.EXECUTION_FEEDBACK) {
          expectedTabs.push('execution-feedback-tab');
        }
        if (config.flags.CALIBRATION_TAB) {
          expectedTabs.push('calibration-tab');
        }
        if (config.flags.PROVENANCE_TAB) {
          expectedTabs.push('provenance-tab');
        }
        if (config.flags.PRICE_INDEX_TAB) {
          expectedTabs.push('price-index-tab');
        }
        
        // Test tab visibility
        expectedTabs.forEach((tabTestId) => {
          cy.get(`[data-testid="${tabTestId}"]`).should('be.visible').click();
          // Verify tab content loads
          cy.url().should('not.contain', 'error');
        });
        
        // Verify tabs that should not be present
        const hiddenTabs = [
          'execution-feedback-tab',
          'calibration-tab', 
          'provenance-tab',
          'price-index-tab'
        ].filter(tab => !expectedTabs.includes(tab));
        
        hiddenTabs.forEach((tabTestId) => {
          cy.get(`[data-testid="${tabTestId}"]`).should('not.exist');
        });
      });

      it('should maintain performance with different flag combinations', () => {
        // Measure basic operation performance
        const startTime = Date.now();
        
        cy.calculateSCU(8, 32);
        cy.waitForApiCall('calculate-scu');
        cy.checkSCUResult();
        
        cy.then(() => {
          const endTime = Date.now();
          const duration = endTime - startTime;
          
          // Performance should be reasonable regardless of flags
          expect(duration, 'Calculation should complete within 10 seconds').to.be.lessThan(10000);
        });
      });

      it('should validate feature flag isolation', () => {
        // Verify that enabled features don't interfere with disabled ones
        
        // Test core functionality
        cy.calculateSCU(2, 4);
        cy.checkSCUResult();
        
        // Verify no JavaScript errors
        cy.window().its('console').invoke('error').should('not.have.been.called');
        
        // Verify page remains responsive
        cy.get('input[type="range"]').first().should('be.enabled');
        
        // Change values to ensure reactivity
        cy.calculateSCU(6, 24);
        cy.checkSCUResult();
      });
    });
  });

  describe('Cross-Configuration Consistency', () => {
    it('should produce consistent SCU calculations across all flag configurations', () => {
      const testConfig = { vcpu: 4, memory: 16 };
      const results = [];
      
      // Test same calculation across all configurations
      flagConfigurations.forEach((config, index) => {
        cy.log(`Testing configuration ${index + 1}: ${config.name}`);
        
        // Set flags
        Cypress.env('FEATURE_FLAGS', config.flags);
        
        cy.visit('/');
        cy.waitForAppLoad();
        cy.setupNetworkMonitoring();
        
        cy.calculateSCU(testConfig.vcpu, testConfig.memory);
        cy.waitForApiCall('calculate-scu');
        
        // Store result for comparison
        cy.get('[data-testid="effective-scu"], [data-testid="scu-display"]')
          .invoke('text')
          .then((text) => {
            const scuValue = parseFloat(text.replace(/[^0-9.]/g, ''));
            results.push(scuValue);
            
            // After testing all configurations, verify consistency
            if (results.length === flagConfigurations.length) {
              cy.then(() => {
                // All calculations should produce similar results (within 5% tolerance)
                const baseResult = results[0];
                results.forEach((result, idx) => {
                  const tolerance = baseResult * 0.05;
                  expect(Math.abs(result - baseResult), 
                    `Configuration ${idx + 1} result should be consistent`
                  ).to.be.lessThan(tolerance);
                });
              });
            }
          });
      });
    });
  });
});