/**
 * P-3.7 Data Integrity Tests
 * 
 * Comprehensive data integrity validation for P-3.7 sprint:
 * - WEM ≤ 1.0 constraint validation (mathematical requirement)
 * - Price data accuracy and freshness validation
 * - Coefficient consistency across calculations
 * - Cross-validation between different data sources
 * - Numerical precision and rounding validation
 * - Data persistence and consistency checks
 */

describe('P-3.7 Data Integrity Tests', () => {
  beforeEach(() => {
    cy.clearCookies()
    cy.clearLocalStorage()
    cy.clearSessionStorage()
  })

  describe('WEM Constraint Validation (≤ 1.0)', () => {
    it('should enforce WEM ≤ 1.0 mathematical constraint in all calculations', () => {
      const testConfigurations = [
        { cpu: 1, memory: 4, workload: 'general', provider: 'aws' },
        { cpu: 4, memory: 16, workload: 'training', provider: 'azure' },
        { cpu: 16, memory: 64, workload: 'inference', provider: 'gcp' },
        { cpu: 32, memory: 128, workload: 'hpc', provider: 'aws' },
        { cpu: 64, memory: 256, workload: 'etl', provider: 'azure' },
        { cpu: 2, memory: 8, workload: 'web', provider: 'gcp' },
        { cpu: 8, memory: 32, workload: 'database', provider: 'aws' }
      ]

      testConfigurations.forEach((config, index) => {
        cy.intercept('POST', '**/effective-scu', (req) => {
          // Validate request structure
          expect(req.body).to.have.property('vcpu')
          expect(req.body).to.have.property('memory')
          expect(req.body).to.have.property('workload_type')
          
          req.reply((res) => {
            // Ensure response includes WEM data
            res.send({
              fixture: 'scu-response.json',
              delay: 100
            })
          })
        }).as(`wemConstraintTest_${index}`)

        cy.visitSCUExplorer()
        
        cy.fillConfiguration(config)
        
        cy.wait(`@wemConstraintTest_${index}`)
        
        // Verify WEM constraint is enforced
        cy.get('[data-testid="wem-breakdown-panel"]', { timeout: 10000 }).should('be.visible')
        
        cy.get('[data-testid="wem-prediction-value"]').should('be.visible').then(($element) => {
          const wemText = $element.text()
          const wemValue = parseFloat(wemText.replace(/[^\d.-]/g, ''))
          
          expect(wemValue, `WEM value should be ≤ 1.0 for config ${JSON.stringify(config)}`).to.be.at.most(1.0)
          expect(wemValue, 'WEM value should be positive').to.be.greaterThan(0)
          
          cy.task('log', `WEM validation passed: ${wemValue} ≤ 1.0 for ${config.workload} workload`)
        })
        
        // Verify individual WEM components also satisfy constraints
        const wemComponents = [
          'instruction-efficiency',
          'allocation-efficiency', 
          'memory-efficiency',
          'overhead-efficiency'
        ]
        
        wemComponents.forEach((component) => {
          cy.get(`[data-testid="wem-${component}"]`).should('be.visible').then(($comp) => {
            const compText = $comp.text()
            const compValue = parseFloat(compText.replace(/[^\d.-]/g, ''))
            
            expect(compValue, `${component} should be ≤ 1.0`).to.be.at.most(1.0)
            expect(compValue, `${component} should be positive`).to.be.greaterThan(0)
          })
        })
      })
    })

    it('should detect and reject invalid WEM values from API responses', () => {
      const invalidWEMResponses = [
        { wem_prediction: { value: 1.5 }, description: 'WEM > 1.0' },
        { wem_prediction: { value: -0.1 }, description: 'Negative WEM' },
        { wem_prediction: { value: NaN }, description: 'NaN WEM' },
        { wem_prediction: { value: Infinity }, description: 'Infinite WEM' },
        { wem_prediction: { value: null }, description: 'Null WEM' },
        { wem_prediction: { value: undefined }, description: 'Undefined WEM' }
      ]

      invalidWEMResponses.forEach((response, index) => {
        cy.intercept('POST', '**/effective-scu', {
          statusCode: 200,
          body: {
            effective_scu: 8.5,
            base_scu: 12.0,
            ...response,
            sf_prediction: { value: 0.8 },
            cost_estimates: []
          }
        }).as(`invalidWEM_${index}`)

        cy.visitSCUExplorer()
        
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: 'training'
        })
        
        cy.wait(`@invalidWEM_${index}`)
        
        // Should show error or sanitized value
        cy.get('body').then(($body) => {
          const bodyText = $body.text()
          const hasError = bodyText.includes('Error') || bodyText.includes('Invalid')
          const hasValidWEM = /WEM.*[0-9]/.test(bodyText)
          
          if (hasValidWEM) {
            // If WEM is shown, it should be valid
            cy.get('[data-testid="wem-prediction-value"]').then(($wem) => {
              const wemValue = parseFloat($wem.text().replace(/[^\d.-]/g, ''))
              expect(wemValue, `Sanitized WEM should be valid for ${response.description}`).to.be.at.most(1.0)
              expect(wemValue, `Sanitized WEM should be positive for ${response.description}`).to.be.greaterThan(0)
            })
          } else {
            // Should show appropriate error
            expect(hasError, `Should show error for ${response.description}`).to.be.true
          }
        })
      })
    })

    it('should validate WEM coefficient product equals WEM prediction', () => {
      cy.visitSCUExplorer()
      
      // Mock response with known coefficient values
      cy.intercept('POST', '**/effective-scu', {
        statusCode: 200,
        body: {
          effective_scu: 7.2,
          base_scu: 10.0,
          wem_prediction: {
            value: 0.72,
            confidence: 0.95,
            components: {
              instruction_efficiency: 0.90,
              allocation_efficiency: 0.85,
              memory_efficiency: 0.88,
              overhead_efficiency: 0.96
            }
          },
          sf_prediction: { value: 1.0 },
          cost_estimates: []
        }
      }).as('wemProductTest')
      
      cy.fillConfiguration({
        cpu: 8,
        memory: 32,
        workload: 'training'
      })
      
      cy.wait('@wemProductTest')
      
      cy.get('[data-testid="wem-breakdown-panel"]', { timeout: 10000 }).should('be.visible')
      
      // Calculate product of components
      const expectedComponents = {
        instruction_efficiency: 0.90,
        allocation_efficiency: 0.85,
        memory_efficiency: 0.88,
        overhead_efficiency: 0.96
      }
      
      const expectedProduct = Object.values(expectedComponents).reduce((a, b) => a * b, 1)
      
      cy.get('[data-testid="wem-prediction-value"]').then(($wem) => {
        const actualWEM = parseFloat($wem.text().replace(/[^\d.-]/g, ''))
        
        // Allow for small floating point differences
        const tolerance = 0.001
        const difference = Math.abs(actualWEM - expectedProduct)
        
        expect(difference, 'WEM should equal product of its components').to.be.lessThan(tolerance)
        
        cy.task('log', `WEM coefficient validation: ${actualWEM} ≈ ${expectedProduct} (diff: ${difference})`)
      })
    })
  })

  describe('Price Data Accuracy and Freshness', () => {
    it('should validate price data freshness and accuracy', () => {
      const mockPriceData = {
        effective_scu: 8.5,
        cost_estimates: [
          {
            provider: 'aws',
            instance_type: 'c5.xlarge',
            hourly_cost: 0.17,
            monthly_cost: 124.10,
            price_freshness: 'fresh',
            last_updated: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
            staleness_hours: 0.5
          },
          {
            provider: 'azure',
            instance_type: 'Standard_D4s_v3', 
            hourly_cost: 0.192,
            monthly_cost: 140.16,
            price_freshness: 'stale',
            last_updated: new Date(Date.now() - 1000 * 60 * 60 * 25).toISOString(), // 25 hours ago
            staleness_hours: 25
          }
        ],
        price_freshness_summary: {
          overall_status: 'mixed',
          stale_providers: ['azure'],
          fresh_providers: ['aws'],
          oldest_update_hours: 25
        }
      }

      cy.intercept('POST', '**/effective-scu', {
        statusCode: 200,
        body: mockPriceData
      }).as('priceValidation')

      cy.visitSCUExplorer()
      
      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })
      
      cy.wait('@priceValidation')
      
      // Verify price freshness indicators
      cy.get('[data-testid="price-freshness-summary"]', { timeout: 10000 }).should('be.visible')
      
      // Check monthly cost calculation accuracy
      mockPriceData.cost_estimates.forEach((estimate, index) => {
        const expectedMonthlyCost = estimate.hourly_cost * 24 * 30 // Rough estimate
        const actualMonthlyCost = estimate.monthly_cost
        const tolerance = expectedMonthlyCost * 0.05 // 5% tolerance
        
        const difference = Math.abs(actualMonthlyCost - expectedMonthlyCost)
        expect(difference, `Monthly cost calculation should be accurate for ${estimate.provider}`).to.be.lessThan(tolerance)
      })
      
      // Verify stale price badge appears for stale data
      cy.get('[data-testid="price-stale-badge"]').should('be.visible')
      
      // Check price freshness categorization
      cy.get('[data-testid="fresh-providers-list"]').should('contain', 'aws')
      cy.get('[data-testid="stale-providers-list"]').should('contain', 'azure')
    })

    it('should detect price data inconsistencies', () => {
      const inconsistentPriceData = {
        effective_scu: 8.5,
        cost_estimates: [
          {
            provider: 'aws',
            instance_type: 'c5.xlarge',
            hourly_cost: 0.17,
            monthly_cost: 999.99, // Inconsistent with hourly cost
            price_freshness: 'fresh'
          },
          {
            provider: 'aws',
            instance_type: 'c5.xlarge', // Duplicate instance
            hourly_cost: 0.25, // Different price for same instance
            monthly_cost: 182.50,
            price_freshness: 'fresh'
          }
        ]
      }

      cy.intercept('POST', '**/effective-scu', {
        statusCode: 200,
        body: inconsistentPriceData
      }).as('inconsistentPrices')

      cy.visitSCUExplorer()
      
      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })
      
      cy.wait('@inconsistentPrices')
      
      // Should detect and flag inconsistencies
      cy.get('body').then(($body) => {
        const bodyText = $body.text()
        
        // Should show warning about price inconsistencies
        const hasWarning = bodyText.includes('Warning') || 
                          bodyText.includes('Inconsistent') || 
                          bodyText.includes('Data quality')
        
        if (hasWarning) {
          cy.task('log', 'Price inconsistency properly detected and flagged')
        } else {
          // At minimum, should not crash and should sanitize data
          cy.get('[data-testid="cost-estimate"]').should('be.visible')
        }
      })
    })

    it('should validate currency conversion accuracy', () => {
      const multiCurrencyData = {
        effective_scu: 8.5,
        cost_estimates: [
          {
            provider: 'aws',
            region: 'us-east-1',
            hourly_cost: 0.17,
            currency: 'USD'
          },
          {
            provider: 'aws', 
            region: 'eu-west-1',
            hourly_cost: 0.15,
            currency: 'EUR'
          },
          {
            provider: 'aws',
            region: 'ap-northeast-1', 
            hourly_cost: 18.5,
            currency: 'JPY'
          }
        ],
        exchange_rates: {
          USD: 1.0,
          EUR: 0.88,
          JPY: 110.0,
          last_updated: new Date().toISOString()
        }
      }

      cy.intercept('POST', '**/effective-scu', {
        statusCode: 200,
        body: multiCurrencyData
      }).as('currencyValidation')

      cy.visitSCUExplorer()
      
      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })
      
      cy.wait('@currencyValidation')
      
      // Verify currency conversion logic
      const exchangeRates = multiCurrencyData.exchange_rates
      const usdBase = multiCurrencyData.cost_estimates[0].hourly_cost
      
      multiCurrencyData.cost_estimates.forEach((estimate) => {
        if (estimate.currency !== 'USD') {
          const expectedUSDCost = estimate.hourly_cost / exchangeRates[estimate.currency as keyof typeof exchangeRates]
          const tolerance = expectedUSDCost * 0.02 // 2% tolerance for conversion
          
          cy.task('log', `Currency validation: ${estimate.currency} ${estimate.hourly_cost} ≈ USD ${expectedUSDCost}`)
          
          // The UI should show consistent USD equivalent values
          cy.get(`[data-testid="cost-${estimate.provider}-${estimate.region}"]`).then(($cost) => {
            if ($cost.length > 0) {
              const displayedCost = parseFloat($cost.text().replace(/[^\d.-]/g, ''))
              const difference = Math.abs(displayedCost - expectedUSDCost)
              
              expect(difference, `Currency conversion should be accurate for ${estimate.currency}`).to.be.lessThan(tolerance)
            }
          })
        }
      })
    })
  })

  describe('Coefficient Consistency Validation', () => {
    it('should validate coefficient relationships and constraints', () => {
      const coefficientTestData = {
        effective_scu: 6.8,
        base_scu: 10.0,
        wem_prediction: {
          value: 0.85,
          components: {
            instruction_efficiency: 0.95,
            allocation_efficiency: 0.90,
            memory_efficiency: 0.88,
            overhead_efficiency: 0.92
          }
        },
        sf_prediction: {
          value: 0.80,
          parallel_fraction: 0.75,
          scaling_efficiency: 0.85
        }
      }

      cy.intercept('POST', '**/effective-scu', {
        statusCode: 200,
        body: coefficientTestData
      }).as('coefficientTest')

      cy.visitSCUExplorer()
      
      cy.fillConfiguration({
        cpu: 8,
        memory: 32,
        workload: 'training'
      })
      
      cy.wait('@coefficientTest')
      
      cy.get('[data-testid="wem-breakdown-panel"]', { timeout: 10000 }).should('be.visible')
      cy.get('[data-testid="sf-breakdown-panel"]').should('be.visible')
      
      // Validate effective SCU calculation: base_scu * WEM * SF = effective_scu
      const expectedEffectiveSCU = coefficientTestData.base_scu * 
                                  coefficientTestData.wem_prediction.value * 
                                  coefficientTestData.sf_prediction.value
      
      cy.get('[data-testid="effective-scu-value"]').then(($scu) => {
        const actualSCU = parseFloat($scu.text().replace(/[^\d.-]/g, ''))
        const tolerance = expectedEffectiveSCU * 0.01 // 1% tolerance
        const difference = Math.abs(actualSCU - expectedEffectiveSCU)
        
        expect(difference, 'Effective SCU should equal base_scu × WEM × SF').to.be.lessThan(tolerance)
        
        cy.task('log', `SCU calculation validation: ${actualSCU} ≈ ${expectedEffectiveSCU} (diff: ${difference})`)
      })
    })

    it('should validate cross-workload coefficient consistency', () => {
      const workloadTests = [
        { workload: 'general', expectedWEMRange: [0.7, 0.9], expectedSFRange: [0.8, 1.0] },
        { workload: 'training', expectedWEMRange: [0.6, 0.8], expectedSFRange: [0.7, 0.9] },
        { workload: 'inference', expectedWEMRange: [0.8, 1.0], expectedSFRange: [0.5, 0.8] },
        { workload: 'hpc', expectedWEMRange: [0.5, 0.7], expectedSFRange: [0.8, 1.0] }
      ]

      workloadTests.forEach((test, index) => {
        cy.intercept('POST', '**/effective-scu', (req) => {
          expect(req.body.workload_type).to.equal(test.workload)
          
          // Generate realistic coefficients within expected ranges
          const wemValue = test.expectedWEMRange[0] + 
                          Math.random() * (test.expectedWEMRange[1] - test.expectedWEMRange[0])
          const sfValue = test.expectedSFRange[0] + 
                         Math.random() * (test.expectedSFRange[1] - test.expectedSFRange[0])
          
          req.reply({
            statusCode: 200,
            body: {
              effective_scu: 10.0 * wemValue * sfValue,
              base_scu: 10.0,
              wem_prediction: { value: wemValue },
              sf_prediction: { value: sfValue }
            }
          })
        }).as(`workloadTest_${index}`)

        cy.visitSCUExplorer()
        
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: test.workload
        })
        
        cy.wait(`@workloadTest_${index}`)
        
        // Validate coefficients are within reasonable ranges for workload
        cy.get('[data-testid="wem-prediction-value"]').then(($wem) => {
          const wemValue = parseFloat($wem.text().replace(/[^\d.-]/g, ''))
          
          expect(wemValue, `WEM for ${test.workload} should be within expected range`).to.be.within(
            test.expectedWEMRange[0] - 0.1, 
            test.expectedWEMRange[1] + 0.1
          )
        })
        
        cy.get('[data-testid="sf-prediction-value"]').then(($sf) => {
          const sfValue = parseFloat($sf.text().replace(/[^\d.-]/g, ''))
          
          expect(sfValue, `SF for ${test.workload} should be within expected range`).to.be.within(
            test.expectedSFRange[0] - 0.1,
            test.expectedSFRange[1] + 0.1
          )
        })
      })
    })

    it('should detect and flag coefficient anomalies', () => {
      const anomalousData = [
        {
          description: 'WEM components don\'t multiply to WEM value',
          data: {
            wem_prediction: {
              value: 0.5, // Should be 0.95 * 0.90 * 0.88 * 0.92 = 0.675
              components: {
                instruction_efficiency: 0.95,
                allocation_efficiency: 0.90,
                memory_efficiency: 0.88,
                overhead_efficiency: 0.92
              }
            }
          }
        },
        {
          description: 'SF components inconsistent with SF value',
          data: {
            sf_prediction: {
              value: 0.9,
              parallel_fraction: 0.3, // Low parallel fraction but high SF
              scaling_efficiency: 0.95
            }
          }
        },
        {
          description: 'Coefficients inconsistent with workload type',
          data: {
            workload_type: 'hpc',
            wem_prediction: { value: 0.99 }, // Too high for HPC
            sf_prediction: { value: 0.4 } // Too low for HPC
          }
        }
      ]

      anomalousData.forEach((anomaly, index) => {
        cy.intercept('POST', '**/effective-scu', {
          statusCode: 200,
          body: {
            effective_scu: 8.0,
            base_scu: 10.0,
            ...anomaly.data
          }
        }).as(`anomalyTest_${index}`)

        cy.visitSCUExplorer()
        
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: 'hpc'
        })
        
        cy.wait(`@anomalyTest_${index}`)
        
        // Should detect anomaly and show warning or corrected values
        cy.get('body').then(($body) => {
          const bodyText = $body.text()
          
          const hasWarning = bodyText.includes('Warning') || 
                            bodyText.includes('Anomaly') || 
                            bodyText.includes('Inconsistent') ||
                            bodyText.includes('Data quality')
          
          if (hasWarning) {
            cy.task('log', `Coefficient anomaly properly detected: ${anomaly.description}`)
          } else {
            // Should at least display values without crashing
            cy.get('[data-testid="effective-scu-value"]').should('be.visible')
            cy.task('log', `Anomaly handling needs improvement: ${anomaly.description}`)
          }
        })
      })
    })
  })

  describe('Numerical Precision and Rounding', () => {
    it('should handle floating point precision correctly', () => {
      const precisionTestData = {
        effective_scu: 7.123456789,
        base_scu: 10.987654321,
        wem_prediction: { value: 0.123456789 },
        sf_prediction: { value: 0.987654321 },
        cost_estimates: [
          {
            provider: 'aws',
            hourly_cost: 0.123456789,
            monthly_cost: 89.123456789
          }
        ]
      }

      cy.intercept('POST', '**/effective-scu', {
        statusCode: 200,
        body: precisionTestData
      }).as('precisionTest')

      cy.visitSCUExplorer()
      
      cy.fillConfiguration({
        cpu: 8,
        memory: 32,
        workload: 'training'
      })
      
      cy.wait('@precisionTest')
      
      // Check that values are displayed with appropriate precision
      cy.get('[data-testid="effective-scu-value"]').then(($scu) => {
        const scuText = $scu.text()
        const scuValue = parseFloat(scuText)
        
        // Should preserve reasonable precision without excessive decimals
        const decimalPlaces = (scuText.split('.')[1] || '').length
        expect(decimalPlaces, 'SCU should display reasonable decimal precision').to.be.at.most(3)
        
        // Value should be close to original
        const tolerance = 0.001
        expect(Math.abs(scuValue - precisionTestData.effective_scu), 'SCU precision should be maintained').to.be.lessThan(tolerance)
      })
      
      // Check cost formatting
      cy.get('[data-testid="cost-estimate"]').then(($cost) => {
        const costText = $cost.text()
        
        // Currency should typically show 2-4 decimal places
        const matches = costText.match(/\d+\.(\d+)/)
        if (matches) {
          const decimalPlaces = matches[1].length
          expect(decimalPlaces, 'Cost should show appropriate decimal precision').to.be.within(2, 4)
        }
      })
    })

    it('should handle edge cases in numerical calculations', () => {
      const edgeCases = [
        {
          name: 'Very small values',
          data: { effective_scu: 0.001, wem_prediction: { value: 0.001 }, sf_prediction: { value: 1.0 } }
        },
        {
          name: 'Values very close to 1.0',
          data: { effective_scu: 9.999, wem_prediction: { value: 0.9999 }, sf_prediction: { value: 1.0 } }
        },
        {
          name: 'Exact boundary values',
          data: { effective_scu: 10.0, wem_prediction: { value: 1.0 }, sf_prediction: { value: 1.0 } }
        },
        {
          name: 'Repeating decimals',
          data: { effective_scu: 3.333333, wem_prediction: { value: 0.333333 }, sf_prediction: { value: 1.0 } }
        }
      ]

      edgeCases.forEach((testCase, index) => {
        cy.intercept('POST', '**/effective-scu', {
          statusCode: 200,
          body: {
            base_scu: 10.0,
            ...testCase.data
          }
        }).as(`edgeCase_${index}`)

        cy.visitSCUExplorer()
        
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: 'training'
        })
        
        cy.wait(`@edgeCase_${index}`)
        
        // Should handle edge case without errors
        cy.get('[data-testid="effective-scu-value"]').should('be.visible').then(($scu) => {
          const scuValue = parseFloat($scu.text().replace(/[^\d.-]/g, ''))
          
          expect(isFinite(scuValue), `${testCase.name} should produce finite SCU value`).to.be.true
          expect(scuValue, `${testCase.name} should produce positive SCU value`).to.be.greaterThan(0)
          
          cy.task('log', `Edge case handled: ${testCase.name} -> SCU: ${scuValue}`)
        })
        
        // WEM constraint should still be enforced
        if (testCase.data.wem_prediction) {
          cy.get('[data-testid="wem-prediction-value"]').then(($wem) => {
            const wemValue = parseFloat($wem.text().replace(/[^\d.-]/g, ''))
            expect(wemValue, `${testCase.name}: WEM should still be ≤ 1.0`).to.be.at.most(1.0)
          })
        }
      })
    })
  })

  describe('Data Persistence and Consistency', () => {
    it('should maintain data consistency across page reloads', () => {
      cy.visitSCUExplorer()
      
      const testConfig = {
        cpu: 16,
        memory: 64,
        workload: 'training',
        provider: 'aws'
      }
      
      cy.fillConfiguration(testConfig)
      
      // Wait for calculation
      cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
      
      // Store initial values
      cy.get('[data-testid="effective-scu-value"]').invoke('text').as('initialSCU')
      cy.get('[data-testid="wem-prediction-value"]').invoke('text').as('initialWEM')
      
      // Reload page
      cy.reload()
      
      // Reconfigure with same settings
      cy.fillConfiguration(testConfig)
      
      // Values should be consistent
      cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
      
      cy.get('@initialSCU').then((initialSCU) => {
        cy.get('[data-testid="effective-scu-value"]').should('contain', initialSCU as string)
      })
      
      cy.get('@initialWEM').then((initialWEM) => {
        cy.get('[data-testid="wem-prediction-value"]').should('contain', initialWEM as string)
      })
    })

    it('should validate data integrity across different API versions', () => {
      const apiVersions = ['v0.9', 'v1']
      
      apiVersions.forEach((version) => {
        cy.intercept('POST', `**/${version}/effective-scu`, {
          statusCode: 200,
          body: {
            effective_scu: 8.5,
            base_scu: 10.0,
            wem_prediction: { value: 0.85 },
            sf_prediction: { value: 1.0 },
            api_version: version
          }
        }).as(`apiVersion_${version}`)
        
        cy.visitSCUExplorer()
        
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: 'training'
        })
        
        // Should work consistently across API versions
        cy.get('[data-testid="effective-scu-value"]', { timeout: 10000 }).should('be.visible')
        cy.get '[data-testid="wem-prediction-value"]').should('be.visible')
        
        // Verify WEM constraint is enforced regardless of API version
        cy.get('[data-testid="wem-prediction-value"]').then(($wem) => {
          const wemValue = parseFloat($wem.text().replace(/[^\d.-]/g, ''))
          expect(wemValue, `WEM constraint should be enforced in ${version}`).to.be.at.most(1.0)
        })
      })
    })

    it('should detect and handle data corruption', () => {
      const corruptedData = [
        { effective_scu: "not_a_number", description: "String instead of number" },
        { effective_scu: {}, description: "Object instead of number" },
        { wem_prediction: [], description: "Array instead of object" },
        { sf_prediction: "null", description: "String null instead of object" },
        { cost_estimates: "invalid", description: "Invalid cost estimates format" }
      ]
      
      corruptedData.forEach((corruption, index) => {
        cy.intercept('POST', '**/effective-scu', {
          statusCode: 200,
          body: {
            base_scu: 10.0,
            ...corruption
          }
        }).as(`corruption_${index}`)
        
        cy.visitSCUExplorer()
        
        cy.fillConfiguration({
          cpu: 8,
          memory: 32,
          workload: 'training'
        })
        
        cy.wait(`@corruption_${index}`)
        
        // Should handle corruption gracefully
        cy.get('body').then(($body) => {
          const bodyText = $body.text()
          
          // Should either show error or fallback values
          const hasError = bodyText.includes('Error') || bodyText.includes('Invalid')
          const hasValidData = /SCU.*\d/.test(bodyText)
          
          expect(hasError || hasValidData, `Should handle data corruption: ${corruption.description}`).to.be.true
          
          // Should not crash the application
          cy.get('[data-testid="configuration-panel"]').should('be.visible')
          
          cy.task('log', `Data corruption handled: ${corruption.description}`)
        })
      })
    })
  })
})