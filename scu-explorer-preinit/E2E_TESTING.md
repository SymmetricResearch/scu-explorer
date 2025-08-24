# E2E Testing Documentation

## Overview

This document provides comprehensive guidance for end-to-end testing of SCU Explorer using Cypress. The testing infrastructure covers core functionality, feature flag matrices, asset validation, and accessibility testing.

## Table of Contents

1. [Local Development Setup](#local-development-setup)
2. [Test Structure](#test-structure)
3. [Running Tests](#running-tests)
4. [Writing Tests](#writing-tests)
5. [CI/CD Integration](#cicd-integration)
6. [Debugging](#debugging)
7. [Performance Optimization](#performance-optimization)

## Local Development Setup

### Prerequisites

- Node.js 18+ 
- Python 3.11+
- Chrome or Firefox browser

### Installation

```bash
# Install Node.js dependencies
npm ci

# Install Python dependencies for API server
pip install -r requirements.txt

# Install Cypress (if not already installed)
npx cypress install
```

### Configuration

The e2e testing setup uses the following configuration files:

- `cypress.config.ts` - Main Cypress configuration
- `e2e/support/e2e.ts` - Global hooks and utilities
- `e2e/support/commands.ts` - Custom commands
- `e2e/support/index.d.ts` - TypeScript definitions

### Environment Setup

Create environment configuration for different testing scenarios:

```bash
# Development testing
export CYPRESS_baseUrl=http://localhost:5173
export CYPRESS_API_BASE_URL=http://localhost:8005

# Production testing
export CYPRESS_baseUrl=http://localhost:4173
export CYPRESS_API_BASE_URL=http://localhost:8005
```

## Test Structure

### Directory Layout

```
e2e/
├── fixtures/           # Test data and mock responses
│   ├── scu-calculation-response.json
│   ├── health-response.json
│   ├── price-index-response.json
│   ├── sf-params-response.json
│   └── wem-coeffs-response.json
├── specs/             # Test specifications
│   ├── scu_basic.cy.ts        # Core SCU calculation tests
│   ├── flags_matrix.cy.ts     # Feature flag matrix tests
│   ├── assets_ok.cy.ts        # Asset loading validation
│   └── accessibility.cy.ts    # Accessibility tests
├── support/           # Support files
│   ├── commands.ts    # Custom Cypress commands
│   ├── e2e.ts        # Global hooks and setup
│   └── index.d.ts    # TypeScript definitions
├── screenshots/       # Test failure screenshots
└── videos/           # Test execution videos
```

### Test Categories

#### 1. Core Functionality Tests (`scu_basic.cy.ts`)

Tests the fundamental SCU calculation workflow:
- Homepage loading and UI elements
- Slider interactions and value changes
- API calls and response handling
- Calculation accuracy and consistency
- Error handling scenarios

#### 2. Feature Flags Matrix Tests (`flags_matrix.cy.ts`)

Tests 3 different feature flag configurations:
- **All Flags OFF**: Default configuration
- **SCU_RANKING_V1 ON**: Enables ranking features
- **TELEMETRY_ENABLED ON**: Enables telemetry and monitoring

#### 3. Asset Validation Tests (`assets_ok.cy.ts`)

Validates static and dynamic assets:
- Favicon loading
- CSS and JavaScript bundle loading
- Bundle size constraints (< 300KB JS, < 50KB CSS)
- Asset caching and compression
- Security and integrity checks

#### 4. Accessibility Tests (`accessibility.cy.ts`)

Comprehensive a11y testing using cypress-axe:
- WCAG compliance checks
- Keyboard navigation support
- Screen reader compatibility
- Color contrast validation
- Focus management
- ARIA label verification

## Running Tests

### Interactive Mode (Development)

```bash
# Open Cypress Test Runner
npm run e2e

# Run specific test suites
npm run e2e:basic     # Core functionality tests
npm run e2e:flags     # Feature flag tests
npm run e2e:assets    # Asset validation tests
npm run e2e:a11y      # Accessibility tests
```

### Headless Mode (CI/Production)

```bash
# Run all tests headless
npm run e2e:all

# Run against development server
npm run test:e2e:local

# Run against production build
npm run test:e2e:prod

# Full integration test (build + serve + test)
npm run test:integration
```

### Feature Flag Testing

Set feature flags for specific test scenarios:

```bash
# Test with SCU ranking enabled
CYPRESS_FEATURE_FLAGS='{"SCU_RANKING_V1": true}' npm run e2e:flags

# Test with telemetry enabled
CYPRESS_FEATURE_FLAGS='{"TELEMETRY_ENABLED": true}' npm run e2e:flags
```

## Writing Tests

### Custom Commands

The testing infrastructure provides several custom commands:

#### Application Commands
```typescript
// Wait for app to fully load
cy.waitForAppLoad();

// Reset app to initial state
cy.resetApp();

// Setup network monitoring
cy.setupNetworkMonitoring();
```

#### SCU Testing Commands
```typescript
// Trigger SCU calculation
cy.calculateSCU(4, 16, { workload: 'ml_training' });

// Wait for API call
cy.waitForApiCall('calculate-scu');

// Validate calculation results
cy.checkSCUResult();
```

#### Asset Validation Commands
```typescript
// Validate all assets load
cy.validateAssets();

// Check bundle size constraints
cy.checkBundleSize();
```

#### Feature Flag Commands
```typescript
// Check feature flag specific elements
cy.checkFeatureFlags({
  TELEMETRY_ENABLED: true,
  SCU_RANKING_V1: false
});
```

#### Accessibility Commands
```typescript
// Inject axe-core
cy.injectAxe();

// Check accessibility
cy.checkA11y();

// Test keyboard navigation
cy.focused().tab();
```

### Test Writing Guidelines

#### 1. Structure Tests Logically

```typescript
describe('Feature Name', () => {
  beforeEach(() => {
    cy.setupNetworkMonitoring();
    cy.visit('/');
    cy.waitForAppLoad();
  });

  describe('Happy Path Scenarios', () => {
    it('should handle basic workflow', () => {
      // Test implementation
    });
  });

  describe('Error Scenarios', () => {
    it('should handle API failures', () => {
      // Test implementation
    });
  });
});
```

#### 2. Use Data-testid Attributes

Prefer data-testid attributes over CSS selectors:

```typescript
// Good
cy.get('[data-testid="vcpu-slider"]');

// Fallback
cy.get('input[type="range"]').first();
```

#### 3. Mock External Dependencies

```typescript
beforeEach(() => {
  cy.intercept('POST', '**/v1/calculate-scu', { 
    fixture: 'scu-calculation-response.json' 
  }).as('calculateSCU');
});
```

#### 4. Verify State Changes

```typescript
cy.calculateSCU(4, 16);
cy.waitForApiCall('calculate-scu');
cy.checkSCUResult();

// Verify specific values
cy.get('[data-testid="effective-scu"]')
  .should('be.visible')
  .and('contain.text', '2.45');
```

#### 5. Handle Async Operations

```typescript
// Wait for calculations to complete
cy.calculateSCU(4, 16);
cy.wait(1500); // Allow for debounced calculations

// Wait for specific API calls
cy.waitForApiCall('calculate-scu', { timeout: 10000 });
```

### Best Practices

#### Reliability
- Use `data-testid` attributes instead of brittle CSS selectors
- Add explicit waits for async operations
- Handle race conditions with proper waiting strategies
- Use retry logic for flaky assertions

#### Maintainability
- Extract common workflows into custom commands
- Use page object pattern for complex interactions
- Keep tests focused and independent
- Avoid hard-coded delays when possible

#### Performance
- Mock external API calls to ensure consistent test performance
- Use `cy.intercept()` to control network behavior
- Minimize test execution time with focused assertions
- Clean up resources after tests

## CI/CD Integration

### GitHub Actions Workflow

The `.github/workflows/e2e-tests.yml` workflow:

1. **Matrix Strategy**: Tests 3 feature flag configurations in parallel
2. **Environment Setup**: Builds frontend and starts API server
3. **Test Execution**: Runs all test specs with proper timeouts
4. **Artifact Collection**: Captures screenshots, videos, and JUnit reports
5. **Results Aggregation**: Consolidates results across matrix combinations

### Performance Budget

The CI pipeline enforces the following constraints:
- **Total Runtime**: < 3 minutes
- **JavaScript Bundle**: < 300KB
- **CSS Bundle**: < 50KB
- **Test Success Rate**: > 95%

### Monitoring and Alerts

- JUnit XML reports for test result tracking
- Video recordings for failed test analysis
- Screenshot capture on test failures
- Bundle size validation and alerting

## Debugging

### Local Debugging

#### 1. Interactive Test Runner
```bash
npm run e2e
```
Use the Cypress Test Runner to step through tests interactively.

#### 2. Debug Mode
```bash
# Enable debug logs
DEBUG=cypress:* npm run e2e:run

# Increase timeouts for debugging
CYPRESS_defaultCommandTimeout=30000 npm run e2e:run
```

#### 3. Browser DevTools
- Set `debugger` statements in test code
- Use browser developer tools during test execution
- Inspect DOM state and network requests

### Failed Test Analysis

#### 1. Screenshots and Videos
Failed tests automatically capture:
- Screenshots at point of failure
- Video recordings of entire test execution
- Network request logs

#### 2. Console Logs
```typescript
cy.checkConsoleErrors(); // Start monitoring
// ... test actions ...
cy.verifyCriticalErrors(); // Check for issues
```

#### 3. Network Analysis
```typescript
cy.setupNetworkMonitoring();
// View intercepted requests in Cypress runner
```

### Common Issues and Solutions

#### 1. Timing Issues
```typescript
// Problem: Element not found
cy.get('[data-testid="scu-display"]').should('exist');

// Solution: Wait for app to load
cy.waitForAppLoad();
cy.get('[data-testid="scu-display"]').should('be.visible');
```

#### 2. API Response Issues
```typescript
// Problem: Real API calls causing issues
// Solution: Mock responses
cy.intercept('POST', '**/calculate-scu', {
  fixture: 'scu-calculation-response.json'
});
```

#### 3. Feature Flag Issues
```typescript
// Problem: Feature flags not applying
// Solution: Set environment properly
Cypress.env('FEATURE_FLAGS', {
  TELEMETRY_ENABLED: true
});
```

#### 4. Asset Loading Issues
```typescript
// Problem: Assets fail to load in CI
// Solution: Add proper waits
cy.validateAssets();
cy.wait(2000); // Allow assets to load
```

## Performance Optimization

### Test Execution Speed

#### 1. Parallel Execution
- Use GitHub Actions matrix strategy for parallel test runs
- Run different test categories simultaneously
- Distribute tests across multiple runners

#### 2. Smart Test Selection
```bash
# Run only changed test files
npm run e2e:basic  # Instead of full suite during development
```

#### 3. Efficient Selectors
```typescript
// Fast: Direct data-testid selector
cy.get('[data-testid="vcpu-slider"]');

// Slow: Complex CSS selector
cy.get('div.slider-container input[type="range"]:first-child');
```

#### 4. Resource Management
```typescript
// Clean up after tests
afterEach(() => {
  cy.clearCookies();
  cy.clearLocalStorage();
});
```

### CI Pipeline Optimization

#### 1. Caching Strategy
- Cache Node.js dependencies
- Cache Python dependencies
- Cache Cypress binary

#### 2. Resource Allocation
- Use appropriate runner sizes
- Optimize build parallelization
- Implement proper cleanup

#### 3. Failure Recovery
- Implement retry logic for flaky tests
- Use proper timeout values
- Handle network issues gracefully

## Troubleshooting Guide

### Common Error Patterns

#### 1. "Element not found" Errors
```typescript
// Add explicit waits
cy.waitForAppLoad();
cy.get('[data-testid="element"]', { timeout: 10000 });
```

#### 2. Network Request Failures
```typescript
// Mock unreliable endpoints
cy.intercept('POST', '**/api/endpoint', {
  statusCode: 200,
  fixture: 'mock-response.json'
});
```

#### 3. Timing Race Conditions
```typescript
// Use proper waiting strategies
cy.calculateSCU(4, 16);
cy.wait(1500); // Allow debounced calculations
cy.waitForApiCall('calculate-scu');
```

#### 4. Feature Flag Issues
```typescript
// Verify flag configuration
cy.then(() => {
  const flags = Cypress.env('FEATURE_FLAGS');
  expect(flags.TELEMETRY_ENABLED).to.be.true;
});
```

### Environment-Specific Issues

#### Development Environment
- Ensure API server is running on correct port
- Check feature flag configuration files
- Verify asset serving setup

#### CI Environment
- Check GitHub Actions secrets
- Verify environment variable configuration
- Ensure proper service startup order

#### Production Testing
- Validate production build artifacts
- Check asset optimization settings
- Verify API endpoint configurations

---

## Quick Reference

### Essential Commands
```bash
# Start testing
npm run e2e

# Run all tests headless
npm run e2e:all

# Run specific test suite
npm run e2e:basic
npm run e2e:flags
npm run e2e:assets
npm run e2e:a11y

# Full integration test
npm run test:integration
```

### Key Files
- `cypress.config.ts` - Main configuration
- `e2e/support/commands.ts` - Custom commands
- `e2e/support/e2e.ts` - Global setup
- `e2e/specs/` - Test specifications
- `.github/workflows/e2e-tests.yml` - CI workflow

### Support Resources
- [Cypress Documentation](https://docs.cypress.io/)
- [cypress-axe Documentation](https://github.com/component-driven/cypress-axe)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)