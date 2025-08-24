#!/usr/bin/env python3
"""
Simple contract test runner to validate API endpoints.
Bypasses pytest conftest issues for basic contract validation.
"""

import requests
import json
import time
import sys
import os

# Test configuration
BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8009")
CI_MODE = os.getenv("CI_MODE", "true").lower() == "true"
TIMEOUT = 5.0

def test_health_endpoint():
    """Test health endpoint structure."""
    print("Testing health endpoint...")
    response = requests.get(f"{BASE_URL}/health", timeout=TIMEOUT)
    
    assert response.status_code == 200, f"Health endpoint failed: {response.status_code}"
    data = response.json()
    
    # Required fields
    required_fields = ["ok", "db", "flags", "build_sha", "coeff_sha", "dataset_sha", 
                      "price_freshness", "version", "timestamp"]
    for field in required_fields:
        assert field in data, f"Missing field: {field}"
    
    assert data["ok"] is True, "Health check not OK"
    assert data["db"] == "ready", "Database not ready"
    print("✅ Health endpoint passed")

def test_scu_breakdown():
    """Test SCU breakdown endpoint."""
    print("Testing SCU breakdown endpoint...")
    payload = {
        "vcpu": 4,
        "memory": 16,
        "workload_type": "general",
        "gpu_count": 0
    }
    
    response = requests.post(f"{BASE_URL}/v0.9/scu_breakdown", 
                           json=payload, timeout=TIMEOUT)
    
    assert response.status_code == 200, f"SCU breakdown failed: {response.status_code}"
    data = response.json()
    
    # Critical: fullResponse field must exist
    assert "fullResponse" in data, "REGRESSION: Missing fullResponse field"
    assert "effective_scu" in data, "Missing effective_scu"
    assert data["effective_scu"] > 0, "SCU calculation returned zero"
    print("✅ SCU breakdown endpoint passed")

def test_sf_curve_params():
    """Test SF curve parameters endpoint."""
    print("Testing SF curve parameters endpoint...")
    response = requests.get(f"{BASE_URL}/v1/sf_curve_params?workload_type=general", 
                          timeout=TIMEOUT)
    
    assert response.status_code == 200, f"SF curve params failed: {response.status_code}"
    data = response.json()
    
    # Validate numeric parameters
    assert "k" in data and isinstance(data["k"], (int, float))
    assert "C" in data and isinstance(data["C"], (int, float))
    assert "baseline" in data and isinstance(data["baseline"], (int, float))
    assert "fullResponse" in data, "Missing fullResponse field"
    
    # Validate ranges
    assert 1.0 <= data["k"] <= 3.0, f"k parameter {data['k']} out of range"
    assert 0 < data["baseline"] <= 1.0, f"baseline parameter {data['baseline']} out of range"
    print("✅ SF curve parameters endpoint passed")

def test_wem_coefficients():
    """Test WEM coefficients endpoint.""" 
    print("Testing WEM coefficients endpoint...")
    response = requests.get(f"{BASE_URL}/v1/wem_coefficients?domain=general", 
                          timeout=TIMEOUT)
    
    assert response.status_code == 200, f"WEM coefficients failed: {response.status_code}"
    data = response.json()
    
    # Validate structure
    assert "coefficients" in data, "Missing coefficients field"
    coefficients = data["coefficients"]
    
    # Test bounds ≤ 1
    wem_components = ["IE", "AE", "ME", "OE"]
    for component in wem_components:
        assert component in coefficients, f"Missing coefficient: {component}"
        value = coefficients[component]
        assert 0 < value <= 1.0, f"WEM coefficient {component}={value} violates bound ≤ 1.0"
    
    print("✅ WEM coefficients endpoint passed")

