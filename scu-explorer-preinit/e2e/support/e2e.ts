/// <reference types="cypress" />

// Import commands.js using ES2015 syntax:
import './commands';

// Alternatively you can use CommonJS syntax:
// require('./commands')

// Global hooks and utilities for SCU Explorer e2e tests

// Set up feature flag environment variables
before(() => {
  // Set default feature flags for testing
  const defaultFlags = {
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
  };

  // Override with environment-specific flags if provided
  const envFlags = Cypress.env('FEATURE_FLAGS');
  const featureFlags = { ...defaultFlags, ...envFlags };
  
  Cypress.env('FEATURE_FLAGS', featureFlags);
  
  cy.log('Feature flags configured:', featureFlags);
});

// Global error handling
Cypress.on('uncaught:exception', (err, runnable) => {
  // Don't fail tests on uncaught exceptions from the application
  // Log them for debugging but continue test execution
  cy.log('Uncaught exception:', err.message);
  
  // Return false to prevent the test from failing
  if (err.message.includes('ResizeObserver')) {
    return false;
  }
  
  // Let other exceptions fail the test
  return true;
});

// Command to wait for application to be fully loaded
Cypress.Commands.add('waitForAppLoad', () => {
  // Wait for loading screen to disappear
  cy.get('#loading', { timeout: 15000 }).should('not.exist');
  
  // Wait for main app container
  cy.get('#root').should('be.visible').and('not.be.empty');
  
  // Wait for initial sliders to be present
  cy.get('input[type="range"]', { timeout: 10000 }).should('have.length.at.least', 2);
});

// Command to reset application state
Cypress.Commands.add('resetApp', () => {
  cy.reload();
  cy.waitForAppLoad();
});

// Command to check for console errors
Cypress.Commands.add('checkConsoleErrors', () => {
  cy.window().then((win) => {
    const logs = [];
    const originalLog = win.console.error;
    win.console.error = (...args) => {
      logs.push(args.join(' '));
      originalLog.apply(win.console, args);
    };
    
    // Store logs for later verification
    cy.wrap(logs).as('consoleLogs');
  });
});

// Command to verify no critical console errors
Cypress.Commands.add('verifyCriticalErrors', () => {
  cy.get('@consoleLogs').then((logs: string[]) => {
    const criticalErrors = logs.filter(log => 
      log.includes('CRITICAL') || 
      log.includes('TypeError') || 
      log.includes('ReferenceError')
    );
    
    expect(criticalErrors, 'Should have no critical console errors').to.have.length(0);
  });
});

declare global {
  namespace Cypress {
    interface Chainable {
      waitForAppLoad(): Chainable<void>;
      resetApp(): Chainable<void>;
      checkConsoleErrors(): Chainable<void>;
      verifyCriticalErrors(): Chainable<void>;
    }
  }
}