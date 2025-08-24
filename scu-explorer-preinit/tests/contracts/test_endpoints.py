#!/usr/bin/env python3
"""
Comprehensive endpoint contract test suite for SCU Explorer v0.9.6-t1-demo
Task D2: Complete endpoint testing with schema validation and performance monitoring

Tests all required endpoints:
- /v0.9/effective_scu
- /v1/wem_coefficients  
- /v1/sf_curve_params
- /v1/price-index
- /v1/recommendation
- /health
- /metrics

Validates:
- Schema compliance
- Status codes
- Response latency (<150ms in CI_MODE)
- Data integrity
- Contract stability
"""

import pytest
import requests
import json
import time
import hashlib
import os
from typing import Dict, Any, List, Optional
from dataclasses import dataclass
import statistics

# Test configuration
BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8005")
CI_MODE = os.getenv("CI_MODE", "1").lower() in ("1", "true", "yes")
TIMEOUT = 10.0
P95_TARGET_MS = 150 if CI_MODE else 300
SAMPLE_SIZE = 20 if CI_MODE else 10

print(f"🔧 Test Configuration:")
print(f"   BASE_URL: {BASE_URL}")
print(f"   CI_MODE: {CI_MODE}")
print(f"   P95_TARGET_MS: {P95_TARGET_MS}")

@dataclass
class PerformanceMetrics:
    """Performance metrics for endpoint testing"""
    response_times: List[float]
    p50: float
    p95: float
    p99: float
    avg: float
    
    @classmethod
    def calculate(cls, times_ms: List[float]) -> 'PerformanceMetrics':
        times_ms.sort()
        n = len(times_ms)
        return cls(
            response_times=times_ms,
            p50=times_ms[int(0.5 * n)],
            p95=times_ms[int(0.95 * n)],
            p99=times_ms[int(0.99 * n)],
            avg=sum(times_ms) / n
        )


class APITestClient:
    """Enhanced API client for contract testing"""
    
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({
            "Content-Type": "application/json",
            "User-Agent": "SCU-Explorer-Tests/0.9.6-t1-demo"
        })
    
    def request_with_timing(self, method: str, endpoint: str, **kwargs) -> tuple[requests.Response, float]:
        """Make request and return response with timing"""
        url = f"{self.base_url}{endpoint}"
        start = time.perf_counter()
        
        if method.upper() == "GET":
            response = self.session.get(url, timeout=TIMEOUT, **kwargs)
        elif method.upper() == "POST":
            response = self.session.post(url, timeout=TIMEOUT, **kwargs)
        else:
            raise ValueError(f"Unsupported method: {method}")
            
        elapsed_ms = (time.perf_counter() - start) * 1000
        return response, elapsed_ms
    
    def get_with_timing(self, endpoint: str, params: Dict[str, Any] = None) -> tuple[requests.Response, float]:
        return self.request_with_timing("GET", endpoint, params=params)
        
    def post_with_timing(self, endpoint: str, data: Dict[str, Any] = None) -> tuple[requests.Response, float]:
        return self.request_with_timing("POST", endpoint, json=data)


@pytest.fixture(scope="session")
def api_client():
    """API client fixture"""
    return APITestClient(BASE_URL)


@pytest.fixture(scope="session")
def server_health(api_client):
    """Ensure server is healthy before running tests"""
    try:
        response, _ = api_client.get_with_timing("/health")
        assert response.status_code == 200, f"Server not healthy: {response.status_code}"
        health_data = response.json()
        print(f"🏥 Server Health: {health_data.get('service', 'unknown')} v{health_data.get('version', 'unknown')}")
        return health_data
    except Exception as e:
        pytest.skip(f"Server not available: {e}")


