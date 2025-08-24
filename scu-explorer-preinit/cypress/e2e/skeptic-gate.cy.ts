describe('Skeptic Gate - Critical Regression Tests', () => {
  beforeEach(() => {
    // Visit the application
    cy.visit('/');
    // Wait for initial load
    cy.get('.app-header').should('be.visible');
  });

  describe('Feature Flag Controlled Rendering', () => {
    it('should render ExecutionFeedbackTab when SCU_RANKING_V1=true', () => {
      // Set SCU_RANKING_V1 feature flag to true via localStorage
      cy.window().then((win) => {
        (win as any).featureFlags.set('SCU_RANKING_V1', true);
      });
      
      // Reload to apply flag changes
      cy.reload();
      
      // Verify the Execution Feedback tab is present
      cy.get('nav.app-nav').should('contain', 'Execution Feedback');
      
      // Click on the Execution Feedback tab
      cy.get('button').contains('Execution Feedback').click();
      
      // Verify the ExecutionFeedbackTab component is rendered
      cy.get('.execution-feedback-tab').should('be.visible');
      
      // Verify sub-navigation is present
      cy.get('.feedback-nav').should('be.visible');
      cy.get('.feedback-nav').should('contain', 'Overview');
      cy.get('.feedback-nav').should('contain', 'Predictions');
      cy.get('.feedback-nav').should('contain', 'Telemetry');
    });

    it('should NOT render ExecutionFeedbackTab when SCU_RANKING_V1=false', () => {
      // Set SCU_RANKING_V1 feature flag to false
      cy.window().then((win) => {
        (win as any).featureFlags.set('SCU_RANKING_V1', false);
      });
      
      // Reload to apply flag changes
      cy.reload();
      
      // Verify the Execution Feedback tab is NOT present
      cy.get('nav.app-nav').should('not.contain', 'Execution Feedback');
    });

    it('should render ProvenanceCard when SCU_RANKING_V1=true and in advanced mode', () => {
      // Set SCU_RANKING_V1 feature flag to true
      cy.window().then((win) => {
        (win as any).featureFlags.set('SCU_RANKING_V1', true);
      });
      
      // Reload to apply flag changes
      cy.reload();
      
      // Switch to advanced view
      cy.get('button').contains('Advanced View').click();
      
      // Verify ProvenanceCard is present
      cy.get('.provenance-section').should('be.visible');
      cy.get('.provenance-card').should('be.visible');
      
      // Verify key elements of ProvenanceCard
      cy.get('.provenance-card').should('contain', 'Data Provenance');
    });

    it('should render CalibrationMonitor when CALIBRATION_MONITOR=true', () => {
      // Set CALIBRATION_MONITOR feature flag to true
      cy.window().then((win) => {
        (win as any).featureFlags.set('CALIBRATION_MONITOR', true);
      });
      
      // Reload to apply flag changes
      cy.reload();
      
      // Navigate to Scaling Analysis tab
      cy.get('button').contains('Scaling Analysis').click();
      
      // Wait for scaling parameters to load
      cy.get('.scaling-content', { timeout: 10000 }).should('be.visible');
      
      // Verify CalibrationMonitor is present
      cy.get('.calibration-section').should('be.visible');
      cy.get('.calibration-monitor').should('be.visible');
    });
  });

  describe('Slider Functionality - SCU Calculation Regression Guard', () => {
    it('should calculate non-zero SCU when sliders are moved', () => {
      // Wait for initial SCU display
      cy.get('.scu-display', { timeout: 10000 }).should('be.visible');
      
      // Check initial SCU value (should be > 0.0000)
      cy.get('.scu-value').should('not.contain', '0.0000');
      
      // Move vCPU slider
      cy.get('input[type="range"]').first().as('vcpuSlider');
      cy.get('@vcpuSlider').invoke('val', 8).trigger('input', { force: true });
      
      // Wait for calculation to update
      cy.wait(500);
      
      // Verify SCU is not 0.0000 after slider interaction
      cy.get('.scu-value').should('not.contain', '0.0000');
      cy.get('.scu-value').should('not.be.empty');
      
      // Move Memory slider
      cy.get('input[type="range"]').eq(1).as('memorySlider');
      cy.get('@memorySlider').invoke('val', 32).trigger('input', { force: true });
      
      // Wait for calculation to update
      cy.wait(500);
      
      // Verify SCU value has updated and is still not 0.0000
      cy.get('.scu-value').should('not.contain', '0.0000');
      
      // Verify the value is a reasonable number (should contain decimal or be an integer > 0)
      cy.get('.scu-value').invoke('text').should('match', /^(?!0\.0000)\\d+(\\.\\d+)?$/);
    });

    it('should update SCU value when workload type changes', () => {
      // Wait for initial load
      cy.get('.scu-display', { timeout: 10000 }).should('be.visible');
      
      // Get initial SCU value
      cy.get('.scu-value').invoke('text').as('initialSCU');
      
      // Change workload type (assuming there's a dropdown or selector)
      cy.get('[data-testid="domain-select"], select').first().select('compute-intensive');
      
      // Wait for recalculation
      cy.wait(1000);
      
      // Verify SCU value changed and is not 0.0000
      cy.get('@initialSCU').then((initialValue) => {
        cy.get('.scu-value').should('not.contain', initialValue);
        cy.get('.scu-value').should('not.contain', '0.0000');
      });
    });
  });

  describe('SF Analysis Safety Check', () => {
    it('should never throw "fullResponse undefined" error when opening SF Analysis', () => {
      // Set up error logging to catch JavaScript errors
      cy.window().then((win) => {
        win.addEventListener('error', (e) => {
          if (e.message.includes('fullResponse undefined')) {
            throw new Error(`Caught forbidden error: ${e.message}`);
          }
        });
      });
      
      // Navigate to Scaling Analysis tab
      cy.get('button').contains('Scaling Analysis').click();
      
      // Wait for content to load
      cy.get('.scaling-analysis', { timeout: 10000 }).should('be.visible');
      
      // Look for SF Panel content
      cy.get('.sf-panel', { timeout: 5000 }).should('be.visible');
      
      // Verify no error state is displayed
      cy.get('.error').should('not.exist');
      cy.get('[data-testid="error-boundary"]').should('not.exist');
      
      // Try to interact with SF panel if possible
      cy.get('.sf-panel').within(() => {
        // Check that content loaded without throwing errors
        cy.get('.loading').should('not.exist');
        // Verify some content is present (charts, data, etc.)
        cy.get('*').should('have.length.greaterThan', 0);
      });
    });

    it('should handle SF Analysis loading states gracefully', () => {
      // Navigate to Scaling Analysis tab
      cy.get('button').contains('Scaling Analysis').click();
      
      // Should show loading state initially
      cy.get('.loading', { timeout: 1000 }).should('be.visible');
      
      // Loading should resolve to content, not error
      cy.get('.sf-panel', { timeout: 10000 }).should('be.visible');
      cy.get('.loading').should('not.exist');
      
      // Should not display error messages
      cy.get('.error').should('not.exist');
      cy.contains('fullResponse undefined').should('not.exist');
    });

    it('should display meaningful content in SF Analysis', () => {
      // Navigate to Scaling Analysis tab
      cy.get('button').contains('Scaling Analysis').click();
      
      // Wait for content to load
      cy.get('.sf-panel', { timeout: 10000 }).should('be.visible');
      
      // Verify essential SF Analysis components are present
      cy.get('.sf-panel').within(() => {
        // Should have some form of data visualization or parameters
        cy.get('*').should('contain.text').and('have.length.greaterThan', 0);
      });
      
      // Verify no undefined or null values are displayed to user
      cy.get('.sf-panel').should('not.contain', 'undefined');
      cy.get('.sf-panel').should('not.contain', 'null');
    });
  });

  describe('Runtime Flag Manipulation (Cypress API)', () => {
    it('should support runtime flag changes via window.featureFlags API', () => {
      // Test the global API exists
      cy.window().should('have.property', 'featureFlags');
      
      cy.window().then((win) => {
        const flags = (win as any).featureFlags;
        
        // Verify API methods exist
        expect(flags).to.have.property('get');
        expect(flags).to.have.property('set');
        expect(flags).to.have.property('toggle');
        
        // Test flag manipulation
        flags.set('SCU_RANKING_V1', false);
        expect(flags.get('SCU_RANKING_V1')).to.be.false;
        
        flags.set('SCU_RANKING_V1', true);
        expect(flags.get('SCU_RANKING_V1')).to.be.true;
      });
    });
  });
});