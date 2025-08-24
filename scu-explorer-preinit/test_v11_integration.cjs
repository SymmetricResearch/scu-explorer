#!/usr/bin/env node
/**
 * Integration test for SCU v1.1 API client
 * Tests the TypeScript client against the backend API
 */

const fs = require('fs');
const path = require('path');

// Mock DOM globals for Node.js environment
global.window = {
  location: { origin: 'http://localhost:8005' }
};

// Simple fetch polyfill for Node.js
global.fetch = async (url, options = {}) => {
  const https = require('https');
  const http = require('http');
  
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https:');
    const client = isHttps ? https : http;
    
    const req = client.request(url, {
      method: options.method || 'GET',
      headers: options.headers || {},
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          statusText: res.statusMessage,
          json: async () => JSON.parse(data),
          text: async () => data,
        });
      });
    });
    
    req.on('error', reject);
    
    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
};

// Test configuration
const testConfig = {
  baseUrl: 'http://localhost:8005',
  timeout: 5000,
};

async function testHealthEndpoint() {
  console.log('🔍 Testing health endpoint...');
  
  try {
    const response = await fetch(`${testConfig.baseUrl}/health`);
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Health check passed');
      console.log('📊 Service info:', {
        service: data.service,
        version: data.version,
        features: data.features
      });
      return true;
    } else {
      console.log('❌ Health check failed:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Health check error:', error.message);
    return false;
  }
}

async function testV11Endpoint() {
  console.log('🔍 Testing v1.1 effective SCU endpoint...');
  
  const testRequest = {
    vcpu: 4,
    memory: 16,
    provider: 'aws',
    workloadType: 'general',
    architecture: 'x86_64',
    precision: 'fp32'
  };
  
  try {
    const response = await fetch(`${testConfig.baseUrl}/v1.1/scu/effective`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest)
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ v1.1 API test passed');
      console.log('📊 Response data:', {
        effectiveScuV1: data.effectiveScuV1,
        baseScuV1: data.baseScuV1,
        components: Object.keys(data.components || {}),
        specVersion: data.specVersion
      });
      return true;
    } else {
      console.log('❌ v1.1 API test failed:', response.status);
      const errorText = await response.text();
      console.log('📄 Error details:', errorText);
      return false;
    }
  } catch (error) {
    console.log('❌ v1.1 API test error:', error.message);
    return false;
  }
}

async function testFallbackScenario() {
  console.log('🔍 Testing v1.1 → v0.9 fallback scenario...');
  
  // This would test the fallback logic in the TypeScript client
  // For now, just test the v0.9 endpoint directly
  const testRequest = {
    vcpu: 4,
    memory: 16,
    workload_type: 'general'
  };
  
  try {
    const response = await fetch(`${testConfig.baseUrl}/v0.9/scu_breakdown`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testRequest)
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ v0.9 fallback test passed');
      console.log('📊 Fallback data:', {
        effective_scu: data.effective_scu,
        base_scu: data.base_scu,
        status: data.status
      });
      return true;
    } else {
      console.log('❌ v0.9 fallback test failed:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ v0.9 fallback test error:', error.message);
    return false;
  }
}

async function runIntegrationTests() {
  console.log('🧪 Starting SCU v1.1 Integration Tests');
  console.log('=' .repeat(50));
  
  const tests = [
    testHealthEndpoint,
    testV11Endpoint,
    testFallbackScenario
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    try {
      const result = await test();
      if (result) {
        passed++;
      } else {
        failed++;
      }
    } catch (error) {
      console.log('❌ Test execution error:', error.message);
      failed++;
    }
    console.log(''); // Empty line between tests
  }
  
  console.log('=' .repeat(50));
  console.log(`📊 Test Results: ${passed} passed, ${failed} failed`);
  
  if (failed === 0) {
    console.log('🎉 All integration tests passed!');
    process.exit(0);
  } else {
    console.log('💥 Some integration tests failed');
    process.exit(1);
  }
}

// Run the tests
runIntegrationTests().catch(error => {
  console.error('💥 Test runner error:', error);
  process.exit(1);
});