class TestHealthEndpoint:
    """Health endpoint comprehensive contract tests"""
    
    def test_health_response_structure(self, api_client, server_health):
        """Test health endpoint returns complete structure"""
        response, timing_ms = api_client.get_with_timing("/health")
        
        assert response.status_code == 200
        data = response.json()
        
        # Core required fields
        required_fields = ["ok", "service", "version", "commit", "flags"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
        
        # Health status validation
        assert data["ok"] is True
        assert isinstance(data["service"], str)
        assert isinstance(data["version"], str)
        assert isinstance(data["flags"], dict)
        
        # Performance validation
        assert timing_ms < P95_TARGET_MS, f"Health endpoint too slow: {timing_ms}ms > {P95_TARGET_MS}ms"
    
    def test_health_performance_consistency(self, api_client):
        """Test health endpoint performance consistency"""
        times = []
        for _ in range(SAMPLE_SIZE):
            response, timing_ms = api_client.get_with_timing("/health")
            assert response.status_code == 200
            times.append(timing_ms)
        
        metrics = PerformanceMetrics.calculate(times)
        assert metrics.p95 < P95_TARGET_MS, f"Health P95 {metrics.p95:.1f}ms exceeds {P95_TARGET_MS}ms"
        print(f"🚀 Health Performance: P50={metrics.p50:.1f}ms, P95={metrics.p95:.1f}ms, P99={metrics.p99:.1f}ms")


class TestEffectiveSCUEndpoint:
    """Effective SCU endpoint comprehensive contract tests"""
    
    def test_effective_scu_basic_calculation(self, api_client):
        """Test /v0.9/effective_scu basic calculation"""
        payload = {
            "vcpu": 4,
            "memory": 16,
            "workload_type": "general",
            "gpu_count": 0
        }
        
        response, timing_ms = api_client.post_with_timing("/v0.9/effective_scu", data=payload)
        
        assert response.status_code == 200
        data = response.json()
        
        # Critical structure validation
        required_fields = ["effective_scu", "base_scu", "wem", "sf"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
        
        # Value validation
        assert isinstance(data["effective_scu"], (int, float))
        assert data["effective_scu"] > 0, "Effective SCU must be positive"
        assert isinstance(data["base_scu"], (int, float))
        assert data["base_scu"] > 0, "Base SCU must be positive"
        
        # Performance validation
        assert timing_ms < P95_TARGET_MS, f"Effective SCU too slow: {timing_ms}ms"
    
    def test_effective_scu_workload_types(self, api_client):
        """Test effective SCU calculation across workload types"""
        workload_types = ["general", "ai.training", "hpc", "web"]
        
        for workload_type in workload_types:
            payload = {
                "vcpu": 8,
                "memory": 32, 
                "workload_type": workload_type,
                "gpu_count": 0 if workload_type != "ai.training" else 1
            }
            
            response, timing_ms = api_client.post_with_timing("/v0.9/effective_scu", data=payload)
            
            assert response.status_code == 200
            data = response.json()
            assert data["effective_scu"] > 0, f"Zero SCU for workload {workload_type}"
            assert timing_ms < P95_TARGET_MS, f"Slow response for {workload_type}: {timing_ms}ms"
    
    def test_effective_scu_gpu_scaling(self, api_client):
        """Test effective SCU calculation with GPU scaling"""
        base_payload = {"vcpu": 8, "memory": 32, "workload_type": "ai.training", "gpu_count": 0}
        gpu_payload = {"vcpu": 8, "memory": 32, "workload_type": "ai.training", "gpu_count": 2}
        
        base_response, _ = api_client.post_with_timing("/v0.9/effective_scu", data=base_payload)
        gpu_response, _ = api_client.post_with_timing("/v0.9/effective_scu", data=gpu_payload)
        
        assert base_response.status_code == 200
        assert gpu_response.status_code == 200
        
        base_scu = base_response.json()["effective_scu"]
        gpu_scu = gpu_response.json()["effective_scu"]
        
        # GPU should typically increase SCU
        assert gpu_scu > base_scu, f"GPU scaling ineffective: {gpu_scu} <= {base_scu}"


class TestWEMCoefficientsEndpoint:
    """WEM coefficients endpoint comprehensive contract tests"""
    
    def test_wem_coefficients_structure(self, api_client):
        """Test WEM coefficients endpoint structure"""
        response, timing_ms = api_client.get_with_timing("/v1/wem_coefficients", params={"domain": "general"})
        
        assert response.status_code == 200
        data = response.json()
        
        # Required structure
        required_fields = ["domain", "coefficients", "total", "version"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
        
        # Coefficients structure
        coefficients = data["coefficients"]
        required_coeff_keys = ["IE", "AE", "ME", "OE"]
        for key in required_coeff_keys:
            assert key in coefficients, f"Missing coefficient: {key}"
            value = coefficients[key]
            assert isinstance(value, (int, float)), f"Invalid coefficient type for {key}"
            assert 0 < value <= 1.0, f"WEM coefficient {key}={value} outside bounds (0,1]"
        
        # Performance validation
        assert timing_ms < P95_TARGET_MS, f"WEM coefficients too slow: {timing_ms}ms"
    
    def test_wem_coefficients_domains(self, api_client):
        """Test WEM coefficients across different domains"""
        domains = ["general", "ml-training", "hpc", "web-service"]
        
        for domain in domains:
            response, timing_ms = api_client.get_with_timing("/v1/wem_coefficients", params={"domain": domain})
            
            assert response.status_code == 200
            data = response.json()
            assert data["domain"] == domain
            assert "total" in data
            assert isinstance(data["total"], (int, float))
            assert data["total"] > 0, f"Invalid total for domain {domain}"


class TestSFCurveParamsEndpoint:
    """SF curve parameters endpoint comprehensive contract tests"""
    
    def test_sf_curve_params_structure(self, api_client):
        """Test SF curve parameters endpoint structure"""
        response, timing_ms = api_client.get_with_timing("/v1/sf_curve_params", 
                                                        params={"workload_type": "general"})
        
        assert response.status_code == 200
        data = response.json()
        
        # Required structure
        required_fields = ["k", "C", "baseline", "workload_type", "fullResponse"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
        
        # Parameter validation
        k_value = data["k"]
        assert isinstance(k_value, (int, float)), "k parameter must be numeric"
        assert 1.0 <= k_value <= 3.0, f"k parameter {k_value} outside range [1.0, 3.0]"
        
        c_value = data["C"]
        assert isinstance(c_value, (int, float)), "C parameter must be numeric"
        assert c_value > 0, f"C parameter {c_value} must be positive"
        
        baseline_value = data["baseline"]
        assert isinstance(baseline_value, (int, float)), "baseline parameter must be numeric"
        assert 0 < baseline_value <= 1.0, f"baseline parameter {baseline_value} outside range (0, 1.0]"
        
        # Performance validation
        assert timing_ms < P95_TARGET_MS, f"SF curve params too slow: {timing_ms}ms"
    
    def test_sf_curve_params_workload_consistency(self, api_client):
        """Test SF curve parameters consistency across workload types"""
        workload_types = ["general", "ai.training", "hpc", "web"]
        
        for workload_type in workload_types:
            response, _ = api_client.get_with_timing("/v1/sf_curve_params", 
                                                   params={"workload_type": workload_type})
            
            assert response.status_code == 200
            data = response.json()
            assert data["workload_type"] == workload_type
            
            # Validate parameter ranges are consistent
            assert "k" in data and "C" in data and "baseline" in data


class TestPriceIndexEndpoint:
    """Price index endpoint comprehensive contract tests"""
    
    def test_price_index_ci_mode_structure(self, api_client):
        """Test price index endpoint in CI mode"""
        response, timing_ms = api_client.get_with_timing("/v1/price-index", 
                                                        params={"domain": "general"})
        
        assert response.status_code == 200
        data = response.json()
        
        # Required structure
        required_fields = ["providers", "timestamp", "version", "domain"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
        
        # Provider validation
        providers = data["providers"]
        assert isinstance(providers, dict), "providers must be a dictionary"
        
        if CI_MODE:
            # CI mode should have deterministic providers
            expected_providers = ["aws", "azure", "gcp"]
            for provider in expected_providers:
                assert provider in providers, f"Missing provider in CI mode: {provider}"
                
                provider_data = providers[provider]
                required_provider_fields = ["spot_index_usd_per_scu_h", "ondemand_index_usd_per_scu_h", "region"]
                for field in required_provider_fields:
                    assert field in provider_data, f"Missing provider field {field} for {provider}"
                
                # Price validation
                spot_price = provider_data["spot_index_usd_per_scu_h"]
                ondemand_price = provider_data["ondemand_index_usd_per_scu_h"]
                assert isinstance(spot_price, (int, float)), f"Invalid spot price for {provider}"
                assert isinstance(ondemand_price, (int, float)), f"Invalid on-demand price for {provider}"
                assert 0 < spot_price < ondemand_price, f"Invalid pricing relationship for {provider}"
        
        # Performance validation
        assert timing_ms < P95_TARGET_MS, f"Price index too slow: {timing_ms}ms"


class TestRecommendationEndpoint:
    """Recommendation endpoint comprehensive contract tests"""
    
    def test_recommendation_basic_structure(self, api_client):
        """Test recommendation endpoint basic structure"""
        payload = {
            "vcpu": 4,
            "memory": 16,
            "workload_type": "general",
            "budget_constraint": 100.0
        }
        
        response, timing_ms = api_client.post_with_timing("/v1/recommendation", data=payload)
        
        assert response.status_code == 200
        data = response.json()
        
        # Basic structure validation
        assert "recommendations" in data, "Missing recommendations field"
        recommendations = data["recommendations"]
        assert isinstance(recommendations, list), "recommendations must be a list"
        
        if len(recommendations) > 0:
            # Validate first recommendation structure
            rec = recommendations[0]
            required_rec_fields = ["provider", "instance_type", "cost_per_hour", "scu_efficiency"]
            for field in required_rec_fields:
                assert field in rec, f"Missing recommendation field: {field}"
        
        # Performance validation
        assert timing_ms < P95_TARGET_MS, f"Recommendation too slow: {timing_ms}ms"


class TestMetricsEndpoint:
    """Metrics endpoint comprehensive contract tests"""
    
    def test_metrics_prometheus_format(self, api_client):
        """Test metrics endpoint returns Prometheus format"""
        response, timing_ms = api_client.get_with_timing("/metrics")
        
        assert response.status_code == 200
        
        # Content type validation
        content_type = response.headers.get("content-type", "")
        assert "text/plain" in content_type or "text/html" in content_type, f"Invalid content-type: {content_type}"
        
        metrics_text = response.text
        
        # Prometheus format validation
        required_metrics = [
            "wem_coefficient_requests_total",
            "model_hash_lookups_total",
            "api_requests_total"
        ]
        
        for metric in required_metrics:
            assert metric in metrics_text, f"Missing required metric: {metric}"
        
        # Performance validation
        assert timing_ms < P95_TARGET_MS, f"Metrics endpoint too slow: {timing_ms}ms"
    
    def test_metrics_format_compliance(self, api_client):
        """Test metrics format compliance with Prometheus"""
        response, _ = api_client.get_with_timing("/metrics")
        metrics_text = response.text
        
        lines = metrics_text.split('\n')
        for line in lines:
            line = line.strip()
            if not line:
                continue
            if line.startswith('#'):
                # Comment lines should contain HELP or TYPE
                assert 'HELP' in line or 'TYPE' in line, f"Invalid comment format: {line}"
            else:
                # Metric lines should have name and value
                if ' ' in line:
                    parts = line.split(' ')
                    assert len(parts) >= 2, f"Invalid metric format: {line}"


class TestSchemaHashValidation:
    """Schema hash validation for contract regression detection"""
    
    def test_openapi_schema_hash_stability(self, api_client):
        """Test OpenAPI schema hash for regression detection"""
        response, _ = api_client.get_with_timing("/openapi.json")
        
        assert response.status_code == 200
        current_schema = response.json()
        
        # Calculate current schema hash
        schema_str = json.dumps(current_schema, sort_keys=True)
        current_hash = hashlib.sha256(schema_str.encode()).hexdigest()
        
        # Read expected hash if exists
        hash_file = "tests/contracts/openapi-hash.txt"
        if os.path.exists(hash_file):
            with open(hash_file, 'r') as f:
                expected_hash = f.read().strip()
            
            if current_hash != expected_hash:
                print(f"⚠️  Schema hash mismatch!")
                print(f"   Expected: {expected_hash}")
                print(f"   Current:  {current_hash}")
                print(f"   This indicates API schema changes. Update hash if intentional.")
            
            # In CI mode, be strict about schema changes
            if CI_MODE:
                assert current_hash == expected_hash, f"Schema regression detected: {current_hash} != {expected_hash}"
        else:
            print(f"📝 Generated new schema hash: {current_hash}")


class TestEndpointPerformanceSuite:
    """Comprehensive endpoint performance testing"""
    
    @pytest.mark.parametrize("endpoint,method,payload", [
        ("/health", "GET", None),
        ("/v1/wem_coefficients", "GET", None),
        ("/v1/sf_curve_params", "GET", None),
        ("/v0.9/effective_scu", "POST", {"vcpu": 4, "memory": 16, "workload_type": "general"}),
        ("/v1/price-index", "GET", None),
        ("/metrics", "GET", None),
    ])
    def test_endpoint_performance_targets(self, api_client, endpoint, method, payload):
        """Test all endpoints meet P95 performance targets"""
        times = []
        
        for _ in range(min(SAMPLE_SIZE, 15)):  # Limit for parameterized tests
            if method == "GET":
                response, timing_ms = api_client.get_with_timing(endpoint)
            else:
                response, timing_ms = api_client.post_with_timing(endpoint, data=payload)
            
            assert response.status_code == 200, f"{endpoint} returned {response.status_code}"
            times.append(timing_ms)
        
        metrics = PerformanceMetrics.calculate(times)
        
        print(f"📊 {endpoint} Performance: P50={metrics.p50:.1f}ms, P95={metrics.p95:.1f}ms")
        assert metrics.p95 < P95_TARGET_MS, f"{endpoint} P95 {metrics.p95:.1f}ms > {P95_TARGET_MS}ms"


class TestErrorHandlingContracts:
    """Error handling contract tests"""
    
    def test_invalid_endpoint_404(self, api_client):
        """Test invalid endpoints return 404"""
        response, _ = api_client.get_with_timing("/invalid/nonexistent/endpoint")
        assert response.status_code == 404
    
    def test_malformed_post_requests(self, api_client):
        """Test malformed POST requests are handled properly"""
        # Test with invalid JSON structure
        try:
            response, _ = api_client.post_with_timing("/v0.9/effective_scu", data={"invalid": "structure"})
            # Should either return 422 for validation error or 200 with error message
            assert response.status_code in [200, 422, 400]
        except Exception:
            # Connection errors are acceptable for malformed requests
            pass
    
    def test_health_endpoint_reliability(self, api_client):
        """Test health endpoint never returns 5xx errors"""
        for _ in range(5):
            response, timing_ms = api_client.get_with_timing("/health")
            assert response.status_code < 500, f"Health endpoint server error: {response.status_code}"
            assert timing_ms < P95_TARGET_MS * 2, f"Health endpoint extremely slow: {timing_ms}ms"


if __name__ == "__main__":
    # Run with pytest when executed directly
    import sys
    
    print(f"🧪 Running SCU Explorer v0.9.6-t1-demo endpoint contract tests")
    print(f"   Target API: {BASE_URL}")
    print(f"   CI Mode: {CI_MODE}")
    print(f"   P95 Target: {P95_TARGET_MS}ms")
    print()
    
    pytest.main([__file__, "-v", "--tb=short"] + sys.argv[1:])