import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:8005',
    specPattern: 'e2e/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'e2e/support/e2e.ts',
    video: true,
    videosFolder: 'e2e/videos',
    screenshotsFolder: 'e2e/screenshots',
    screenshotOnRunFailure: true,
    viewportWidth: 1280,
    viewportHeight: 720,
    defaultCommandTimeout: 10000,
    requestTimeout: 15000,
    responseTimeout: 15000,
    retries: {
      runMode: 2,
      openMode: 0
    },
    setupNodeEvents(on, config) {
      // implement node event listeners here
      on('task', {
        log(message) {
          console.log(message);
          return null;
        },
        // Task for checking asset sizes
        checkAssetSize({ filePath, maxSizeKb }) {
          const fs = require('fs');
          const path = require('path');
          
          try {
            const stats = fs.statSync(filePath);
            const sizeKb = stats.size / 1024;
            return {
              path: filePath,
              sizeKb: Math.round(sizeKb),
              maxSizeKb,
              withinLimit: sizeKb <= maxSizeKb
            };
          } catch (error) {
            return {
              path: filePath,
              error: error.message,
              withinLimit: false
            };
          }
        }
      });
    },
  },
  // Component testing configuration for future use
  component: {
    devServer: {
      framework: 'react',
      bundler: 'vite'
    }
  }
});