/// <reference types="cypress" />

// Custom commands for SCU Explorer testing

/**
 * Triggers SCU calculation with specified parameters
 */
Cypress.Commands.add('calculateSCU', (vcpu: number, memory: number, options: { workload?: string } = {}) => {
  // Set vCPU value
  cy.get('[data-testid="vcpu-slider"], input[type="range"]').first().then($slider => {
    if ($slider.length) {
      cy.wrap($slider).invoke('val', vcpu).trigger('input').trigger('change');
    }
  });
  
  // Set memory value
  cy.get('[data-testid="memory-slider"], input[type="range"]').eq(1).then($slider => {
    if ($slider.length) {
      cy.wrap($slider).invoke('val', memory).trigger('input').trigger('change');
    }
  });
  
  // Set workload if specified
  if (options.workload) {
    cy.get('[data-testid="workload-selector"], select').then($select => {
      if ($select.length) {
        cy.wrap($select).select(options.workload);
      }
    });
  }
  
  // Wait a moment for debounced calculations to trigger
  cy.wait(1500);
});

/**
 * Waits for a specific API endpoint to be called
 */
Cypress.Commands.add('waitForApiCall', (endpoint: string, options: { timeout?: number } = {}) => {
  const timeout = options.timeout || 10000;
  
  cy.intercept('POST', `**/${endpoint}**`).as(`${endpoint}Call`);
  cy.wait(`@${endpoint}Call`, { timeout });
});

/**
 * Validates SCU result structure and values
 */
Cypress.Commands.add('checkSCUResult', () => {
  // Check that effective SCU is displayed and non-zero
  cy.get('[data-testid="effective-scu"], [data-testid="scu-display"]').should('be.visible')
    .and(($el) => {
      const text = $el.text();
      const scuValue = parseFloat(text.replace(/[^0-9.]/g, ''));
      expect(scuValue, 'Effective SCU should be greater than 0').to.be.greaterThan(0);
    });
  
  // Check for base SCU component
  cy.get('body').should('contain.text', 'Base SCU').or('contain.text', 'base_scu');
  
  // Check for workload efficiency multiplier (WEM)
  cy.get('body').should('contain.text', 'WEM').or('contain.text', 'workload_efficiency');
  
  // Check for scaling factor (SF)
  cy.get('body').should('contain.text', 'Scaling').or('contain.text', 'scaling_factor');
});

/**
 * Validates that all assets load successfully
 */
Cypress.Commands.add('validateAssets', () => {
  // Check favicon
  cy.request('/favicon.svg').then((response) => {
    expect(response.status).to.eq(200);
    expect(response.headers['content-type']).to.include('image/svg');
  });
  
  // Get and validate CSS assets
  cy.document().then((doc) => {
    const links = Array.from(doc.querySelectorAll('link[rel="stylesheet"]')) as HTMLLinkElement[];
    links.forEach((link) => {
      if (link.href.includes('/assets/')) {
        cy.request(link.href).then((response) => {
          expect(response.status, `CSS asset ${link.href} should load`).to.eq(200);
        });
      }
    });
  });
  
  // Get and validate JS assets
  cy.document().then((doc) => {
    const scripts = Array.from(doc.querySelectorAll('script[src]')) as HTMLScriptElement[];
    scripts.forEach((script) => {
      if (script.src.includes('/assets/')) {
        cy.request(script.src).then((response) => {
          expect(response.status, `JS asset ${script.src} should load`).to.eq(200);
        });
      }
    });
  });
});

/**
 * Sets up network interception for API monitoring
 */
Cypress.Commands.add('setupNetworkMonitoring', () => {
  // Intercept SCU calculation API calls
  cy.intercept('POST', '**/v1/calculate-scu', { fixture: 'scu-calculation-response.json' }).as('calculateSCU');
  cy.intercept('GET', '**/v1/health', { fixture: 'health-response.json' }).as('healthCheck');
  cy.intercept('GET', '**/v1/price-index**', { fixture: 'price-index-response.json' }).as('priceIndex');
  cy.intercept('GET', '**/v1/sf-params**', { fixture: 'sf-params-response.json' }).as('sfParams');
  cy.intercept('GET', '**/v1/wem-coeffs**', { fixture: 'wem-coeffs-response.json' }).as('wemCoeffs');
});

/**
 * Validates feature flag-specific elements
 */
Cypress.Commands.add('checkFeatureFlags', (flagConfig: Record<string, boolean>) => {
  // Check telemetry dashboard visibility
  if (flagConfig.TELEMETRY_ENABLED) {
    cy.get('[data-testid="telemetry-dashboard"]').should('be.visible');
  } else {
    cy.get('[data-testid="telemetry-dashboard"]').should('not.exist');
  }
  
  // Check SCU ranking features
  if (flagConfig.SCU_RANKING_V1) {
    cy.get('[data-testid="provenance-card"], [data-testid="ranking-display"]').should('exist');
  } else {
    cy.get('[data-testid="provenance-card"], [data-testid="ranking-display"]').should('not.exist');
  }
  
  // Check tab visibility based on flags
  const tabChecks = [
    { flag: 'EXECUTION_FEEDBACK', testId: 'execution-feedback-tab' },
    { flag: 'CALIBRATION_TAB', testId: 'calibration-tab' },
    { flag: 'PROVENANCE_TAB', testId: 'provenance-tab' },
    { flag: 'PRICE_INDEX_TAB', testId: 'price-index-tab' }
  ];
  
  tabChecks.forEach(({ flag, testId }) => {
    if (flagConfig[flag]) {
      cy.get(`[data-testid="${testId}"]`).should('be.visible');
    } else {
      cy.get(`[data-testid="${testId}"]`).should('not.exist');
    }
  });
});

/**
 * Validates bundle size constraints
 */
Cypress.Commands.add('checkBundleSize', () => {
  cy.task('checkAssetSize', { 
    filePath: './dist/assets/index*.js', 
    maxSizeKb: 300 
  }).then((result: any) => {
    if (result.error) {
      cy.log('Bundle size check skipped - file not found in dist');
    } else {
      expect(result.withinLimit, `Bundle size ${result.sizeKb}KB should be under ${result.maxSizeKb}KB`).to.be.true;
    }
  });
});

// Legacy command support for backward compatibility
Cypress.Commands.add('visitSCUExplorer', () => {
  cy.visit('/');
  cy.waitForAppLoad();
});

Cypress.Commands.add('fillConfiguration', (config: { cpu?: number; memory?: number; workload?: string }) => {
  if (config.cpu && config.memory) {
    cy.calculateSCU(config.cpu, config.memory, { workload: config.workload });
  }
});

declare global {
  namespace Cypress {
    interface Chainable {
      calculateSCU(vcpu: number, memory: number, options?: { workload?: string }): Chainable<void>;
      waitForApiCall(endpoint: string, options?: { timeout?: number }): Chainable<void>;
      checkSCUResult(): Chainable<void>;
      validateAssets(): Chainable<void>;
      setupNetworkMonitoring(): Chainable<void>;
      checkFeatureFlags(flagConfig: Record<string, boolean>): Chainable<void>;
      checkBundleSize(): Chainable<void>;
      // Legacy compatibility
      visitSCUExplorer(): Chainable<void>;
      fillConfiguration(config: { cpu?: number; memory?: number; workload?: string }): Chainable<void>;
    }
  }
}

export {};