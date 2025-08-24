import { test, expect } from '@playwright/test';

test.describe('Performance Budget Tests', () => {
  test('page load performance within 2s budget', async ({ page }) => {
    const startTime = Date.now();
    
    // Navigate to homepage
    await page.goto('/', { waitUntil: 'networkidle' });
    
    const loadTime = Date.now() - startTime;
    
    // Assert page loads within 2 second budget
    expect(loadTime).toBeLessThan(2000);
    console.log(`Page load time: ${loadTime}ms`);
  });

  test('first contentful paint within budget', async ({ page }) => {
    await page.goto('/');
    
    // Measure First Contentful Paint
    const fcp = await page.evaluate(() => {
      return new Promise((resolve) => {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.name === 'first-contentful-paint') {
              resolve(entry.startTime);
            }
          }
        }).observe({ type: 'paint', buffered: true });
        
        // Fallback timeout
        setTimeout(() => resolve(0), 5000);
      });
    });
    
    expect(fcp).toBeLessThan(1500); // 1.5s budget for FCP
    console.log(`First Contentful Paint: ${fcp}ms`);
  });

  test('largest contentful paint within budget', async ({ page }) => {
    await page.goto('/');
    
    // Wait for LCP to stabilize
    await page.waitForTimeout(3000);
    
    const lcp = await page.evaluate(() => {
      return new Promise((resolve) => {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            resolve(entry.startTime);
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        
        setTimeout(() => resolve(0), 5000);
      });
    });
    
    expect(lcp).toBeLessThan(2500); // 2.5s budget for LCP
    console.log(`Largest Contentful Paint: ${lcp}ms`);
  });

  test('cumulative layout shift within budget', async ({ page }) => {
    await page.goto('/');
    
    // Wait for layout to stabilize
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    const cls = await page.evaluate(() => {
      return new Promise((resolve) => {
        let clsValue = 0;
        
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
            }
          }
          resolve(clsValue);
        }).observe({ type: 'layout-shift', buffered: true });
        
        setTimeout(() => resolve(clsValue), 3000);
      });
    });
    
    expect(cls).toBeLessThan(0.1); // CLS budget of 0.1
    console.log(`Cumulative Layout Shift: ${cls}`);
  });

  test('time to interactive within budget', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('/');
    
    // Wait for page to be fully interactive
    await page.waitForLoadState('networkidle');
    
    // Test interactivity by clicking main elements
    const scuDisplay = page.locator('[data-testid="scu-display"]');
    await expect(scuDisplay).toBeVisible();
    
    const vcpuSlider = page.locator('[data-testid="vcpu-slider"]');
    if (await vcpuSlider.isVisible()) {
      await vcpuSlider.focus();
    }
    
    const interactiveTime = Date.now() - startTime;
    
    expect(interactiveTime).toBeLessThan(3000); // 3s budget for TTI
    console.log(`Time to Interactive: ${interactiveTime}ms`);
  });

  test('SCU calculation response time', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const vcpuSlider = page.locator('[data-testid="vcpu-slider"]');
    const memorySlider = page.locator('[data-testid="memory-slider"]');
    
    // Measure SCU calculation response time
    const startTime = Date.now();
    
    await vcpuSlider.fill('8');
    await memorySlider.fill('32');
    
    // Wait for SCU value to update
    await page.waitForFunction(() => {
      const scuElement = document.querySelector('[data-testid="scu-value"]');
      return scuElement && parseFloat(scuElement.textContent || '0') > 0;
    }, { timeout: 5000 });
    
    const calculationTime = Date.now() - startTime;
    
    expect(calculationTime).toBeLessThan(1000); // 1s budget for SCU calculation
    console.log(`SCU calculation time: ${calculationTime}ms`);
  });

  test('network resource loading efficiency', async ({ page }) => {
    const resourceSizes: Record<string, number> = {};
    const resourceCount: Record<string, number> = {};
    
    // Monitor network requests
    page.on('response', (response) => {
      const url = response.url();
      const resourceType = response.request().resourceType();
      
      if (!resourceSizes[resourceType]) {
        resourceSizes[resourceType] = 0;
        resourceCount[resourceType] = 0;
      }
      
      resourceCount[resourceType]++;
      
      // Estimate size based on content-length header
      const contentLength = response.headers()['content-length'];
      if (contentLength) {
        resourceSizes[resourceType] += parseInt(contentLength);
      }
    });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    console.log('Resource loading summary:', {
      sizes: resourceSizes,
      counts: resourceCount,
    });
    
    // Check JavaScript bundle size (should be under 300kb as per bundlesize config)
    if (resourceSizes.script) {
      expect(resourceSizes.script).toBeLessThan(300 * 1024); // 300kb budget
    }
    
    // Check CSS size (should be under 50kb as per bundlesize config)
    if (resourceSizes.stylesheet) {
      expect(resourceSizes.stylesheet).toBeLessThan(50 * 1024); // 50kb budget
    }
    
    // Check total number of requests
    const totalRequests = Object.values(resourceCount).reduce((sum, count) => sum + count, 0);
    expect(totalRequests).toBeLessThan(50); // Reasonable request count budget
  });

  test('memory usage efficiency', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Measure memory usage after initial load
    const initialMemory = await page.evaluate(() => {
      if ('memory' in performance) {
        return (performance as any).memory.usedJSHeapSize;
      }
      return 0;
    });
    
    // Perform typical user interactions
    const vcpuSlider = page.locator('[data-testid="vcpu-slider"]');
    const memorySlider = page.locator('[data-testid="memory-slider"]');
    
    // Simulate multiple SCU calculations
    for (let i = 1; i <= 5; i++) {
      await vcpuSlider.fill(String(i * 2));
      await memorySlider.fill(String(i * 4));
      await page.waitForTimeout(500);
    }
    
    // Measure memory after interactions
    const finalMemory = await page.evaluate(() => {
      if ('memory' in performance) {
        return (performance as any).memory.usedJSHeapSize;
      }
      return 0;
    });
    
    if (initialMemory > 0 && finalMemory > 0) {
      const memoryIncrease = finalMemory - initialMemory;
      const memoryIncreaseMB = memoryIncrease / (1024 * 1024);
      
      console.log(`Memory usage increase: ${memoryIncreaseMB.toFixed(2)}MB`);
      
      // Memory increase should be reasonable (less than 10MB for typical interactions)
      expect(memoryIncreaseMB).toBeLessThan(10);
    }
  });

  test('API response time performance', async ({ page }) => {
    const apiResponseTimes: number[] = [];
    
    // Monitor API calls
    page.on('response', (response) => {
      const url = response.url();
      if (url.includes('/v0.9/effective_scu') || url.includes('/v1/')) {
        const timing = response.request().timing();
        if (timing) {
          const responseTime = timing.responseEnd - timing.requestStart;
          apiResponseTimes.push(responseTime);
        }
      }
    });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Trigger additional API calls
    const vcpuSlider = page.locator('[data-testid="vcpu-slider"]');
    const memorySlider = page.locator('[data-testid="memory-slider"]');
    
    await vcpuSlider.fill('6');
    await memorySlider.fill('24');
    await page.waitForTimeout(1000);
    
    if (apiResponseTimes.length > 0) {
      const avgResponseTime = apiResponseTimes.reduce((sum, time) => sum + time, 0) / apiResponseTimes.length;
      const maxResponseTime = Math.max(...apiResponseTimes);
      
      console.log(`Average API response time: ${avgResponseTime.toFixed(2)}ms`);
      console.log(`Max API response time: ${maxResponseTime.toFixed(2)}ms`);
      
      // API responses should be fast (under 500ms average, under 1s max)
      expect(avgResponseTime).toBeLessThan(500);
      expect(maxResponseTime).toBeLessThan(1000);
    }
  });

  test('rendering performance under load', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const vcpuSlider = page.locator('[data-testid="vcpu-slider"]');
    const memorySlider = page.locator('[data-testid="memory-slider"]');
    
    // Measure rendering performance during rapid interactions
    const renderTimes: number[] = [];
    
    for (let i = 1; i <= 10; i++) {
      const startTime = performance.now();
      
      await vcpuSlider.fill(String(i % 8 + 1));
      await memorySlider.fill(String((i % 16 + 1) * 4));
      
      // Wait for visual update
      await page.waitForTimeout(100);
      
      const renderTime = performance.now() - startTime;
      renderTimes.push(renderTime);
    }
    
    const avgRenderTime = renderTimes.reduce((sum, time) => sum + time, 0) / renderTimes.length;
    const maxRenderTime = Math.max(...renderTimes);
    
    console.log(`Average render time: ${avgRenderTime.toFixed(2)}ms`);
    console.log(`Max render time: ${maxRenderTime.toFixed(2)}ms`);
    
    // Rendering should be smooth (under 100ms average, under 200ms max)
    expect(avgRenderTime).toBeLessThan(100);
    expect(maxRenderTime).toBeLessThan(200);
  });
});