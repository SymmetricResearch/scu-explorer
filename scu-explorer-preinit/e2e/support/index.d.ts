/// <reference types="cypress" />

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Waits for the SCU Explorer application to fully load
       * @example cy.waitForAppLoad()
       */
      waitForAppLoad(): Chainable<void>;

      /**
       * Resets the application to initial state
       * @example cy.resetApp()
       */
      resetApp(): Chainable<void>;

      /**
       * Triggers SCU calculation with specified vCPU and memory
       * @param vcpu - Number of virtual CPUs (1-96)
       * @param memory - Memory in GB (1-768)
       * @param options - Additional options like workload type
       * @example cy.calculateSCU(4, 16, { workload: 'ml_training' })
       */
      calculateSCU(vcpu: number, memory: number, options?: { workload?: string }): Chainable<void>;

      /**
       * Waits for a specific API endpoint to be called
       * @param endpoint - API endpoint name (e.g., 'calculate-scu')
       * @param options - Options including timeout
       * @example cy.waitForApiCall('calculate-scu', { timeout: 5000 })
       */
      waitForApiCall(endpoint: string, options?: { timeout?: number }): Chainable<void>;

      /**
       * Validates SCU calculation result structure and values
       * @example cy.checkSCUResult()
       */
      checkSCUResult(): Chainable<void>;

      /**
       * Validates that all application assets load successfully
       * @example cy.validateAssets()
       */
      validateAssets(): Chainable<void>;

      /**
       * Sets up network interception for API monitoring
       * @example cy.setupNetworkMonitoring()
       */
      setupNetworkMonitoring(): Chainable<void>;

      /**
       * Validates feature flag-specific elements
       * @param flagConfig - Object mapping feature flag names to boolean values
       * @example cy.checkFeatureFlags({ TELEMETRY_ENABLED: true, SCU_RANKING_V1: false })
       */
      checkFeatureFlags(flagConfig: Record<string, boolean>): Chainable<void>;

      /**
       * Validates bundle size constraints
       * @example cy.checkBundleSize()
       */
      checkBundleSize(): Chainable<void>;

      /**
       * Starts monitoring console errors
       * @example cy.checkConsoleErrors()
       */
      checkConsoleErrors(): Chainable<void>;

      /**
       * Verifies no critical console errors occurred
       * @example cy.verifyCriticalErrors()
       */
      verifyCriticalErrors(): Chainable<void>;

      /**
       * Injects axe-core for accessibility testing
       * @example cy.injectAxe()
       */
      injectAxe(): Chainable<void>;

      /**
       * Runs accessibility checks using axe-core
       * @param context - Context to check (optional)
       * @param options - Axe options (optional)
       * @param violationCallback - Callback for handling violations (optional)
       * @example cy.checkA11y()
       */
      checkA11y(
        context?: string | object,
        options?: object,
        violationCallback?: (violations: any[]) => void
      ): Chainable<void>;

      /**
       * Tabs to next focusable element
       * @param options - Options including shift for backward navigation
       * @example cy.focused().tab({ shift: true })
       */
      tab(options?: { shift?: boolean }): Chainable<JQuery<HTMLElement>>;

      // Legacy compatibility commands
      /**
       * @deprecated Use cy.visit('/') and cy.waitForAppLoad() instead
       */
      visitSCUExplorer(): Chainable<void>;

      /**
       * @deprecated Use cy.calculateSCU() instead
       */
      fillConfiguration(config: { cpu?: number; memory?: number; workload?: string }): Chainable<void>;
    }
  }
}

// Task definitions for cypress.config.ts
declare namespace Cypress {
  interface Tasks {
    /**
     * Checks the size of an asset file
     * @param options - File path and maximum size in KB
     * @returns Asset size information
     */
    checkAssetSize(options: { filePath: string; maxSizeKb: number }): {
      path: string;
      sizeKb: number;
      maxSizeKb: number;
      withinLimit: boolean;
      error?: string;
    };

    /**
     * Logs a message to the console
     * @param message - Message to log
     */
    log(message: string): null;
  }
}

export {};