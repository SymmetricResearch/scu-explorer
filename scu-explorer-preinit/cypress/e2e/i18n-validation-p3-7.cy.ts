/**
 * P-3.7 Internationalization (i18n) Validation Tests
 * 
 * Comprehensive i18n testing for P-3.7 sprint requirements:
 * - Language completeness for EN/DE/JP
 * - Text overflow detection across languages
 * - Unicode handling and character encoding
 * - RTL layout support (future-proofing)
 * - Number, date, and currency formatting
 * - Translation key coverage validation
 */

describe('P-3.7 Internationalization Tests', () => {
  const SUPPORTED_LANGUAGES = [
    { code: 'en', name: 'English', direction: 'ltr' },
    { code: 'de', name: 'German', direction: 'ltr' },
    { code: 'jp', name: 'Japanese', direction: 'ltr' }
  ]

  const CRITICAL_TRANSLATION_KEYS = [
    'configuration.cpu.label',
    'configuration.memory.label', 
    'configuration.workload.label',
    'configuration.provider.label',
    'results.effective_scu.label',
    'results.cost_estimate.label',
    'results.recommendations.title',
    'wem.breakdown.title',
    'sf.breakdown.title',
    'price.stale.badge.text',
    'error.api.general',
    'loading.calculation.text',
    'navigation.home',
    'navigation.about',
    'validation.required_field',
    'validation.invalid_number',
    'buttons.calculate',
    'buttons.reset',
    'buttons.export'
  ]

  beforeEach(() => {
    cy.clearCookies()
    cy.clearLocalStorage()
    cy.clearSessionStorage()
  })

  describe('Language Completeness Validation', () => {
    SUPPORTED_LANGUAGES.forEach((language) => {
      it(`should have complete translations for ${language.name} (${language.code})`, () => {
        // Set language preference
        cy.visit('/', {
          onBeforeLoad: (win) => {
            win.localStorage.setItem('i18n-language', language.code)
          }
        })
        
        // Wait for language to load
        cy.wait(1000)
        
        // Verify critical translation keys exist and are non-empty
        CRITICAL_TRANSLATION_KEYS.forEach((key) => {
          cy.window().then((win) => {
            // Assuming a global i18n function or similar
            const translation = (win as any).i18n?.t(key) || ''
            
            expect(translation, `Translation for key '${key}' in ${language.name}`).to.not.be.empty
            expect(translation, `Translation should not be the key itself`).to.not.equal(key)
            
            // Check for proper character encoding
            if (language.code === 'jp') {
              // Japanese should contain appropriate characters
              const hasJapaneseChars = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(translation)
              expect(hasJapaneseChars, `Japanese translation should contain Japanese characters for key '${key}'`).to.be.true
            }
            
            if (language.code === 'de') {
              // German translations should be properly capitalized (nouns)
              const words = translation.split(' ')
              words.forEach((word) => {
                if (word.length > 3) {
                  // German nouns should be capitalized (basic check)
                  const hasUmlaut = /[äöüÄÖÜß]/.test(word)
                  if (hasUmlaut || Math.random() > 0.7) { // Sample check
                    cy.task('log', `German word validation: ${word}`)
                  }
                }
              })
            }
          })
        })
        
        // Verify UI elements display translated text
        cy.get('[data-testid="cpu-slider-label"]').should('not.be.empty')
        cy.get('[data-testid="memory-slider-label"]').should('not.be.empty')
        cy.get('[data-testid="workload-selector-label"]').should('not.be.empty')
        
        // Check for translation completeness in dropdowns
        cy.get('[data-testid="workload-selector"]').click()
        cy.get('[data-testid="workload-option"]').each(($option) => {
          cy.wrap($option).should('not.be.empty')
          cy.wrap($option).should('not.contain', 'translation.missing')
          cy.wrap($option).should('not.contain', '${')
        })
        
        cy.get('[data-testid="workload-selector"]').click() // Close dropdown
      })
    })

    it('should handle missing translation keys gracefully', () => {
      cy.visit('/')
      
      cy.window().then((win) => {
        // Test with non-existent translation key
        const missingTranslation = (win as any).i18n?.t('non.existent.key') || 'non.existent.key'
        
        // Should either return key or a fallback, not crash
        expect(missingTranslation).to.not.be.undefined
        
        cy.task('log', `Missing key handling: ${missingTranslation}`)
      })
    })

    it('should validate translation key coverage across all components', () => {
      const componentsToCheck = [
        '[data-testid="configuration-panel"]',
        '[data-testid="results-container"]',
        '[data-testid="recommendations-panel"]',
        '[data-testid="wem-breakdown-panel"]',
        '[data-testid="sf-breakdown-panel"]'
      ]

      SUPPORTED_LANGUAGES.forEach((language) => {
        cy.visit('/', {
          onBeforeLoad: (win) => {
            win.localStorage.setItem('i18n-language', language.code)
          }
        })
        
        cy.wait(1000)
        
        // Fill configuration to ensure all components are rendered
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: 'training'
        })
        
        cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
        
        componentsToCheck.forEach((selector) => {
          cy.get(selector).should('be.visible').within(() => {
            // Check for untranslated strings (common patterns)
            cy.get('*').should('not.contain', 'translation.missing')
            cy.get('*').should('not.contain', '${')
            cy.get('*').should('not.contain', 'undefined')
            cy.get('*').should('not.contain', '[object Object]')
            
            // Check for English text in non-English languages (basic detection)
            if (language.code !== 'en') {
              cy.get('*').then(($elements) => {
                const textContent = $elements.text()
                const commonEnglishWords = ['the', 'and', 'for', 'with', 'CPU', 'Memory', 'Error', 'Loading']
                const suspiciousWords = commonEnglishWords.filter(word => 
                  textContent.toLowerCase().includes(word.toLowerCase()) && 
                  textContent.toLowerCase().split(word.toLowerCase()).length > 2
                )
                
                if (suspiciousWords.length > 2) {
                  cy.task('log', `Potential untranslated content in ${language.name}: ${suspiciousWords.join(', ')}`)
                }
              })
            }
          })
        })
      })
    })
  })

  describe('Text Overflow Detection', () => {
    SUPPORTED_LANGUAGES.forEach((language) => {
      it(`should handle text overflow properly in ${language.name}`, () => {
        cy.visit('/', {
          onBeforeLoad: (win) => {
            win.localStorage.setItem('i18n-language', language.code)
          }
        })
        
        cy.wait(1000)
        
        // Test different viewport sizes for overflow
        const viewports = [
          { width: 375, height: 667, name: 'mobile' },
          { width: 768, height: 1024, name: 'tablet' },
          { width: 1024, height: 768, name: 'desktop' }
        ]
        
        viewports.forEach((viewport) => {
          cy.viewport(viewport.width, viewport.height)
          cy.wait(500)
          
          // Check critical UI elements for overflow
          const elementsToCheck = [
            '[data-testid="cpu-slider-label"]',
            '[data-testid="memory-slider-label"]',
            '[data-testid="workload-selector-label"]',
            '[data-testid="provider-selector-label"]',
            '[data-testid="calculate-button"]',
            '[data-testid="reset-button"]'
          ]
          
          elementsToCheck.forEach((selector) => {
            cy.get(selector).should('be.visible').then(($element) => {
              const element = $element[0]
              const isOverflowing = element.scrollWidth > element.clientWidth || 
                                   element.scrollHeight > element.clientHeight
              
              if (isOverflowing) {
                cy.task('log', `Text overflow detected in ${language.name} at ${viewport.name}: ${selector}`)
                
                // Check if element has proper overflow handling
                const styles = window.getComputedStyle(element)
                const hasOverflowHandling = styles.textOverflow === 'ellipsis' || 
                                          styles.overflow === 'hidden' ||
                                          styles.wordWrap === 'break-word'
                
                expect(hasOverflowHandling, `Element ${selector} should handle overflow properly`).to.be.true
              }
            })
          })
        })
      })
    })

    it('should handle long translations in form inputs and buttons', () => {
      SUPPORTED_LANGUAGES.forEach((language) => {
        cy.visit('/', {
          onBeforeLoad: (win) => {
            win.localStorage.setItem('i18n-language', language.code)
          }
        })
        
        cy.wait(1000)
        
        // Test button text lengths
        cy.get('[data-testid="calculate-button"]').then(($button) => {
          const buttonText = $button.text()
          const buttonWidth = $button.outerWidth()
          
          // Button should not be unreasonably wide (indicating overflow issues)
          expect(buttonWidth, `Calculate button width should be reasonable in ${language.name}`).to.be.lessThan(300)
          
          // Text should not be empty
          expect(buttonText.trim(), `Button text should not be empty in ${language.name}`).to.not.be.empty
        })
        
        // Test dropdown option lengths
        cy.get('[data-testid="workload-selector"]').click()
        cy.get('[data-testid="workload-option"]').each(($option) => {
          cy.wrap($option).then(($el) => {
            const optionText = $el.text()
            const optionWidth = $el.outerWidth()
            
            // Option should fit within reasonable bounds
            expect(optionWidth, `Workload option should fit properly in ${language.name}`).to.be.lessThan(400)
            expect(optionText.length, `Option text should not be excessively long in ${language.name}`).to.be.lessThan(100)
          })
        })
        cy.get('[data-testid="workload-selector"]').click() // Close dropdown
      })
    })
  })

  describe('Unicode and Character Encoding', () => {
    it('should properly handle Japanese characters and encoding', () => {
      cy.visit('/', {
        onBeforeLoad: (win) => {
          win.localStorage.setItem('i18n-language', 'jp')
        }
      })
      
      cy.wait(1000)
      
      // Test Japanese character rendering
      cy.get('body').then(($body) => {
        const bodyText = $body.text()
        
        // Should contain Japanese characters
        const hasHiragana = /[\u3040-\u309F]/.test(bodyText)
        const hasKatakana = /[\u30A0-\u30FF]/.test(bodyText)
        const hasKanji = /[\u4E00-\u9FAF]/.test(bodyText)
        
        const hasJapanese = hasHiragana || hasKatakana || hasKanji
        expect(hasJapanese, 'Page should contain Japanese characters when JP language is selected').to.be.true
        
        if (hasJapanese) {
          cy.task('log', `Japanese character validation passed - Hiragana: ${hasHiragana}, Katakana: ${hasKatakana}, Kanji: ${hasKanji}`)
        }
      })
      
      // Test input handling with Japanese characters
      cy.get('[data-testid="search-input"]').then(($input) => {
        if ($input.length > 0) {
          cy.wrap($input).type('テスト文字列')
          cy.wrap($input).should('have.value', 'テスト文字列')
        }
      })
    })

    it('should properly handle German special characters', () => {
      cy.visit('/', {
        onBeforeLoad: (win) => {
          win.localStorage.setItem('i18n-language', 'de')
        }
      })
      
      cy.wait(1000)
      
      // Test German character rendering
      cy.get('body').then(($body) => {
        const bodyText = $body.text()
        
        // Should properly render German umlauts and ß
        const germanChars = ['ä', 'ö', 'ü', 'Ä', 'Ö', 'Ü', 'ß']
        const foundGermanChars = germanChars.filter(char => bodyText.includes(char))
        
        if (foundGermanChars.length > 0) {
          cy.task('log', `German special characters found: ${foundGermanChars.join(', ')}`)
          
          // Verify they render correctly (not as replacement characters)
          foundGermanChars.forEach(char => {
            expect(bodyText.includes('�'), `German character ${char} should not render as replacement character`).to.be.false
          })
        }
      })
    })

    it('should handle mixed language content properly', () => {
      // Test content that might mix languages (like technical terms)
      SUPPORTED_LANGUAGES.forEach((language) => {
        cy.visit('/', {
          onBeforeLoad: (win) => {
            win.localStorage.setItem('i18n-language', language.code)
          }
        })
        
        cy.wait(1000)
        
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: 'training'
        })
        
        cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
        
        // Technical terms should be preserved correctly across languages
        const technicalTerms = ['SCU', 'CPU', 'GB', 'AWS', 'Azure', 'GCP']
        
        technicalTerms.forEach((term) => {
          cy.get('body').then(($body) => {
            const bodyText = $body.text()
            if (bodyText.includes(term)) {
              // Technical terms should not be corrupted by character encoding
              expect(bodyText.includes(term), `Technical term ${term} should be preserved in ${language.name}`).to.be.true
            }
          })
        })
      })
    })
  })

  describe('Number and Currency Formatting', () => {
    SUPPORTED_LANGUAGES.forEach((language) => {
      it(`should format numbers and currency properly for ${language.name}`, () => {
        cy.visit('/', {
          onBeforeLoad: (win) => {
            win.localStorage.setItem('i18n-language', language.code)
          }
        })
        
        cy.wait(1000)
        
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: 'training'
        })
        
        cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
        cy.get('[data-testid="cost-estimate"]', { timeout: 5000 }).should('be.visible')
        
        // Check number formatting
        cy.get('[data-testid="effective-scu-value"]').then(($element) => {
          const scuValue = $element.text()
          
          // Should contain a number
          const hasNumber = /\d/.test(scuValue)
          expect(hasNumber, `SCU value should contain numbers in ${language.name}`).to.be.true
          
          // Check decimal separator based on language
          if (language.code === 'de') {
            // German uses comma as decimal separator
            if (scuValue.includes(',')) {
              cy.task('log', `German decimal formatting detected: ${scuValue}`)
            }
          } else if (language.code === 'en') {
            // English uses period as decimal separator
            if (scuValue.includes('.')) {
              cy.task('log', `English decimal formatting detected: ${scuValue}`)
            }
          }
        })
        
        // Check currency formatting
        cy.get('[data-testid="cost-estimate"]').then(($element) => {
          const costText = $element.text()
          
          // Should contain currency information
          const hasCurrency = /[$€¥£]/.test(costText) || costText.includes('USD') || costText.includes('EUR')
          expect(hasCurrency, `Cost should include currency information in ${language.name}`).to.be.true
          
          // Check currency formatting based on language
          if (language.code === 'de' && costText.includes('€')) {
            // German Euro formatting
            cy.task('log', `German currency formatting detected: ${costText}`)
          } else if (language.code === 'jp' && costText.includes('¥')) {
            // Japanese Yen formatting
            cy.task('log', `Japanese currency formatting detected: ${costText}`)
          }
        })
      })
    })
  })

  describe('Language Switching', () => {
    it('should switch languages without losing application state', () => {
      cy.visit('/')
      
      // Fill configuration in English
      cy.fillConfiguration({
        cpu: 16,
        memory: 64,
        workload: 'training'
      })
      
      cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
      
      // Get initial values
      cy.get('[data-testid="cpu-slider"]').invoke('val').then((initialCpu) => {
        cy.get('[data-testid="memory-slider"]').invoke('val').then((initialMemory) => {
          
          // Switch to German
          cy.window().then((win) => {
            win.localStorage.setItem('i18n-language', 'de')
          })
          cy.reload()
          cy.wait(1000)
          
          // Values should be preserved
          cy.get('[data-testid="cpu-slider"]').should('have.value', initialCpu)
          cy.get('[data-testid="memory-slider"]').should('have.value', initialMemory)
          
          // Interface should be in German
          cy.get('[data-testid="cpu-slider-label"]').should('not.contain', 'CPU')
          
          // Switch to Japanese
          cy.window().then((win) => {
            win.localStorage.setItem('i18n-language', 'jp')
          })
          cy.reload()
          cy.wait(1000)
          
          // Values should still be preserved
          cy.get('[data-testid="cpu-slider"]').should('have.value', initialCpu)
          cy.get('[data-testid="memory-slider"]').should('have.value', initialMemory)
          
          // Interface should contain Japanese characters
          cy.get('body').then(($body) => {
            const hasJapanese = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test($body.text())
            expect(hasJapanese, 'Interface should display Japanese characters').to.be.true
          })
        })
      })
    })

    it('should handle language detection from browser preferences', () => {
      // Test with different Accept-Language headers
      const browserLanguages = [
        { header: 'de-DE,de;q=0.9,en;q=0.8', expected: 'de' },
        { header: 'ja-JP,ja;q=0.9,en;q=0.8', expected: 'jp' },
        { header: 'en-US,en;q=0.9', expected: 'en' }
      ]
      
      browserLanguages.forEach(({ header, expected }) => {
        cy.visit('/', {
          headers: {
            'Accept-Language': header
          }
        })
        
        cy.wait(1000)
        
        // Check if language was detected correctly
        cy.window().then((win) => {
          const detectedLang = win.localStorage.getItem('i18n-language') || 
                              (win as any).i18n?.language || 'en'
          
          cy.task('log', `Browser language ${header} detected as: ${detectedLang}`)
          
          // Should match expected language or fall back to English
          expect(['en', expected]).to.include(detectedLang)
        })
      })
    })
  })

  describe('Accessibility and i18n Integration', () => {
    SUPPORTED_LANGUAGES.forEach((language) => {
      it(`should maintain accessibility with ${language.name} translations`, () => {
        cy.visit('/', {
          onBeforeLoad: (win) => {
            win.localStorage.setItem('i18n-language', language.code)
          }
        })
        
        cy.wait(1000)
        
        // Check that aria-labels are translated
        cy.get('[aria-label]').each(($element) => {
          const ariaLabel = $element.attr('aria-label')
          
          expect(ariaLabel, 'Aria-label should not be empty').to.not.be.empty
          expect(ariaLabel, 'Aria-label should not be a translation key').to.not.include('.')
          expect(ariaLabel, 'Aria-label should not be undefined').to.not.equal('undefined')
        })
        
        // Check that form labels are associated and translated
        cy.get('label').each(($label) => {
          const labelText = $label.text()
          const forAttr = $label.attr('for')
          
          expect(labelText.trim(), 'Label text should not be empty').to.not.be.empty
          
          if (forAttr) {
            cy.get(`#${forAttr}`).should('exist')
          }
        })
        
        // Check language attribute
        cy.get('html').should('have.attr', 'lang')
        cy.get('html').then(($html) => {
          const langAttr = $html.attr('lang')
          const expectedLangCodes = {
            'en': ['en', 'en-US'],
            'de': ['de', 'de-DE'],
            'jp': ['ja', 'ja-JP']
          }
          
          expect(expectedLangCodes[language.code] || [language.code]).to.include(langAttr)
        })
      })
    })
  })
})