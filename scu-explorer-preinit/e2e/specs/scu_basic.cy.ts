/// <reference types="cypress" />

describe('SCU Basic Functionality', () => {
  beforeEach(() => {
    cy.setupNetworkMonitoring();
    cy.visit('/');
    cy.waitForAppLoad();
    cy.checkConsoleErrors();
  });

  afterEach(() => {
    cy.verifyCriticalErrors();
  });

  describe('Core SCU Calculation Happy Path', () => {
    it('should load homepage and verify sliders exist', () => {
      // Verify page title
      cy.title().should('include', 'SCU Explorer');
      
      // Verify main container is loaded
      cy.get('#root').should('be.visible').and('not.be.empty');
      
      // Verify resource sliders are present
      cy.get('input[type="range"]').should('have.length.at.least', 2);
      
      // Verify vCPU slider
      cy.get('[data-testid="vcpu-slider"], input[type="range"]').first()
        .should('be.visible')
        .and('have.attr', 'type', 'range');
      
      // Verify memory slider
      cy.get('[data-testid="memory-slider"], input[type="range"]').eq(1)
        .should('be.visible')
        .and('have.attr', 'type', 'range');
      
      // Verify initial SCU display exists
      cy.get('[data-testid="scu-display"], [data-testid="effective-scu"]')
        .should('be.visible');
    });

    it('should calculate SCU with vcpu=4 and memory=16', () => {
      // Trigger calculation
      cy.calculateSCU(4, 16);
      
      // Verify API call is made
      cy.waitForApiCall('calculate-scu');
      
      // Verify SCU result is displayed and valid
      cy.checkSCUResult();
      
      // Verify specific calculation details are shown
      cy.get('body').should('contain.text', 'vCPU: 4')
        .and('contain.text', '16');
    });

    it('should verify POST to /v1/calculate-scu occurs on input change', () => {
      // Set up specific API intercept for monitoring
      cy.intercept('POST', '**/v1/calculate-scu').as('scuApiCall');
      
      // Change vCPU value
      cy.get('input[type="range"]').first().invoke('val', 8).trigger('input');
      
      // Wait for debounced API call
      cy.wait('@scuApiCall', { timeout: 5000 });
      
      // Verify the API was called with expected data
      cy.get('@scuApiCall').should((interception) => {
        expect(interception.request.body).to.have.property('vcpu');
      });
    });

    it('should display non-zero effective_scu and calculation components', () => {
      // Perform calculation
      cy.calculateSCU(6, 24, { workload: 'ml_training' });
      
      // Wait for calculation to complete
      cy.waitForApiCall('calculate-scu');
      
      // Verify effective SCU is non-zero
      cy.get('[data-testid="effective-scu"], [data-testid="scu-display"]')
        .should('be.visible')
        .invoke('text')
        .then((text) => {
          const scuValue = parseFloat(text.replace(/[^0-9.]/g, ''));
          expect(scuValue).to.be.greaterThan(0);
          expect(scuValue).to.be.lessThan(100); // Sanity check
        });
      
      // Verify calculation internals are populated
      const expectedComponents = [
        { name: 'Base SCU', patterns: ['Base SCU', 'base_scu', 'Base:'] },
        { name: 'WEM', patterns: ['WEM', 'workload_efficiency', 'Efficiency', 'Multiplier'] },
        { name: 'Scaling Factor', patterns: ['Scaling', 'scaling_factor', 'SF', 'Factor'] }
      ];
      
      expectedComponents.forEach(({ name, patterns }) => {
        cy.get('body').should(($body) => {
          const bodyText = $body.text();
          const found = patterns.some(pattern => bodyText.includes(pattern));
          expect(found, `Should display ${name} component`).to.be.true;
        });
      });
    });

    it('should handle different workload types', () => {
      const workloads = ['general', 'ml_training', 'web_serving', 'data_processing'];
      
      workloads.forEach((workload) => {
        cy.log(`Testing workload: ${workload}`);
        
        // Select workload if dropdown exists
        cy.get('body').then(($body) => {
          if ($body.find('[data-testid="workload-selector"], select').length > 0) {
            cy.get('[data-testid="workload-selector"], select').select(workload);
          }
        });
        
        // Trigger calculation
        cy.calculateSCU(4, 16);
        
        // Verify calculation completes
        cy.checkSCUResult();
      });
    });

    it('should maintain calculation accuracy across multiple runs', () => {
      const testCases = [
        { vcpu: 2, memory: 8, expectedRange: [1, 4] },
        { vcpu: 4, memory: 16, expectedRange: [2, 6] },
        { vcpu: 8, memory: 32, expectedRange: [4, 12] },
        { vcpu: 16, memory: 64, expectedRange: [8, 24] }
      ];
      
      testCases.forEach(({ vcpu, memory, expectedRange }) => {
        cy.log(`Testing vCPU: ${vcpu}, Memory: ${memory}GB`);
        
        cy.calculateSCU(vcpu, memory);
        cy.waitForApiCall('calculate-scu');
        
        // Verify result is within expected range
        cy.get('[data-testid="effective-scu"], [data-testid="scu-display"]')
          .invoke('text')
          .then((text) => {
            const scuValue = parseFloat(text.replace(/[^0-9.]/g, ''));
            expect(scuValue, `SCU for ${vcpu}v/${memory}GB should be in range [${expectedRange[0]}, ${expectedRange[1]}]`)
              .to.be.within(expectedRange[0], expectedRange[1]);
          });
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle API failures gracefully', () => {
      // Intercept API to return error
      cy.intercept('POST', '**/v1/calculate-scu', {
        statusCode: 500,
        body: { error: 'Internal server error' }
      }).as('failedCalculation');
      
      // Trigger calculation
      cy.calculateSCU(4, 16);
      
      // Wait for failed API call
      cy.wait('@failedCalculation');
      
      // Verify error handling (app should not crash)
      cy.get('#root').should('be.visible');
      
      // Check for error message or fallback state
      cy.get('body').should(($body) => {
        const text = $body.text();
        const hasErrorMessage = text.includes('error') || text.includes('unavailable') || text.includes('retry');
        expect(hasErrorMessage, 'Should display error message or maintain stable state').to.be.true;
      });
    });

    it('should handle invalid input values', () => {
      // Test extreme values
      cy.get('input[type="range"]').first().invoke('val', 9999).trigger('input');
      cy.get('input[type="range"]').eq(1).invoke('val', 9999).trigger('input');
      
      // Wait for calculation
      cy.wait(2000);
      
      // Verify app remains stable
      cy.get('#root').should('be.visible');
      cy.checkSCUResult();
    });
  });
});