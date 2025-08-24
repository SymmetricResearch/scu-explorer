/// <reference types="cypress" />

// Custom commands for SCU Explorer testing

Cypress.Commands.add('visitSCUExplorer', () => {
  cy.visit('/');
});

Cypress.Commands.add('fillConfiguration', (config: { cpu?: number; memory?: number; workload?: string }) => {
  if (config.cpu) {
    cy.get('[data-testid="vcpu-slider"], input[type="range"]:first').then($slider => {
      if ($slider.length) {
        cy.wrap($slider).invoke('val', config.cpu).trigger('input').trigger('change');
      }
    });
  }
  
  if (config.memory) {
    cy.get('[data-testid="memory-slider"], input[type="range"]:eq(1)').then($slider => {
      if ($slider.length) {
        cy.wrap($slider).invoke('val', config.memory).trigger('input').trigger('change');
      }
    });
  }
  
  if (config.workload) {
    cy.get('[data-testid="workload-selector"], select').then($select => {
      if ($select.length) {
        cy.wrap($select).select(config.workload);
      }
    });
  }
});

Cypress.Commands.add('selectWorkload', (workload: string) => {
  cy.get('[data-testid="workload-selector"], select').select(workload);
});

Cypress.Commands.add('setGPUCount', (count: number) => {
  cy.get('[data-testid="gpu-count-slider"], input[name="gpu"], input[type="range"]').last().then($slider => {
    if ($slider.length) {
      cy.wrap($slider).invoke('val', count).trigger('input').trigger('change');
    }
  });
});

Cypress.Commands.add('selectTopology', (topology: string) => {
  cy.get('[data-testid="topology-selector"], select[name="topology"]').then($select => {
    if ($select.length) {
      cy.wrap($select).select(topology);
    }
  });
});

Cypress.Commands.add('setInterconnect', (interconnect: 'infiniband' | 'roce' | 'ethernet') => {
  cy.get('[data-testid="interconnect-selector"], select[name="interconnect"]').then($select => {
    if ($select.length) {
      cy.wrap($select).select(interconnect);
    }
  });
});

Cypress.Commands.add('setBandwidthPreset', (preset: string) => {
  cy.get('[data-testid="bandwidth-preset"], select[name="bandwidth"]').then($select => {
    if ($select.length) {
      cy.wrap($select).select(preset);
    }
  });
});

Cypress.Commands.add('setStorageIO', (config: { readBandwidth: number; writeBandwidth: number; iops: number }) => {
  cy.get('[data-testid="storage-read-bw"]').then($input => {
    if ($input.length) {
      cy.wrap($input).clear().type(config.readBandwidth.toString());
    }
  });
  
  cy.get('[data-testid="storage-write-bw"]').then($input => {
    if ($input.length) {
      cy.wrap($input).clear().type(config.writeBandwidth.toString());
    }
  });
  
  cy.get('[data-testid="storage-iops"]').then($input => {
    if ($input.length) {
      cy.wrap($input).clear().type(config.iops.toString());
    }
  });
});

declare global {
  namespace Cypress {
    interface Chainable {
      visitSCUExplorer(): Chainable<void>;
      fillConfiguration(config: { cpu?: number; memory?: number; workload?: string }): Chainable<void>;
      selectWorkload(workload: string): Chainable<void>;
      setGPUCount(count: number): Chainable<void>;
      selectTopology(topology: string): Chainable<void>;
      setInterconnect(interconnect: 'infiniband' | 'roce' | 'ethernet'): Chainable<void>;
      setBandwidthPreset(preset: string): Chainable<void>;
      setStorageIO(config: { readBandwidth: number; writeBandwidth: number; iops: number }): Chainable<void>;
    }
  }
}

export {};