def test_price_index_ci_mode():
    """Test price index endpoint with CI_MODE stubs."""
    print("Testing price index endpoint...")
    response = requests.get(f"{BASE_URL}/v1/price-index?domain=general", 
                          timeout=TIMEOUT)
    
    assert response.status_code == 200, f"Price index failed: {response.status_code}"
    data = response.json()
    
    # Validate provider structure
    assert "providers" in data, "Missing providers field"
    providers = data["providers"]
    
    if CI_MODE:
        # Should have deterministic stub data
        assert "aws" in providers, "Missing AWS provider"
        assert data.get("ci_mode") is True, "Not in CI mode"
    
    print("✅ Price index endpoint passed")

def test_openapi_schema():
    """Test OpenAPI schema endpoint."""
    print("Testing OpenAPI schema endpoint...")
    response = requests.get(f"{BASE_URL}/openapi.json", timeout=TIMEOUT)
    
    assert response.status_code == 200, f"OpenAPI schema failed: {response.status_code}"
    schema = response.json()
    
    # Validate structure
    assert "openapi" in schema, "Missing openapi field"
    assert "info" in schema, "Missing info field"
    assert "paths" in schema, "Missing paths field"
    
    # Check required endpoints
    paths = schema["paths"]
    required_endpoints = ["/health", "/v1/sf_curve_params", "/v1/wem_coefficients",
                         "/v0.9/scu_breakdown", "/v1/price-index", "/metrics"]
    
    for endpoint in required_endpoints:
        assert endpoint in paths, f"Missing endpoint in schema: {endpoint}"
    
    print("✅ OpenAPI schema endpoint passed")

def test_metrics_endpoint():
    """Test Prometheus metrics endpoint."""
    print("Testing metrics endpoint...")
    response = requests.get(f"{BASE_URL}/metrics", timeout=TIMEOUT)
    
    assert response.status_code == 200, f"Metrics failed: {response.status_code}"
    
    # Should be plain text
    assert "text/plain" in response.headers.get("content-type", "")
    
    metrics_text = response.text
    required_metrics = ["wem_coefficient_requests_total", "model_hash_lookups_total", 
                       "api_requests_total"]
    
    for metric in required_metrics:
        assert metric in metrics_text, f"Missing metric: {metric}"
    
    print("✅ Metrics endpoint passed")

def test_performance():
    """Test response time performance."""
    print("Testing endpoint performance...")
    
    # Test health endpoint performance
    response_times = []
    for _ in range(5):
        start_time = time.time()
        response = requests.get(f"{BASE_URL}/health", timeout=TIMEOUT)
        end_time = time.time()
        
        assert response.status_code == 200
        response_times.append((end_time - start_time) * 1000)
    
    avg_response_time = sum(response_times) / len(response_times)
    max_response_time = max(response_times)
    
    # Should be under 150ms P95 target
    assert max_response_time < 150, f"Response time {max_response_time}ms exceeds 150ms target"
    
    print(f"✅ Performance test passed (avg: {avg_response_time:.1f}ms, max: {max_response_time:.1f}ms)")

def main():
    """Run all contract tests."""
    print("Starting API Contract Tests")
    print(f"Base URL: {BASE_URL}")
    print(f"CI Mode: {CI_MODE}")
    print("=" * 50)
    
    tests = [
        test_health_endpoint,
        test_scu_breakdown,
        test_sf_curve_params,
        test_wem_coefficients,
        test_price_index_ci_mode,
        test_openapi_schema,
        test_metrics_endpoint,
        test_performance
    ]
    
    passed = 0
    failed = 0
    
    for test in tests:
        try:
            test()
            passed += 1
        except Exception as e:
            print(f"❌ {test.__name__} failed: {e}")
            failed += 1
    
    print("=" * 50)
    print(f"Contract Tests Results: {passed} passed, {failed} failed")
    
    if failed > 0:
        print("❌ Contract tests FAILED")
        return 1
    else:
        print("✅ All contract tests PASSED")
        return 0

if __name__ == "__main__":
    sys.exit(main())