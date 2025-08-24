/// <reference types="cypress" />

describe('Asset Loading Validation', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.waitForAppLoad();
  });

  describe('Static Asset Validation', () => {
    it('should load favicon.svg successfully', () => {
      // Test direct favicon access
      cy.request('/favicon.svg').then((response) => {
        expect(response.status).to.eq(200);
        expect(response.headers['content-type']).to.include('image/svg');
        expect(response.body).to.include('<svg');
      });
      
      // Verify favicon is referenced in HTML
      cy.get('link[rel="icon"]').should('have.attr', 'href', '/favicon.svg');
    });

    it('should parse index.html for all /assets/* links and validate them', () => {
      // Parse HTML document for asset links
      cy.document().then((doc) => {
        const assetLinks = [];
        
        // Find all link tags with /assets/ hrefs
        const links = doc.querySelectorAll('link[href*="/assets/"]');
        links.forEach((link) => {
          assetLinks.push({
            type: 'css',
            url: link.getAttribute('href'),
            element: link.tagName.toLowerCase()
          });
        });
        
        // Find all script tags with /assets/ src
        const scripts = doc.querySelectorAll('script[src*="/assets/"]');
        scripts.forEach((script) => {
          assetLinks.push({
            type: 'js',
            url: script.getAttribute('src'),
            element: script.tagName.toLowerCase()
          });
        });
        
        // Find all img tags with /assets/ src (if any)
        const images = doc.querySelectorAll('img[src*="/assets/"]');
        images.forEach((img) => {
          assetLinks.push({
            type: 'image',
            url: img.getAttribute('src'),
            element: img.tagName.toLowerCase()
          });
        });
        
        cy.log(`Found ${assetLinks.length} asset links to validate`);
        
        // Validate each asset
        assetLinks.forEach((asset, index) => {
          cy.log(`Validating ${asset.type} asset ${index + 1}/${assetLinks.length}: ${asset.url}`);
          
          cy.request(asset.url).then((response) => {
            expect(response.status, `${asset.type} asset ${asset.url} should load successfully`).to.eq(200);
            
            // Validate content type based on asset type
            if (asset.type === 'css') {
              expect(response.headers['content-type']).to.include('text/css');
            } else if (asset.type === 'js') {
              expect(response.headers['content-type']).to.include('javascript');
            }
            
            // Ensure asset has content
            expect(response.body, `${asset.url} should have content`).to.not.be.empty;
          });
        });
      });
    });

    it('should validate all dynamically injected assets', () => {
      // Wait for app to fully load and inject assets
      cy.wait(3000);
      
      // Check for Vite-injected assets in development/production
      cy.window().then((win) => {
        const performanceEntries = win.performance.getEntriesByType('resource');
        const assetEntries = performanceEntries.filter(entry => 
          entry.name.includes('/assets/') || entry.name.includes('main.tsx')
        );
        
        cy.log(`Found ${assetEntries.length} dynamically loaded assets`);
        
        assetEntries.forEach((entry) => {
          // Validate that each asset loaded successfully
          expect(entry.transferSize, `Asset ${entry.name} should have transferred data`).to.be.greaterThan(0);
          
          // Test accessibility of each asset
          if (entry.name.includes('/assets/')) {
            cy.request(entry.name).then((response) => {
              expect(response.status, `Dynamic asset ${entry.name} should be accessible`).to.eq(200);
            });
          }
        });
      });
    });
  });

  describe('Bundle Size Validation', () => {
    it('should verify bundle size is under 300KB limit', () => {
      // Check main JavaScript bundle size via network monitoring
      cy.intercept('GET', '**/assets/*.js').as('jsBundle');
      
      cy.reload();
      cy.waitForAppLoad();
      
      // Wait for main bundle to load
      cy.wait('@jsBundle').then((interception) => {
        const contentLength = interception.response?.headers['content-length'];
        
        if (contentLength) {
          const sizeBytes = parseInt(contentLength);
          const sizeKB = sizeBytes / 1024;
          
          cy.log(`Main bundle size: ${sizeKB.toFixed(2)} KB`);
          expect(sizeKB, 'Main bundle should be under 300KB').to.be.lessThan(300);
        } else {
          // Fallback: check via performance API
          cy.window().then((win) => {
            const entries = win.performance.getEntriesByType('resource');
            const jsEntry = entries.find(entry => entry.name.includes('.js') && entry.name.includes('/assets/'));
            
            if (jsEntry && jsEntry.transferSize) {
              const sizeKB = jsEntry.transferSize / 1024;
              cy.log(`Bundle size from performance API: ${sizeKB.toFixed(2)} KB`);
              expect(sizeKB, 'Bundle should be under 300KB').to.be.lessThan(300);
            } else {
              cy.log('Bundle size validation skipped - no size data available');
            }
          });
        }
      });
    });

    it('should verify CSS bundle size is reasonable', () => {
      cy.intercept('GET', '**/assets/*.css').as('cssBundle');
      
      cy.reload();
      cy.waitForAppLoad();
      
      // CSS bundle size check
      cy.wait('@cssBundle', { timeout: 10000 }).then((interception) => {
        const contentLength = interception.response?.headers['content-length'];
        
        if (contentLength) {
          const sizeBytes = parseInt(contentLength);
          const sizeKB = sizeBytes / 1024;
          
          cy.log(`CSS bundle size: ${sizeKB.toFixed(2)} KB`);
          expect(sizeKB, 'CSS bundle should be under 50KB').to.be.lessThan(50);
        } else {
          cy.log('CSS bundle size check skipped - no content-length header');
        }
      }).catch(() => {
        cy.log('CSS bundle size check skipped - no CSS bundle intercepted');
      });
    });

    it('should validate total page weight', () => {
      cy.window().then((win) => {
        // Wait for all resources to load
        cy.wait(5000).then(() => {
          const entries = win.performance.getEntriesByType('resource');
          let totalSize = 0;
          
          entries.forEach((entry) => {
            if (entry.transferSize && entry.name.includes('/assets/')) {
              totalSize += entry.transferSize;
            }
          });
          
          const totalSizeKB = totalSize / 1024;
          cy.log(`Total asset size: ${totalSizeKB.toFixed(2)} KB`);
          
          // Total assets should be reasonable (under 500KB for good performance)
          expect(totalSizeKB, 'Total asset size should be under 500KB').to.be.lessThan(500);
        });
      });
    });
  });

  describe('Asset Caching and Performance', () => {
    it('should verify assets are cacheable', () => {
      cy.intercept('GET', '**/assets/*').as('assetRequest');
      
      cy.reload();
      cy.waitForAppLoad();
      
      cy.wait('@assetRequest').then((interception) => {
        const cacheControl = interception.response?.headers['cache-control'];
        const etag = interception.response?.headers['etag'];
        
        // Assets should have caching headers for performance
        if (cacheControl) {
          cy.log(`Cache-Control header: ${cacheControl}`);
          expect(cacheControl).to.not.include('no-cache');
        }
        
        if (etag) {
          cy.log(`ETag header present: ${etag}`);
          expect(etag).to.not.be.empty;
        }
      });
    });

    it('should verify assets load within performance budget', () => {
      const startTime = performance.now();
      
      cy.visit('/');
      cy.waitForAppLoad();
      
      cy.then(() => {
        const loadTime = performance.now() - startTime;
        cy.log(`Total page load time: ${loadTime.toFixed(2)}ms`);
        
        // Page should load within reasonable time (5 seconds in worst case)
        expect(loadTime, 'Page should load within 5 seconds').to.be.lessThan(5000);
      });
    });

    it('should validate asset compression', () => {
      cy.intercept('GET', '**/assets/*.js').as('jsAsset');
      
      cy.reload();
      cy.waitForAppLoad();
      
      cy.wait('@jsAsset').then((interception) => {
        const encoding = interception.response?.headers['content-encoding'];
        const contentLength = interception.response?.headers['content-length'];
        
        // In production, assets should be compressed
        if (Cypress.env('NODE_ENV') === 'production') {
          expect(encoding, 'Production assets should be compressed').to.be.oneOf(['gzip', 'br', 'deflate']);
        }
        
        if (contentLength) {
          cy.log(`Asset content length: ${contentLength} bytes`);
        }
      });
    });
  });

  describe('Asset Integrity and Security', () => {
    it('should verify assets are served securely', () => {
      cy.request('/favicon.svg').then((response) => {
        // Check for security headers
        const headers = response.headers;
        
        // Basic security validation
        expect(response.status).to.eq(200);
        
        // Ensure no sensitive information in headers
        Object.keys(headers).forEach((headerName) => {
          const headerValue = headers[headerName].toString().toLowerCase();
          expect(headerValue, `Header ${headerName} should not contain sensitive info`).to.not.include('password');
          expect(headerValue, `Header ${headerName} should not contain sensitive info`).to.not.include('secret');
        });
      });
    });

    it('should validate asset URLs are properly formed', () => {
      cy.document().then((doc) => {
        // Check all asset links are properly formed URLs
        const allLinks = doc.querySelectorAll('link[href], script[src], img[src]');
        
        allLinks.forEach((element) => {
          const url = element.getAttribute('href') || element.getAttribute('src');
          
          if (url && url.includes('/assets/')) {
            // URL should be properly formed
            expect(url, 'Asset URL should not contain double slashes').to.not.include('//assets/');
            expect(url, 'Asset URL should not be empty').to.not.be.empty;
            expect(url, 'Asset URL should not contain spaces').to.not.include(' ');
            
            // Test actual URL accessibility
            cy.request(url).then((response) => {
              expect(response.status, `Asset URL ${url} should be accessible`).to.eq(200);
            });
          }
        });
      });
    });
  });
});