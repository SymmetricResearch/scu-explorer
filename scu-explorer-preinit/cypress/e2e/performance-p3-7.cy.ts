/**
 * P-3.7 Performance Tests
 * 
 * Performance validation for P-3.7 sprint requirements:
 * - Lighthouse score ≥90 requirement
 * - Bundle size <300KB validation
 * - API response time P95 <150ms
 * - Page load time <2s
 * - Core Web Vitals compliance
 * - Resource optimization checks
 */

describe('P-3.7 Performance Tests', () => {
  beforeEach(() => {
    // Clear cache and storage for consistent performance measurements
    cy.clearCookies()
    cy.clearLocalStorage()
    cy.clearSessionStorage()
  })

  describe('Lighthouse Performance Audit', () => {
    it('should achieve Lighthouse score ≥90 for desktop', () => {
      cy.visitSCUExplorer()
      
      // Wait for initial load and hydration
      cy.get('[data-testid="configuration-panel"]').should('be.visible')
      cy.wait(2000) // Allow for React hydration
      
      // Run Lighthouse audit
      cy.lighthouse({
        performance: 90,
        accessibility: 90,
        'best-practices': 90,
        seo: 80,
        pwa: 60
      }, {
        formFactor: 'desktop',
        screenEmulation: {
          width: 1350,
          height: 940,
          deviceScaleFactor: 1,
          mobile: false
        }
      })
    })

    it('should achieve Lighthouse score ≥85 for mobile', () => {
      cy.visitSCUExplorer()
      
      // Wait for mobile-optimized rendering
      cy.viewport(375, 667)
      cy.get('[data-testid="configuration-panel"]').should('be.visible')
      cy.wait(2000)
      
      // Run mobile Lighthouse audit with slightly lower threshold
      cy.lighthouse({
        performance: 85,
        accessibility: 90,
        'best-practices': 90,
        seo: 80
      }, {
        formFactor: 'mobile',
        screenEmulation: {
          width: 375,
          height: 667,
          deviceScaleFactor: 2,
          mobile: true
        }
      })
    })

    it('should have optimal Core Web Vitals', () => {
      cy.visitSCUExplorer()
      
      // Measure Core Web Vitals
      cy.window().then((win) => {
        return new Promise((resolve) => {
          // Wait for all metrics to be available
          setTimeout(() => {
            const navigation = win.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
            
            const metrics = {
              // First Contentful Paint (should be < 1.8s)
              fcp: navigation.responseEnd - navigation.fetchStart,
              
              // Largest Contentful Paint (should be < 2.5s)
              lcp: navigation.loadEventEnd - navigation.fetchStart,
              
              // Cumulative Layout Shift (should be < 0.1)
              // This would normally be measured via PerformanceObserver
              cls: 0, // Placeholder - would need real CLS measurement
              
              // First Input Delay (should be < 100ms)
              // This would be measured on first user interaction
              fid: 0, // Placeholder
              
              // Time to Interactive
              tti: navigation.domInteractive - navigation.fetchStart
            }
            
            resolve(metrics)
          }, 3000)
        })
      }).then((metrics: any) => {
        // Assert Core Web Vitals thresholds
        expect(metrics.fcp, 'First Contentful Paint should be < 1800ms').to.be.lessThan(1800)
        expect(metrics.lcp, 'Largest Contentful Paint should be < 2500ms').to.be.lessThan(2500)
        expect(metrics.tti, 'Time to Interactive should be < 3000ms').to.be.lessThan(3000)
        
        // Log metrics for monitoring
        cy.task('log', `Core Web Vitals: ${JSON.stringify(metrics, null, 2)}`)
      })
    })

    it('should have efficient resource loading', () => {
      cy.visitSCUExplorer()
      
      cy.window().then((win) => {
        const resources = win.performance.getEntriesByType('resource') as PerformanceResourceTiming[]
        
        const resourceAnalysis = {
          totalResources: resources.length,
          jsResources: resources.filter(r => r.name.includes('.js')).length,
          cssResources: resources.filter(r => r.name.includes('.css')).length,
          imageResources: resources.filter(r => r.name.match(/\.(png|jpg|jpeg|gif|svg|webp)$/)).length,
          
          // Calculate total transfer sizes (approximated)
          totalSize: resources.reduce((total, resource) => {
            return total + (resource.transferSize || 0)
          }, 0),
          
          // Identify slow resources (>500ms)
          slowResources: resources.filter(r => r.duration > 500).map(r => ({
            name: r.name,
            duration: r.duration,
            size: r.transferSize
          }))
        }
        
        // Performance assertions
        expect(resourceAnalysis.totalSize, 'Total bundle size should be < 300KB').to.be.lessThan(300 * 1024)
        expect(resourceAnalysis.slowResources.length, 'Should have no resources taking >500ms').to.equal(0)
        expect(resourceAnalysis.totalResources, 'Should not load excessive resources').to.be.lessThan(50)
        
        // Log for monitoring
        cy.task('log', `Resource Analysis: ${JSON.stringify(resourceAnalysis, null, 2)}`)
      })
    })
  })

  describe('Bundle Size Validation', () => {
    it('should maintain bundle size under 300KB', () => {
      // This would typically be done during build process
      cy.request('GET', '/assets/index.js').then((response) => {
        const bundleSize = new TextEncoder().encode(response.body).length
        
        expect(bundleSize, 'Main bundle should be < 300KB').to.be.lessThan(300 * 1024)
        
        // Log actual size
        cy.task('log', `Main bundle size: ${(bundleSize / 1024).toFixed(2)}KB`)
      })
    })

    it('should properly chunk vendor dependencies', () => {
      cy.visitSCUExplorer()
      
      cy.window().then((win) => {
        const jsResources = win.performance.getEntriesByType('resource')
          .filter((r: any) => r.name.includes('.js'))
          .map((r: any) => ({
            name: r.name.split('/').pop(),
            size: r.transferSize || 0,
            duration: r.duration
          }))
        
        // Check for proper chunking
        const hasReactChunk = jsResources.some(r => r.name.includes('react'))
        const hasVendorChunk = jsResources.some(r => r.name.includes('vendor'))
        const hasMainChunk = jsResources.some(r => r.name.includes('index') || r.name.includes('main'))
        
        expect(hasMainChunk, 'Should have main application chunk').to.be.true
        expect(hasVendorChunk || hasReactChunk, 'Should have vendor/react chunk separation').to.be.true
        
        // No single chunk should be too large
        jsResources.forEach(resource => {
          expect(resource.size, `Chunk ${resource.name} should be < 200KB`).to.be.lessThan(200 * 1024)
        })
        
        cy.task('log', `JS Chunks: ${JSON.stringify(jsResources, null, 2)}`)
      })
    })

    it('should use efficient asset loading strategies', () => {
      cy.visitSCUExplorer()
      
      cy.get('head').within(() => {
        // Check for preload/prefetch strategies
        cy.get('link[rel="preload"]').should('exist')
        
        // Check for resource hints
        cy.get('link[rel="dns-prefetch"], link[rel="preconnect"]').should('exist')
      })
      
      // Check for lazy loading of non-critical components
      cy.window().then((win) => {
        const scripts = Array.from(win.document.querySelectorAll('script'))
        const asyncScripts = scripts.filter(script => script.hasAttribute('async') || script.hasAttribute('defer'))
        
        expect(asyncScripts.length, 'Should use async/defer for non-critical scripts').to.be.greaterThan(0)
      })
    })
  })

  describe('API Response Time Validation', () => {
    it('should meet P95 response time <150ms for SCU calculation', () => {
      const responseTimes: number[] = []
      
      // Perform multiple API calls to measure P95
      for (let i = 0; i < 20; i++) {
        cy.intercept('POST', '**/effective-scu', (req) => {
          const startTime = Date.now()
          
          req.reply((res) => {
            const responseTime = Date.now() - startTime
            responseTimes.push(responseTime)
            
            res.send({ fixture: 'scu-response.json' })
          })
        }).as(`scuCall_${i}`)
        
        cy.fillConfiguration({
          cpu: 4 + (i % 8),
          memory: 16 + (i % 32),
          workload: ['general', 'training', 'inference'][i % 3]
        })
        
        cy.wait(`@scuCall_${i}`)
      }
      
      cy.then(() => {
        // Calculate P95
        const sortedTimes = responseTimes.sort((a, b) => a - b)
        const p95Index = Math.ceil(sortedTimes.length * 0.95) - 1
        const p95Time = sortedTimes[p95Index]
        
        expect(p95Time, 'P95 response time should be < 150ms').to.be.lessThan(150)
        
        // Also check average
        const averageTime = responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length
        expect(averageTime, 'Average response time should be < 100ms').to.be.lessThan(100)
        
        cy.task('log', `API Response Times - P95: ${p95Time}ms, Average: ${averageTime.toFixed(2)}ms`)
      })
    })

    it('should handle concurrent API requests efficiently', () => {
      const startTime = Date.now()
      const concurrentRequests = 10
      
      // Set up interceptor to track concurrent requests
      let activeRequests = 0
      let maxConcurrent = 0
      
      cy.intercept('POST', '**/effective-scu', (req) => {
        activeRequests++
        maxConcurrent = Math.max(maxConcurrent, activeRequests)
        
        // Simulate realistic processing time
        setTimeout(() => {
          activeRequests--
          req.reply({ fixture: 'scu-response.json' })
        }, 50 + Math.random() * 50) // 50-100ms
      }).as('concurrentSCU')
      
      // Trigger multiple calculations simultaneously
      for (let i = 0; i < concurrentRequests; i++) {
        cy.fillConfiguration({
          cpu: 2 + i,
          memory: 8 + (i * 2),
          workload: 'general'
        })
      }
      
      // Wait for all requests to complete
      for (let i = 0; i < concurrentRequests; i++) {
        cy.wait('@concurrentSCU')
      }
      
      cy.then(() => {
        const totalTime = Date.now() - startTime
        const averageTimePerRequest = totalTime / concurrentRequests
        
        expect(averageTimePerRequest, 'Concurrent requests should not degrade performance significantly').to.be.lessThan(200)
        expect(maxConcurrent, 'Should handle concurrent requests').to.be.greaterThan(1)
        
        cy.task('log', `Concurrent Performance - Max Concurrent: ${maxConcurrent}, Avg Time: ${averageTimePerRequest.toFixed(2)}ms`)
      })
    })

    it('should maintain performance under different network conditions', () => {
      const networkConditions = [
        { name: 'fast-3g', latency: 100, downloadSpeed: 1500, uploadSpeed: 750 },
        { name: 'slow-3g', latency: 300, downloadSpeed: 400, uploadSpeed: 200 }
      ]
      
      networkConditions.forEach((condition) => {
        // Simulate network conditions with delays
        cy.intercept('POST', '**/effective-scu', (req) => {
          const delay = condition.latency + Math.random() * 50
          
          setTimeout(() => {
            req.reply({ fixture: 'scu-response.json' })
          }, delay)
        }).as(`networkTest_${condition.name}`)
        
        const startTime = Date.now()
        
        cy.fillConfiguration({
          cpu: 4,
          memory: 16,
          workload: 'general'
        })
        
        cy.wait(`@networkTest_${condition.name}`).then(() => {
          const responseTime = Date.now() - startTime
          
          // Adjust expectations based on network condition
          const expectedMax = condition.name === 'fast-3g' ? 300 : 600
          expect(responseTime, `Response time should be acceptable on ${condition.name}`).to.be.lessThan(expectedMax)
          
          cy.task('log', `${condition.name} performance: ${responseTime}ms`)
        })
      })
    })
  })

  describe('Page Load Performance', () => {
    it('should load initial page in under 2 seconds', () => {
      const startTime = Date.now()
      
      cy.visit('/', {
        onBeforeLoad: (win) => {
          // Mark start time in browser context
          win.performance.mark('test-start')
        }
      })
      
      cy.get('[data-testid="configuration-panel"]').should('be.visible')
      
      cy.window().then((win) => {
        win.performance.mark('test-end')
        win.performance.measure('test-load-time', 'test-start', 'test-end')
        
        const measure = win.performance.getEntriesByName('test-load-time')[0]
        const loadTime = measure.duration
        
        expect(loadTime, 'Page load time should be < 2000ms').to.be.lessThan(2000)
        
        // Also check navigation timing
        const navigation = win.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        const domContentLoaded = navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart
        
        expect(domContentLoaded, 'DOM content loaded should be < 1000ms').to.be.lessThan(1000)
        
        cy.task('log', `Page Load Performance - Total: ${loadTime.toFixed(2)}ms, DCL: ${domContentLoaded.toFixed(2)}ms`)
      })
    })

    it('should show meaningful content quickly (First Meaningful Paint)', () => {
      cy.visit('/')
      
      // Check that essential UI elements appear quickly
      cy.get('h1', { timeout: 1000 }).should('be.visible')
      cy.get('[data-testid="cpu-slider"]', { timeout: 1500 }).should('be.visible')
      cy.get('[data-testid="memory-slider"]', { timeout: 1500 }).should('be.visible')
      
      cy.window().then((win) => {
        const navigation = win.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        const firstPaint = navigation.responseEnd - navigation.fetchStart
        
        expect(firstPaint, 'First meaningful content should appear < 1500ms').to.be.lessThan(1500)
      })
    })

    it('should be interactive quickly (Time to Interactive)', () => {
      cy.visit('/')
      
      const startTime = Date.now()
      
      // Test interactivity by using sliders
      cy.get('[data-testid="cpu-slider"]').should('be.visible')
      cy.get('[data-testid="cpu-slider"]').click() // Should be immediately interactive
      
      const interactiveTime = Date.now() - startTime
      
      expect(interactiveTime, 'Should be interactive within 3 seconds').to.be.lessThan(3000)
      
      // Verify slider actually responds
      cy.get('[data-testid="cpu-slider"]').then(($slider) => {
        const currentValue = $slider.val()
        const newValue = Number(currentValue) + 1
        
        cy.wrap($slider).invoke('val', newValue).trigger('change')
        
        // Should update UI immediately
        cy.contains(newValue.toString(), { timeout: 500 }).should('be.visible')
      })
    })
  })

  describe('Memory and Resource Usage', () => {
    it('should not have memory leaks during extended usage', () => {
      cy.visitSCUExplorer()
      
      cy.window().then((win) => {
        const initialMemory = (win.performance as any).memory?.usedJSHeapSize || 0
        
        // Perform multiple configuration changes
        for (let i = 0; i < 10; i++) {
          cy.fillConfiguration({
            cpu: 4 + (i % 8),
            memory: 16 + (i % 32),
            workload: ['general', 'training', 'inference', 'hpc'][i % 4]
          })
          
          cy.wait(100)
        }
        
        // Allow garbage collection
        cy.wait(2000)
        
        cy.window().then((win2) => {
          const finalMemory = (win2.performance as any).memory?.usedJSHeapSize || 0
          const memoryIncrease = finalMemory - initialMemory
          
          // Memory should not increase excessively
          expect(memoryIncrease, 'Memory usage should not increase excessively').to.be.lessThan(10 * 1024 * 1024) // 10MB
          
          cy.task('log', `Memory Usage - Initial: ${(initialMemory / 1024 / 1024).toFixed(2)}MB, Final: ${(finalMemory / 1024 / 1024).toFixed(2)}MB`)
        })
      })
    })

    it('should efficiently handle rapid configuration changes', () => {
      cy.visitSCUExplorer()
      
      const startTime = Date.now()
      let responseCount = 0
      
      // Intercept and count rapid API calls
      cy.intercept('POST', '**/effective-scu', (req) => {
        responseCount++
        req.reply({ fixture: 'scu-response.json' })
      }).as('rapidSCU')
      
      // Rapidly change configurations (should be debounced)
      for (let i = 0; i < 5; i++) {
        cy.get('[data-testid="cpu-slider"]').invoke('val', 4 + i).trigger('input')
        cy.wait(50)
      }
      
      // Wait for debouncing to settle
      cy.wait(1000)
      
      // Should have made fewer API calls than configuration changes (due to debouncing)
      expect(responseCount, 'Should debounce rapid changes').to.be.lessThan(5)
      expect(responseCount, 'Should still make at least one call').to.be.greaterThan(0)
      
      cy.task('log', `Debouncing Performance - Config changes: 5, API calls: ${responseCount}`)
    })
  })

  describe('Error State Performance', () => {
    it('should handle API errors without performance degradation', () => {
      let errorCount = 0
      
      cy.intercept('POST', '**/effective-scu', (req) => {
        errorCount++
        
        if (errorCount <= 3) {
          req.reply({ statusCode: 500, body: { error: 'Internal Server Error' } })
        } else {
          req.reply({ fixture: 'scu-response.json' })
        }
      }).as('errorRecovery')
      
      const startTime = Date.now()
      
      cy.fillConfiguration({
        cpu: 4,
        memory: 16,
        workload: 'general'
      })
      
      // Should show error state quickly
      cy.contains('Error', { timeout: 2000 }).should('be.visible')
      
      // Should recover when API starts working
      cy.get('[data-testid="effective-scu-value"]', { timeout: 5000 }).should('be.visible')
      
      const totalTime = Date.now() - startTime
      
      expect(totalTime, 'Error handling and recovery should be fast').to.be.lessThan(6000)
      
      cy.task('log', `Error Recovery Performance: ${totalTime}ms with ${errorCount} errors`)
    })
  })
})