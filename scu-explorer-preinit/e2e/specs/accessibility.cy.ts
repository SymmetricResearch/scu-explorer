/// <reference types="cypress" />

describe('Accessibility Testing', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.waitForAppLoad();
    cy.injectAxe(); // Inject axe-core for accessibility testing
  });

  describe('Basic A11y with cypress-axe', () => {
    it('should have no detectable a11y violations on main page', () => {
      // Check for accessibility violations using axe
      cy.checkA11y(null, {
        rules: {
          // Configure specific rules
          'color-contrast': { enabled: true },
          'keyboard-navigation': { enabled: true },
          'focus-management': { enabled: true },
          'aria-labels': { enabled: true }
        }
      }, (violations) => {
        // Custom violation handler
        violations.forEach((violation) => {
          cy.log(`A11y violation: ${violation.id} - ${violation.description}`);
          violation.nodes.forEach((node) => {
            cy.log(`Element: ${node.target.join(', ')}`);
          });
        });
      });
    });

    it('should have proper ARIA labels on interactive elements', () => {
      // Check sliders have proper labels
      cy.get('input[type="range"]').each(($slider) => {
        cy.wrap($slider).should('satisfy', ($el) => {
          return $el.attr('aria-label') || $el.attr('aria-labelledby') || $el.prev('label').length > 0;
        });
      });
      
      // Check buttons have accessible names
      cy.get('button').each(($button) => {
        cy.wrap($button).should('satisfy', ($el) => {
          const hasText = $el.text().trim().length > 0;
          const hasAriaLabel = !!$el.attr('aria-label');
          const hasAriaLabelledby = !!$el.attr('aria-labelledby');
          const hasTitle = !!$el.attr('title');
          
          return hasText || hasAriaLabel || hasAriaLabelledby || hasTitle;
        });
      });
      
      // Check form controls have labels
      cy.get('select, input:not([type="range"])').each(($control) => {
        cy.wrap($control).should('satisfy', ($el) => {
          return $el.attr('aria-label') || $el.attr('aria-labelledby') || $el.prev('label').length > 0;
        });
      });
    });

    it('should support keyboard navigation', () => {
      // Test tab navigation through interactive elements
      cy.get('body').focus();
      
      // Tab through focusable elements
      const focusableSelectors = [
        'input[type="range"]',
        'select',
        'button:not([disabled])',
        'a[href]',
        '[tabindex]:not([tabindex="-1"])'
      ].join(', ');
      
      cy.get(focusableSelectors).then(($elements) => {
        if ($elements.length > 0) {
          // Test forward navigation
          for (let i = 0; i < Math.min($elements.length, 5); i++) {
            cy.focused().tab();
            cy.focused().should('be.visible');
          }
          
          // Test backward navigation
          cy.focused().tab({ shift: true });
          cy.focused().should('be.visible');
        }
      });
    });

    it('should have proper heading hierarchy', () => {
      // Check heading structure
      cy.get('h1, h2, h3, h4, h5, h6').then(($headings) => {
        if ($headings.length > 0) {
          // Should have at least one h1
          cy.get('h1').should('exist');
          
          // Check heading levels don't skip
          const headingLevels = [];
          $headings.each((index, heading) => {
            headingLevels.push(parseInt(heading.tagName.charAt(1)));
          });
          
          // Verify logical heading progression
          for (let i = 1; i < headingLevels.length; i++) {
            const current = headingLevels[i];
            const previous = headingLevels[i - 1];
            
            // Heading level shouldn't increase by more than 1
            if (current > previous) {
              expect(current - previous, 'Heading levels should not skip').to.be.lessThanOrEqual(1);
            }
          }
        }
      });
    });

    it('should have sufficient color contrast', () => {
      // Test specific elements for color contrast
      const elementsToTest = [
        { selector: 'body', description: 'main content' },
        { selector: 'button', description: 'buttons' },
        { selector: 'input', description: 'form inputs' },
        { selector: 'a', description: 'links' }
      ];
      
      elementsToTest.forEach(({ selector, description }) => {
        cy.get(selector).then(($elements) => {
          if ($elements.length > 0) {
            cy.checkA11y(selector, {
              rules: {
                'color-contrast': { enabled: true }
              }
            }, (violations) => {
              if (violations.length > 0) {
                cy.log(`Color contrast issues found in ${description}`);
                violations.forEach((violation) => {
                  cy.log(`${violation.description}: ${violation.helpUrl}`);
                });
              }
            });
          }
        });
      });
    });

    it('should provide alternative text for images', () => {
      // Check all images have alt text
      cy.get('img').each(($img) => {
        cy.wrap($img).should('satisfy', ($el) => {
          return $el.attr('alt') !== undefined || $el.attr('aria-label') || $el.attr('role') === 'presentation';
        });
      });
      
      // Check SVG images have appropriate labels
      cy.get('svg').each(($svg) => {
        cy.wrap($svg).should('satisfy', ($el) => {
          return $el.attr('aria-label') || $el.attr('aria-labelledby') || $el.attr('role') === 'presentation' || $el.find('title').length > 0;
        });
      });
    });

    it('should handle focus management properly', () => {
      // Test focus is visible when navigating with keyboard
      cy.get('input[type="range"]').first().focus();
      cy.focused().should('have.class', 'focus-visible').or('have.css', 'outline').or('have.css', 'box-shadow');
      
      // Test focus trap in modals (if any exist)
      cy.get('body').then(($body) => {
        const hasModal = $body.find('[role="dialog"], .modal').length > 0;
        if (hasModal) {
          cy.get('[role="dialog"], .modal').first().within(() => {
            // Focus should be trapped within modal
            cy.get('button, input, select, textarea, a[href]').first().focus();
            cy.focused().tab();
            cy.focused().should('exist').and('be.visible');
          });
        }
      });
    });

    it('should support screen readers with proper semantic markup', () => {
      // Check for semantic HTML5 elements
      const semanticElements = ['main', 'nav', 'header', 'footer', 'section', 'article', 'aside'];
      let semanticCount = 0;
      
      semanticElements.forEach((element) => {
        cy.get('body').then(($body) => {
          if ($body.find(element).length > 0) {
            semanticCount++;
          }
        });
      });
      
      // Should use some semantic elements
      cy.then(() => {
        expect(semanticCount, 'Should use semantic HTML5 elements').to.be.greaterThan(0);
      });
      
      // Check for proper ARIA landmarks
      cy.get('[role="main"], main').should('exist');
      
      // Check ARIA live regions for dynamic content
      cy.get('[data-testid="scu-display"], [data-testid="effective-scu"]').should('satisfy', ($el) => {
        return $el.attr('aria-live') || $el.attr('aria-atomic') || $el.parents('[aria-live]').length > 0;
      });
    });

    it('should validate forms are accessible', () => {
      // Check form elements have associated labels
      cy.get('input, select, textarea').each(($element) => {
        const id = $element.attr('id');
        const hasLabel = $element.attr('aria-label') || $element.attr('aria-labelledby');
        
        if (id) {
          cy.get(`label[for="${id}"]`).should('exist').or(() => {
            expect(hasLabel, 'Form element should have aria-label or aria-labelledby').to.exist;
          });
        } else {
          expect(hasLabel, 'Form element without ID should have aria-label or aria-labelledby').to.exist;
        }
      });
      
      // Check error states are announced
      cy.get('[aria-invalid="true"], .error, .invalid').each(($element) => {
        cy.wrap($element).should('satisfy', ($el) => {
          return $el.attr('aria-describedby') || $el.attr('aria-label')?.includes('error') || $el.siblings('[role="alert"]').length > 0;
        });
      });
    });

    it('should handle dynamic content updates accessibly', () => {
      // Test SCU calculation updates are announced to screen readers
      cy.calculateSCU(4, 16);
      cy.waitForApiCall('calculate-scu');
      
      // Check if SCU display has live region attributes
      cy.get('[data-testid="scu-display"], [data-testid="effective-scu"]').should('satisfy', ($el) => {
        const hasLiveRegion = $el.attr('aria-live') === 'polite' || $el.attr('aria-live') === 'assertive';
        const hasParentLiveRegion = $el.parents('[aria-live]').length > 0;
        
        return hasLiveRegion || hasParentLiveRegion;
      });
    });

    it('should be usable without mouse interaction', () => {
      // Test complete workflow using only keyboard
      cy.get('body').focus();
      
      // Navigate to first slider and adjust value
      cy.get('input[type="range"]').first().focus().type('{rightarrow}'.repeat(3));
      
      // Navigate to second slider and adjust value  
      cy.get('input[type="range"]').eq(1).focus().type('{rightarrow}'.repeat(5));
      
      // If workload selector exists, test it
      cy.get('select').then(($selects) => {
        if ($selects.length > 0) {
          cy.wrap($selects.first()).focus().type('{downarrow}').type('{enter}');
        }
      });
      
      // Verify calculation still works
      cy.checkSCUResult();
    });
  });

  describe('Advanced Accessibility Features', () => {
    it('should support high contrast mode', () => {
      // Test with forced high contrast
      cy.window().then((win) => {
        // Simulate high contrast mode detection
        const mediaQuery = win.matchMedia('(prefers-contrast: high)');
        if (mediaQuery.matches) {
          cy.log('High contrast mode detected');
          
          // Check that colors still provide sufficient contrast
          cy.checkA11y(null, {
            rules: {
              'color-contrast': { enabled: true }
            }
          });
        }
      });
    });

    it('should support reduced motion preferences', () => {
      // Test with reduced motion preference
      cy.window().then((win) => {
        const mediaQuery = win.matchMedia('(prefers-reduced-motion: reduce)');
        if (mediaQuery.matches) {
          cy.log('Reduced motion preference detected');
          
          // Check that animations can be disabled
          cy.get('*').should('not.have.css', 'animation-duration', '0s');
        }
      });
    });

    it('should handle large text scaling', () => {
      // Test with zoomed text
      cy.visit('/', {
        onBeforeLoad: (win) => {
          // Simulate text scaling
          win.document.body.style.fontSize = '150%';
        }
      });
      
      cy.waitForAppLoad();
      
      // Verify layout doesn't break with larger text
      cy.get('input[type="range"]').should('be.visible');
      cy.checkSCUResult();
    });
  });
});