/**
 * P-3.7 Load Testing Script
 * 
 * Comprehensive load testing for P-3.7 sprint completion:
 * - 800 RPS target with proper staging
 * - API endpoint stress testing
 * - Response time P95 validation
 * - Error rate monitoring
 * - Resource utilization tracking
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';
import { randomItem, randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.2.0/index.js';

// Custom metrics for P-3.7 validation
const scuCalculationTrend = new Trend('scu_calculation_duration');
const wemCoefficientsTrend = new Trend('wem_coefficients_duration');
const sfCurveParamsTrend = new Trend('sf_curve_params_duration');
const provisionContextTrend = new Trend('provision_context_duration');
const recommendationsTrend = new Trend('recommendations_duration');

const errorRate = new Rate('error_rate');
const apiTimeoutRate = new Rate('api_timeout_rate');
const constraintViolationCounter = new Counter('wem_constraint_violations');

// Load test configuration for P-3.7 requirements
export const options = {
  stages: [
    // Ramp-up phase
    { duration: '2m', target: 100 },   // Warm up to 100 RPS
    { duration: '3m', target: 300 },   // Scale to 300 RPS
    { duration: '5m', target: 600 },   // Approach target
    { duration: '10m', target: 800 },  // Target 800 RPS load
    { duration: '5m', target: 800 },   // Sustain peak load
    { duration: '3m', target: 300 },   // Scale down
    { duration: '2m', target: 0 },     // Ramp down
  ],
  
  thresholds: {
    // P95 response time requirements
    'http_req_duration': ['p(95)<150'],
    'http_req_duration{endpoint:scu_calculation}': ['p(95)<150'],
    'http_req_duration{endpoint:wem_coefficients}': ['p(95)<100'],
    'http_req_duration{endpoint:sf_curve_params}': ['p(95)<120'],
    'http_req_duration{endpoint:provision_context}': ['p(95)<80'],
    'http_req_duration{endpoint:recommendations}': ['p(95)<200'],
    
    // Error rate thresholds
    'http_req_failed': ['rate<0.01'], // Less than 1% error rate
    'error_rate': ['rate<0.01'],
    'api_timeout_rate': ['rate<0.005'], // Less than 0.5% timeout rate
    
    // WEM constraint validation
    'wem_constraint_violations': ['count<10'], // Less than 10 violations during entire test
    
    // Throughput requirements
    'http_reqs': ['rate>750'], // Should maintain >750 RPS average
    
    // Response time distribution
    'http_req_duration': ['med<50', 'p(90)<100', 'p(99)<300'],
  },
  
  // Resource limits for load generators
  noConnectionReuse: false,
  userAgent: 'P3.7-LoadTest/1.0.0',
  
  // Distributed testing configuration
  ext: {
    loadimpact: {
      distribution: {
        'amazon:us:ashburn': { loadZone: 'amazon:us:ashburn', percent: 50 },
        'amazon:ie:dublin': { loadZone: 'amazon:ie:dublin', percent: 25 },
        'amazon:sg:singapore': { loadZone: 'amazon:sg:singapore', percent: 25 },
      },
    },
  },
};

// Base URL configuration
const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';
const API_VERSION = '/v0.9';
const API_V1 = '/v1';

// Test data configurations for realistic load
const WORKLOAD_TYPES = ['training', 'inference', 'hpc', 'etl', 'general', 'web', 'database'];
const PROVIDERS = ['aws', 'azure', 'gcp'];
const INSTANCE_TYPES = {
  aws: ['c5.xlarge', 'c5.2xlarge', 'm5.xlarge', 'm5.2xlarge', 'p4d.24xlarge'],
  azure: ['Standard_D4s_v3', 'Standard_D8s_v3', 'Standard_NC24ads_A100_v4'],
  gcp: ['n1-standard-4', 'n1-standard-8', 'a2-highgpu-8g']
};
const NETWORK_TYPES = ['infiniband', 'roce', 'ethernet'];
const TOPOLOGY_HINTS = ['local_vm', 'cluster_pg', 'bare_metal', 'distributed', 'flat', 'fat_tree', 'dragonfly'];

// Generate realistic configuration
function generateConfiguration() {
  const provider = randomItem(PROVIDERS);
  const instanceType = randomItem(INSTANCE_TYPES[provider]);
  
  return {
    vcpu: randomIntBetween(1, 64),
    memory: randomIntBetween(4, 512),
    workload_type: randomItem(WORKLOAD_TYPES),
    provider: provider,
    instance_type: instanceType,
    network_type: randomItem(NETWORK_TYPES),
    topology_hint: randomItem(TOPOLOGY_HINTS),
    bandwidth_down_gbps: randomIntBetween(1, 100),
    bandwidth_up_gbps: randomIntBetween(1, 100),
    storage_read_bw_gb_s: Math.random() * 10,
    storage_write_bw_gb_s: Math.random() * 5,
    storage_iops_k: randomIntBetween(1, 100),
    gpu_count: randomIntBetween(1, 8),
    use_cache: Math.random() > 0.2, // 80% cache usage
    cache_ttl: randomIntBetween(60, 3600)
  };
}

// SCU Calculation endpoint test
function testSCUCalculation() {
  const config = generateConfiguration();
  
  // Add WEM and SF features
  const payload = {
    ...config,
    wem_features: {
      cpu_request_ratio: Math.random() * 0.8 + 0.1,
      mem_request_ratio: Math.random() * 0.8 + 0.1,
      cpu_efficiency: Math.random() * 0.5 + 0.5,
      mem_efficiency: Math.random() * 0.5 + 0.5,
      mem_to_cpu_ratio: config.memory / config.vcpu,
      io_intensity: Math.random() * 0.3,
      resource_density: Math.random() * 0.3 + 0.7,
      instruction_efficiency: Math.random() * 0.2 + 0.8,
      resource_overhead: Math.random() * 0.2,
      hour_of_day: randomIntBetween(0, 23),
      day_of_week: randomIntBetween(0, 6),
      bandwidth_down_gbps: config.bandwidth_down_gbps,
      bandwidth_up_gbps: config.bandwidth_up_gbps
    },
    sf_features: {
      parallel_ratio: Math.random() * 0.5 + 0.5,
      scaling_efficiency: Math.random() * 0.3 + 0.7,
      memory_pressure: Math.random() * 0.6,
      cpu_saturation: Math.random() * 0.8,
      sequential_fraction: Math.random() * 0.3,
      parallel_fraction: Math.random() * 0.7 + 0.3,
      comm_overhead: Math.random() * 0.2,
      sync_penalty: Math.random() * 0.1,
      compute_intensity: Math.random() * 0.3 + 0.7,
      memory_bound: Math.random() * 0.4,
      theoretical_speedup: Math.random() * 5 + 1
    },
    base_scu: Math.random() * 10 + 1
  };
  
  const startTime = Date.now();
  const response = http.post(`${BASE_URL}${API_VERSION}/effective-scu`, JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json',
    },
    tags: { endpoint: 'scu_calculation' },
    timeout: '5s'
  });
  
  const duration = Date.now() - startTime;
  scuCalculationTrend.add(duration);
  
  const success = check(response, {
    'SCU calculation status is 200': (r) => r.status === 200,
    'SCU response time < 150ms': (r) => r.timings.duration < 150,
    'SCU response has effective_scu': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.effective_scu !== undefined;
      } catch (e) {
        return false;
      }
    },
    'WEM constraint satisfied (≤ 1.0)': (r) => {
      try {
        const body = JSON.parse(r.body);
        if (body.wem_prediction && body.wem_prediction.value > 1.0) {
          constraintViolationCounter.add(1);
          return false;
        }
        return true;
      } catch (e) {
        return false;
      }
    }
  });
  
  if (!success || response.status !== 200) {
    errorRate.add(1);
    if (response.timings.duration > 5000) {
      apiTimeoutRate.add(1);
    }
  } else {
    errorRate.add(0);
  }
  
  return response;
}

// WEM Coefficients endpoint test
function testWEMCoefficients() {
  const config = generateConfiguration();
  
  const payload = {
    workload_type: config.workload_type,
    vcpu: config.vcpu,
    memory: config.memory,
    provider: config.provider,
    instance_type: config.instance_type,
    network_type: config.network_type,
    topology_hint: config.topology_hint,
    bandwidth_down_gbps: config.bandwidth_down_gbps,
    bandwidth_up_gbps: config.bandwidth_up_gbps,
    storage_read_bw_gb_s: config.storage_read_bw_gb_s,
    storage_write_bw_gb_s: config.storage_write_bw_gb_s,
    storage_iops_k: config.storage_iops_k
  };
  
  const startTime = Date.now();
  const response = http.post(`${BASE_URL}${API_V1}/wem_coefficients`, JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json',
    },
    tags: { endpoint: 'wem_coefficients' },
    timeout: '3s'
  });
  
  const duration = Date.now() - startTime;
  wemCoefficientsTrend.add(duration);
  
  check(response, {
    'WEM coefficients status is 200': (r) => r.status === 200,
    'WEM response time < 100ms': (r) => r.timings.duration < 100,
    'WEM has all coefficient components': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.coefficients &&
               body.coefficients.instruction_efficiency !== undefined &&
               body.coefficients.allocation_efficiency !== undefined &&
               body.coefficients.memory_efficiency !== undefined &&
               body.coefficients.overhead_efficiency !== undefined;
      } catch (e) {
        return false;
      }
    },
    'WEM product ≤ 1.0': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.wem_product <= 1.0;
      } catch (e) {
        return false;
      }
    }
  });
  
  return response;
}

// SF Curve Parameters endpoint test
function testSFCurveParams() {
  const config = generateConfiguration();
  
  const payload = {
    workload_type: config.workload_type,
    provider: config.provider,
    instance_type: config.instance_type,
    gpu_counts: [1, 2, 4, 8, 16, 32, 64]
  };
  
  const startTime = Date.now();
  const response = http.post(`${BASE_URL}${API_V1}/sf_curve_params`, JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json',
    },
    tags: { endpoint: 'sf_curve_params' },
    timeout: '4s'
  });
  
  const duration = Date.now() - startTime;
  sfCurveParamsTrend.add(duration);
  
  check(response, {
    'SF curve status is 200': (r) => r.status === 200,
    'SF response time < 120ms': (r) => r.timings.duration < 120,
    'SF has curve data': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.curve_data && Array.isArray(body.curve_data) && body.curve_data.length > 0;
      } catch (e) {
        return false;
      }
    },
    'SF scaling factors are realistic': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.curve_data.every(point => 
          point.scalingFactor >= 0 && point.scalingFactor <= point.gpuCount + 1
        );
      } catch (e) {
        return false;
      }
    }
  });
  
  return response;
}

// Provision Context endpoint test
function testProvisionContext() {
  const config = generateConfiguration();
  
  const startTime = Date.now();
  const response = http.post(`${BASE_URL}${API_V1}/provision/context`, JSON.stringify(config), {
    headers: {
      'Content-Type': 'application/json',
    },
    tags: { endpoint: 'provision_context' },
    timeout: '2s'
  });
  
  const duration = Date.now() - startTime;
  provisionContextTrend.add(duration);
  
  check(response, {
    'Provision context status is 200': (r) => r.status === 200,
    'Provision response time < 80ms': (r) => r.timings.duration < 80,
    'Provision has context data': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.provisioning_context !== undefined;
      } catch (e) {
        return false;
      }
    }
  });
  
  return response;
}

// Recommendations endpoint test
function testRecommendations() {
  const config = generateConfiguration();
  
  const payload = {
    workload_type: config.workload_type,
    vcpu_min: Math.max(1, config.vcpu - 2),
    vcpu_max: config.vcpu + 4,
    memory_min: Math.max(4, config.memory - 8),
    memory_max: config.memory + 16,
    max_price_hour: Math.random() * 5 + 0.5,
    carbon_neutral_only: Math.random() > 0.5,
    bare_metal_only: Math.random() > 0.8,
    limit: randomIntBetween(5, 20)
  };
  
  const startTime = Date.now();
  const response = http.get(`${BASE_URL}${API_V1}/recommendations?${Object.entries(payload)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&')}`, {
    headers: {
      'Accept': 'application/json',
    },
    tags: { endpoint: 'recommendations' },
    timeout: '6s'
  });
  
  const duration = Date.now() - startTime;
  recommendationsTrend.add(duration);
  
  check(response, {
    'Recommendations status is 200': (r) => r.status === 200,
    'Recommendations response time < 200ms': (r) => r.timings.duration < 200,
    'Recommendations has data': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.recommendations !== undefined && Array.isArray(body.recommendations);
      } catch (e) {
        return false;
      }
    },
    'Price freshness summary present': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.price_freshness_summary !== undefined;
      } catch (e) {
        return false;
      }
    }
  });
  
  return response;
}

// Main load test scenario
export default function () {
  // Weighted distribution of endpoints based on expected usage
  const endpointWeights = {
    scu_calculation: 0.4,    // 40% - primary calculation endpoint
    wem_coefficients: 0.2,   // 20% - component breakdown
    sf_curve_params: 0.15,   // 15% - scaling analysis
    provision_context: 0.15, // 15% - provisioning info
    recommendations: 0.1     // 10% - provider recommendations
  };
  
  const random = Math.random();
  
  if (random < endpointWeights.scu_calculation) {
    testSCUCalculation();
  } else if (random < endpointWeights.scu_calculation + endpointWeights.wem_coefficients) {
    testWEMCoefficients();
  } else if (random < endpointWeights.scu_calculation + endpointWeights.wem_coefficients + endpointWeights.sf_curve_params) {
    testSFCurveParams();
  } else if (random < 0.9) {
    testProvisionContext();
  } else {
    testRecommendations();
  }
  
  // Realistic user think time
  sleep(Math.random() * 0.5 + 0.1); // 100-600ms between requests
}

// Setup function run once before load test
export function setup() {
  console.log('Starting P-3.7 Load Test');
  console.log(`Target: 800 RPS sustained load`);
  console.log(`Base URL: ${BASE_URL}`);
  
  // Health check before starting load test
  const healthCheck = http.get(`${BASE_URL}${API_VERSION}/health`);
  if (healthCheck.status !== 200) {
    throw new Error(`Health check failed: ${healthCheck.status}`);
  }
  
  console.log('Health check passed - starting load test');
  return { startTime: Date.now() };
}

// Teardown function run once after load test
export function teardown(data) {
  const duration = (Date.now() - data.startTime) / 1000;
  console.log(`Load test completed in ${duration.toFixed(2)} seconds`);
  
  // Log summary metrics
  console.log('=== P-3.7 Load Test Summary ===');
  console.log(`Target RPS: 800`);
  console.log(`Test duration: ${duration.toFixed(2)}s`);
  console.log('Check thresholds for detailed metrics');
}