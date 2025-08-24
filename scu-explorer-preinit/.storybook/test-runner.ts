import type { TestRunnerConfig } from '@storybook/test-runner';
import { checkA11y, injectAxe } from 'axe-playwright';

const config: TestRunnerConfig = {
  setup() {
    // Global setup for test runner
  },
  
  async preVisit(page) {
    // Inject axe accessibility testing
    await injectAxe(page);
  },
  
  async postVisit(page, context) {
    const { id, title } = context;
    
    // Run accessibility tests on each story
    if (!context.parameters?.a11y?.disable) {
      await checkA11y(page, '#storybook-root', {
        detailedReport: true,
        detailedReportOptions: { html: true },
        // Configure rules based on story parameters
        rules: context.parameters?.a11y?.config?.rules || {},
      });
    }

    // Take screenshots for visual regression testing
    await page.screenshot({
      path: `test-results/screenshots/${title.replace(/[^a-z0-9]/gi, '_')}-${id}.png`,
      fullPage: true,
    });

    // Performance check - ensure story renders within reasonable time
    const renderTime = await page.evaluate(() => {
      return window.performance.timing.loadEventEnd - window.performance.timing.navigationStart;
    });

    if (renderTime > 5000) {
      throw new Error(`Story ${title} took ${renderTime}ms to render, exceeding 5s threshold`);
    }

    // Verify no console errors
    const logs = await page.evaluate(() => {
      return JSON.stringify(window.console._logs || []);
    });
    
    if (logs.includes('ERROR') || logs.includes('FATAL')) {
      throw new Error(`Console errors detected in story ${title}: ${logs}`);
    }
  },
  
  tags: {
    // Skip certain stories in CI
    skip: ['skip-ci'],
  },
};

export default config;