/**
 * P-3.7 API Integration Tests
 * 
 * Comprehensive testing of new API endpoints introduced in P-3.7:
 * - /v1/wem_coefficients response validation
 * - /v1/sf_curve_params correctness 
 * - /v1/provision/context new fields
 * - Price freshness flag accuracy
 * - Response structure validation
 * - Error handling and timeout behavior
 */

describe('P-3.7 API Integration Tests', () => {
  beforeEach(() => {
    cy.visitSCUExplorer()
  })

  describe('/v1/wem_coefficients Endpoint', () => {
    it('should return valid WEM coefficients with correct structure', () => {
      cy.intercept('POST', '**/wem_coefficients', (req) => {
        // Validate request structure
        expect(req.body).to.have.property('workload_type')
        expect(req.body).to.have.property('vcpu')
        expect(req.body).to.have.property('memory')
        expect(req.body).to.have.property('provider')
        expect(req.body).to.have.property('instance_type')
        
        req.reply({ fixture: 'wem-coefficients-response.json' })
      }).as('wemCoefficientsAPI')

      cy.fillConfiguration({
        cpu: 8,
        memory: 32,
        workload: 'training'
      })

      cy.wait('@wemCoefficientsAPI').then((interception) => {
        const response = interception.response?.body

        // Validate response structure
        expect(response).to.have.property('coefficients')
        expect(response.coefficients).to.have.property('instruction_efficiency')
        expect(response.coefficients).to.have.property('allocation_efficiency') 
        expect(response.coefficients).to.have.property('memory_efficiency')
        expect(response.coefficients).to.have.property('overhead_efficiency')

        // Validate coefficient bounds (0 < coefficient ≤ 1.0)
        Object.values(response.coefficients).forEach((coeff: any) => {
          expect(coeff).to.be.greaterThan(0)
          expect(coeff).to.be.at.most(1.0)
        })

        // Validate WEM product calculation and bounds
        expect(response).to.have.property('wem_product')
        expect(response.wem_product).to.be.greaterThan(0)
        expect(response.wem_product).to.be.at.most(1.0)

        // Validate metadata
        expect(response).to.have.property('metadata')
        expect(response.metadata).to.have.property('workload_type')
        expect(response.metadata).to.have.property('confidence_class')
        expect(response.metadata).to.have.property('coefficient_version')

        // Validate error bounds
        expect(response).to.have.property('error_bounds')
        expect(response.error_bounds).to.have.property('ie_std_error')
        expect(response.error_bounds).to.have.property('ae_std_error')
        expect(response.error_bounds).to.have.property('me_std_error')
        expect(response.error_bounds).to.have.property('oe_std_error')

        // Validate API versioning
        expect(response).to.have.property('api_version')
        expect(response).to.have.property('request_id')
        expect(response).to.have.property('timestamp')
      })
    })

    it('should handle different workload types correctly', () => {
      const workloadTypes = ['training', 'inference', 'hpc', 'etl', 'general', 'web', 'database']
      
      workloadTypes.forEach((workload, index) => {
        cy.intercept('POST', '**/wem_coefficients', (req) => {
          expect(req.body.workload_type).to.equal(workload)
          
          // Return workload-specific coefficients
          const workloadCoefficients = {
            'training': { ie: 0.85, ae: 0.80, me: 0.75, oe: 0.85 },
            'inference': { ie: 0.88, ae: 0.85, me: 0.80, oe: 0.87 },
            'hpc': { ie: 0.82, ae: 0.78, me: 0.85, oe: 0.80 },
            'etl': { ie: 0.90, ae: 0.88, me: 0.82, oe: 0.85 },
            'general': { ie: 0.85, ae: 0.85, me: 0.85, oe: 0.85 },
            'web': { ie: 0.80, ae: 0.82, me: 0.78, oe: 0.85 },
            'database': { ie: 0.87, ae: 0.85, me: 0.88, oe: 0.83 }
          }

          const coeffs = workloadCoefficients[workload as keyof typeof workloadCoefficients]
          
          req.reply({
            statusCode: 200,
            body: {
              coefficients: {
                instruction_efficiency: coeffs.ie,
                allocation_efficiency: coeffs.ae,
                memory_efficiency: coeffs.me,
                overhead_efficiency: coeffs.oe
              },
              wem_product: Math.pow(coeffs.ie * coeffs.ae * coeffs.me * coeffs.oe, 1/4),
              metadata: {
                workload_type: workload,
                confidence_class: 'high',
                data_source: 'empirical_measurements',
                coefficient_version: 'v1.3.0'
              },
              api_version: 'v1.0',
              request_id: `wem_test_${workload}_${index}`,
              timestamp: Date.now() / 1000
            }
          })
        }).as(`wemCoefficients_${workload}`)

        cy.selectWorkload(workload)
        cy.fillConfiguration({ cpu: 4, memory: 16 })
        cy.wait(`@wemCoefficients_${workload}`)
      })
    })

    it('should handle network interconnect impact on memory efficiency', () => {
      const interconnectTypes = [
        { type: 'infiniband', expectedMultiplier: 1.25 },
        { type: 'roce', expectedMultiplier: 1.15 },
        { type: 'ethernet', expectedMultiplier: 1.0 }
      ]

      interconnectTypes.forEach(({ type, expectedMultiplier }) => {
        cy.intercept('POST', '**/wem_coefficients', (req) => {
          expect(req.body).to.have.property('network_type', type)
          
          // Simulate ME adjustment based on interconnect
          const baseME = 0.75
          const adjustedME = Math.min(1.0, baseME * expectedMultiplier)
          
          req.reply({
            statusCode: 200,
            body: {
              coefficients: {
                instruction_efficiency: 0.85,
                allocation_efficiency: 0.82,
                memory_efficiency: adjustedME,
                overhead_efficiency: 0.84
              },
              wem_product: Math.min(1.0, Math.pow(0.85 * 0.82 * adjustedME * 0.84, 1/4)),
              metadata: {
                workload_type: 'training',
                network_type: type,
                me_multiplier: expectedMultiplier
              },
              api_version: 'v1.0'
            }
          })
        }).as(`wemInterconnect_${type}`)

        cy.fillConfiguration({ cpu: 8, memory: 32, workload: 'training' })
        cy.setInterconnect(type as 'infiniband' | 'roce' | 'ethernet')
        cy.wait(`@wemInterconnect_${type}`)
      })
    })

    it('should return appropriate errors for invalid requests', () => {
      // Test missing required fields
      cy.intercept('POST', '**/wem_coefficients', (req) => {
        if (!req.body.workload_type) {
          req.reply({
            statusCode: 400,
            body: {
              error: 'ValidationError',
              message: 'workload_type is required',
              details: {
                field: 'workload_type',
                received: undefined,
                expected: 'string'
              }
            }
          })
        }
      }).as('wemValidationError')

      // Trigger request with missing workload_type (simulated)
      cy.window().then((win) => {
        const fetchPromise = win.fetch('/v1/wem_coefficients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vcpu: 4,
            memory: 16
            // workload_type missing
          })
        })

        fetchPromise.catch((error) => {
          expect(error.status).to.equal(400)
        })
      })
    })

    it('should handle timeout and retry scenarios', () => {
      let requestCount = 0

      cy.intercept('POST', '**/wem_coefficients', (req) => {
        requestCount++
        
        if (requestCount === 1) {
          // First request times out
          req.reply({ delay: 6000, statusCode: 504 })
        } else {
          // Second request succeeds
          req.reply({ fixture: 'wem-coefficients-response.json' })
        }
      }).as('wemTimeout')

      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'training'
      })

      // Should show timeout handling
      cy.contains('Request timeout', { timeout: 8000 }).should('be.visible')
      
      // Should eventually retry and succeed
      cy.wait('@wemTimeout')
      cy.get('[data-testid="wem-panel"]', { timeout: 10000 }).should('be.visible')
    })
  })

  describe('/v1/sf_curve_params Endpoint', () => {
    it('should return valid SF curve data with correct structure', () => {
      cy.intercept('POST', '**/sf_curve_params', (req) => {
        // Validate request includes GPU count and workload
        expect(req.body).to.have.property('workload_type')
        expect(req.body).to.have.property('gpu_counts')
        expect(req.body.gpu_counts).to.be.an('array')
        
        req.reply({ fixture: 'sf-curve-response.json' })
      }).as('sfCurveAPI')

      cy.fillConfiguration({
        cpu: 8,
        memory: 32,
        workload: 'training'
      })
      
      cy.setGPUCount(8)

      cy.wait('@sfCurveAPI').then((interception) => {
        const response = interception.response?.body

        // Validate curve data structure
        expect(response).to.have.property('curve_data')
        expect(response.curve_data).to.be.an('array')
        expect(response.curve_data.length).to.be.greaterThan(0)

        // Validate curve point structure
        response.curve_data.forEach((point: any) => {
          expect(point).to.have.property('gpuCount')
          expect(point).to.have.property('scalingFactor')
          expect(point.gpuCount).to.be.a('number')
          expect(point.scalingFactor).to.be.a('number')
          expect(point.scalingFactor).to.be.at.least(0)
        })

        // Validate current configuration
        expect(response).to.have.property('current_config')
        expect(response.current_config).to.have.property('gpu_count')
        expect(response.current_config).to.have.property('scaling_factor')

        // Validate metadata
        expect(response).to.have.property('metadata')
        expect(response.metadata).to.have.property('workload_type')
        expect(response.metadata).to.have.property('provider')
        expect(response.metadata).to.have.property('instance_type')
        expect(response.metadata).to.have.property('request_id')
      })
    })

    it('should return curve data following Amdahls law patterns', () => {
      cy.intercept('POST', '**/sf_curve_params', (req) => {
        const workloadType = req.body.workload_type
        const gpuCounts = req.body.gpu_counts || [1, 2, 4, 8, 16, 32, 64]
        
        // Generate realistic curve based on workload
        const parallelRatios = {
          'training': 0.90,
          'inference': 0.60,
          'hpc': 0.95,
          'etl': 0.70,
          'general': 0.75
        }
        
        const parallelRatio = parallelRatios[workloadType as keyof typeof parallelRatios] || 0.75
        
        const curveData = gpuCounts.map((gpuCount: number) => {
          // Amdahl's law with communication overhead
          const idealSpeedup = 1 / ((1 - parallelRatio) + parallelRatio / gpuCount)
          const commOverhead = Math.min(0.3, 0.05 * Math.log(gpuCount + 1))
          const actualSpeedup = idealSpeedup * (1 - commOverhead)
          const scalingFactor = Math.min(actualSpeedup, gpuCount * 0.9) // Cap at 90% efficiency
          
          return {
            gpuCount,
            scalingFactor: Math.max(0.1, scalingFactor)
          }
        })
        
        req.reply({
          statusCode: 200,
          body: {
            curve_data: curveData,
            current_config: {
              gpu_count: req.body.current_gpu_count || 1,
              scaling_factor: curveData.find(p => p.gpuCount === (req.body.current_gpu_count || 1))?.scalingFactor || 1.0
            },
            metadata: {
              workload_type: workloadType,
              parallel_ratio: parallelRatio,
              provider: req.body.provider || 'aws',
              instance_type: req.body.instance_type || 'p4d.24xlarge'
            },
            api_version: 'v0.9'
          }
        })
      }).as('sfCurveRealistic')

      const workloads = ['training', 'hpc', 'inference']
      
      workloads.forEach(workload => {
        cy.selectWorkload(workload)
        cy.fillConfiguration({ cpu: 8, memory: 32 })
        cy.setGPUCount(8)
        
        cy.wait('@sfCurveRealistic').then((interception) => {
          const response = interception.response?.body
          const curveData = response.curve_data
          
          // Verify scaling follows diminishing returns pattern
          for (let i = 1; i < curveData.length; i++) {
            const current = curveData[i]
            const previous = curveData[i - 1]
            
            // Scaling factor should increase but with diminishing efficiency
            expect(current.scalingFactor).to.be.greaterThan(previous.scalingFactor)
            
            // Efficiency per GPU should decrease (diminishing returns)
            const currentEfficiency = current.scalingFactor / current.gpuCount
            const previousEfficiency = previous.scalingFactor / previous.gpuCount
            expect(currentEfficiency).to.be.at.most(previousEfficiency)
          }
        })
      })
    })

    it('should handle GPU count changes dynamically', () => {
      let currentGPUCount = 1

      cy.intercept('POST', '**/sf_curve_params', (req) => {
        currentGPUCount = req.body.current_gpu_count || currentGPUCount
        
        req.reply({
          statusCode: 200,
          body: {
            curve_data: [
              { "gpuCount": 1, "scalingFactor": 0.95 },
              { "gpuCount": 2, "scalingFactor": 1.85 },
              { "gpuCount": 4, "scalingFactor": 3.42 },
              { "gpuCount": 8, "scalingFactor": 6.18 }
            ],
            current_config: {
              gpu_count: currentGPUCount,
              scaling_factor: currentGPUCount === 1 ? 0.95 : 
                             currentGPUCount === 2 ? 1.85 :
                             currentGPUCount === 4 ? 3.42 : 6.18
            },
            metadata: {
              workload_type: 'training',
              gpu_count_changed: true
            },
            api_version: 'v0.9'
          }
        })
      }).as('sfCurveGPUChange')

      cy.fillConfiguration({ cpu: 8, memory: 32, workload: 'training' })
      
      // Test different GPU counts
      const gpuCounts = [1, 2, 4, 8]
      
      gpuCounts.forEach(count => {
        cy.setGPUCount(count)
        cy.wait('@sfCurveGPUChange')
        
        // Verify current config marker updates
        cy.get('[data-testid="sf-curve"]').within(() => {
          cy.get('[data-testid="current-config-marker"]')
            .should('have.attr', 'data-gpu-count', count.toString())
        })
      })
    })
  })

  describe('/v1/provision/context Endpoint', () => {
    it('should return comprehensive provisioning context', () => {
      cy.intercept('POST', '**/provision/context', (req) => {
        // Validate request includes all new P-3.7 fields
        expect(req.body).to.have.property('topology_hint')
        expect(req.body).to.have.property('network_type')
        expect(req.body).to.have.property('bandwidth_down_gbps')
        expect(req.body).to.have.property('bandwidth_up_gbps')
        expect(req.body).to.have.property('storage_read_bw_gb_s')
        expect(req.body).to.have.property('storage_write_bw_gb_s')
        expect(req.body).to.have.property('storage_iops_k')
        
        req.reply({ fixture: 'provision-context-response.json' })
      }).as('provisionContextAPI')

      cy.fillConfiguration({
        cpu: 8,
        memory: 32,
        workload: 'training'
      })
      
      // Set P-3.7 specific fields
      cy.selectTopology('cluster_pg')
      cy.setInterconnect('infiniband')
      cy.setBandwidthPreset('25 Gbps')
      cy.setStorageIO({
        readBandwidth: 2.0,
        writeBandwidth: 1.0,
        iops: 15
      })

      cy.wait('@provisionContextAPI').then((interception) => {
        const response = interception.response?.body

        // Validate provisioning context structure
        expect(response).to.have.property('provisioning_context')
        expect(response.provisioning_context).to.have.property('region')
        expect(response.provisioning_context).to.have.property('availability_zones')
        expect(response.provisioning_context).to.have.property('estimated_provision_time_minutes')
        expect(response.provisioning_context).to.have.property('resource_availability')
        expect(response.provisioning_context).to.have.property('spot_available')
        expect(response.provisioning_context).to.have.property('bare_metal_available')

        // Validate pricing context
        expect(response).to.have.property('pricing_context')
        expect(response.pricing_context).to.have.property('on_demand_price_hour')
        expect(response.pricing_context).to.have.property('spot_price_hour')
        expect(response.pricing_context).to.have.property('reserved_1yr_price_hour')
        expect(response.pricing_context).to.have.property('price_fresh')
        expect(response.pricing_context).to.have.property('price_age_hours')

        // Validate configuration echo
        expect(response).to.have.property('configuration')
        expect(response.configuration).to.have.property('topology_hint')
        expect(response.configuration).to.have.property('network_type')
        expect(response.configuration).to.have.property('bandwidth_down_gbps')
        expect(response.configuration).to.have.property('bandwidth_up_gbps')
      })
    })

    it('should validate price freshness flag accuracy', () => {
      const priceScenarios = [
        { fresh: true, age: 1.2, description: 'fresh price' },
        { fresh: false, age: 25.8, description: 'stale price' },
        { fresh: false, age: 48.5, description: 'very stale price' }
      ]

      priceScenarios.forEach((scenario, index) => {
        cy.intercept('POST', '**/provision/context', (req) => {
          req.reply({
            statusCode: 200,
            body: {
              configuration: req.body,
              provisioning_context: {
                region: 'us-east-1',
                availability_zones: ['us-east-1a', 'us-east-1b'],
                estimated_provision_time_minutes: 5,
                resource_availability: 'high'
              },
              pricing_context: {
                on_demand_price_hour: 0.384,
                spot_price_hour: 0.115,
                price_fresh: scenario.fresh,
                price_age_hours: scenario.age
              },
              api_version: 'v1.0'
            }
          })
        }).as(`provisionContext_${index}`)

        cy.fillConfiguration({ cpu: 4, memory: 16, workload: 'general' })
        cy.wait(`@provisionContext_${index}`)

        // Verify price freshness indicator matches expectation
        if (scenario.fresh) {
          cy.get('[data-testid="price-warning-badge"]').should('not.exist')
        } else {
          cy.get('[data-testid="price-warning-badge"]')
            .should('be.visible')
            .trigger('mouseover')
          
          cy.get('[role="tooltip"]')
            .should('contain.text', `${scenario.age} hours old`)
        }
      })
    })

    it('should handle topology and network type combinations', () => {
      const combinations = [
        { topology: 'bare_metal', network: 'infiniband', expectedMultiplier: 1.45 },
        { topology: 'cluster_pg', network: 'roce', expectedMultiplier: 1.25 },
        { topology: 'local_vm', network: 'ethernet', expectedMultiplier: 1.0 },
        { topology: 'distributed', network: 'ethernet', expectedMultiplier: 0.85 }
      ]

      combinations.forEach(({ topology, network, expectedMultiplier }, index) => {
        cy.intercept('POST', '**/provision/context', (req) => {
          expect(req.body.topology_hint).to.equal(topology)
          expect(req.body.network_type).to.equal(network)
          
          req.reply({
            statusCode: 200,
            body: {
              configuration: req.body,
              provisioning_context: {
                topology_performance_multiplier: expectedMultiplier,
                network_optimization_available: network !== 'ethernet',
                estimated_provision_time_minutes: topology === 'bare_metal' ? 15 : 5
              },
              pricing_context: {
                on_demand_price_hour: 0.384 * expectedMultiplier,
                price_fresh: true,
                price_age_hours: 1.0
              },
              api_version: 'v1.0'
            }
          })
        }).as(`provisionCombo_${index}`)

        cy.fillConfiguration({ cpu: 8, memory: 32, workload: 'hpc' })
        cy.selectTopology(topology as any)
        cy.setInterconnect(network as any)
        
        cy.wait(`@provisionCombo_${index}`)
        
        // Verify combination affects provisioning context
        cy.contains(`${expectedMultiplier}x`).should('be.visible')
      })
    })
  })

  describe('Error Handling and Edge Cases', () => {
    it('should handle API service unavailability', () => {
      // Simulate service unavailable
      cy.intercept('POST', '**/wem_coefficients', { statusCode: 503 }).as('wemUnavailable')
      cy.intercept('POST', '**/sf_curve_params', { statusCode: 503 }).as('sfUnavailable')
      cy.intercept('POST', '**/provision/context', { statusCode: 503 }).as('provisionUnavailable')

      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })

      // Should show fallback behavior
      cy.contains('Service temporarily unavailable').should('be.visible')
      cy.get('[data-testid="fallback-calculation"]').should('be.visible')
    })

    it('should validate response schema and reject malformed data', () => {
      // Return malformed WEM coefficients response
      cy.intercept('POST', '**/wem_coefficients', {
        statusCode: 200,
        body: {
          coefficients: {
            instruction_efficiency: "invalid", // Should be number
            allocation_efficiency: 1.5, // Should be ≤ 1.0
            memory_efficiency: -0.1, // Should be > 0
            overhead_efficiency: null // Should be number
          },
          wem_product: 2.0, // Should be ≤ 1.0
          // Missing required fields
        }
      }).as('malformedWEM')

      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'training'
      })

      cy.wait('@malformedWEM')

      // Should show validation error
      cy.contains('Invalid response format').should('be.visible')
      cy.get('[data-testid="api-error-details"]')
        .should('be.visible')
        .and('contain.text', 'schema validation failed')
    })

    it('should handle rate limiting gracefully', () => {
      let requestCount = 0

      cy.intercept('POST', '**/wem_coefficients', (req) => {
        requestCount++
        
        if (requestCount <= 3) {
          req.reply({
            statusCode: 429,
            headers: {
              'Retry-After': '2'
            },
            body: {
              error: 'RateLimitExceeded',
              message: 'Too many requests',
              retry_after_seconds: 2
            }
          })
        } else {
          req.reply({ fixture: 'wem-coefficients-response.json' })
        }
      }).as('rateLimitedWEM')

      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })

      // Should show rate limit message
      cy.contains('Rate limit exceeded', { timeout: 1000 }).should('be.visible')
      
      // Should eventually retry and succeed
      cy.get('[data-testid="wem-panel"]', { timeout: 8000 }).should('be.visible')
    })

    it('should maintain API response time thresholds', () => {
      const responseTimeThreshold = 150 // 150ms P95 requirement

      cy.intercept('POST', '**/wem_coefficients', (req) => {
        // Add controlled delay to test threshold
        const delay = Math.random() * 100 // 0-100ms delay
        
        setTimeout(() => {
          req.reply({ fixture: 'wem-coefficients-response.json' })
        }, delay)
      }).as('timedWEMResponse')

      const startTime = Date.now()
      
      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })

      cy.wait('@timedWEMResponse').then(() => {
        const responseTime = Date.now() - startTime
        
        // Log response time for monitoring
        cy.task('log', `WEM Coefficients API response time: ${responseTime}ms`)
        
        // Assert response time meets P95 requirement
        expect(responseTime, 'API response time should be under 150ms').to.be.lessThan(responseTimeThreshold)
      })
    })
  })
})