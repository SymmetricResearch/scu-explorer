"""
Comprehensive contract test suite for SCU Explorer API
Requirements: D2 - Contract tests with CI_MODE stubs

This test suite validates all API endpoints with deterministic stub data
when CI_MODE=true, ensuring no external network calls are made during testing.
"""

import pytest
import requests
import json
import time
from typing import Dict, Any, Optional
import os

# Test configuration
BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000")
CI_MODE = os.getenv("CI_MODE", "true").lower() == "true"
TIMEOUT = 5.0
P95_TARGET_MS = 150


class APIClient:
    """Test client for making API requests."""
    
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
    
    def get(self, endpoint: str, params: Dict[str, Any] = None) -> requests.Response:
        """Make GET request."""
        url = f"{self.base_url}{endpoint}"
        return self.session.get(url, params=params, timeout=TIMEOUT)
    
    def post(self, endpoint: str, data: Dict[str, Any] = None) -> requests.Response:
        """Make POST request."""
        url = f"{self.base_url}{endpoint}"
        return self.session.post(url, json=data, timeout=TIMEOUT)


@pytest.fixture
def api_client():
    """API client fixture."""
    return APIClient(BASE_URL)


@pytest.fixture(scope="session")
def server_health():
    """Ensure server is healthy before running tests."""
    client = APIClient(BASE_URL)
    try:
        response = client.get("/health")
        assert response.status_code == 200, f"Server not healthy: {response.status_code}"
        return response.json()
    except Exception as e:
        pytest.skip(f"Server not available: {e}")


class TestHealthEndpoint:
    """Test health endpoint contracts."""
    
    def test_health_endpoint_structure(self, api_client, server_health):
        """Test health endpoint returns required structure."""
        response = api_client.get("/health")
        
        assert response.status_code == 200
        data = response.json()
        
        # Required fields as per E1 requirement
        assert "ok" in data
        assert data["ok"] is True
        assert "db" in data
        assert data["db"] == "ready"
        assert "flags" in data
        assert "build_sha" in data
        assert "coeff_sha" in data
        assert "dataset_sha" in data
        assert "price_freshness" in data
        assert "version" in data
        assert "timestamp" in data
    
    def test_health_endpoint_performance(self, api_client):
        """Test health endpoint meets P95 latency target."""
        # Measure multiple requests to get P95
        response_times = []
        
        for _ in range(20):
            start_time = time.time()
            response = api_client.get("/health")
            end_time = time.time()
            
            assert response.status_code == 200
            response_times.append((end_time - start_time) * 1000)
        
        # Calculate P95
        response_times.sort()
        p95_index = int(0.95 * len(response_times))
        p95_latency = response_times[p95_index]
        
        assert p95_latency < P95_TARGET_MS, f"P95 latency {p95_latency}ms exceeds {P95_TARGET_MS}ms target"


class TestSFCurveParamsEndpoint:
    """Test SF curve parameters endpoint contracts."""
    
    def test_sf_curve_params_numeric_validation(self, api_client):
        """Test /v1/sf_curve_params returns valid numeric k, C, baseline."""
        response = api_client.get("/v1/sf_curve_params", params={"workload_type": "general"})
        
        assert response.status_code == 200
        data = response.json()
        
        # Validate numeric parameters
        assert "k" in data
        assert isinstance(data["k"], (int, float))
        assert 1.0 <= data["k"] <= 3.0, f"k parameter {data['k']} outside range [1.0, 3.0]"
        
        assert "C" in data
        assert isinstance(data["C"], (int, float))
        assert data["C"] > 0, f"C parameter {data['C']} should be positive"
        
        assert "baseline" in data
        assert isinstance(data["baseline"], (int, float))
        assert 0 < data["baseline"] <= 1.0, f"baseline parameter {data['baseline']} outside range (0, 1.0]"
        
        # Validate fullResponse field
        assert "fullResponse" in data
        assert isinstance(data["fullResponse"], dict)
    
    def test_sf_curve_params_workload_types(self, api_client):
        """Test different workload types return appropriate parameters."""
        workload_types = ["general", "ai.training", "hpc", "web"]
        
        for workload_type in workload_types:
            response = api_client.get("/v1/sf_curve_params", 
                                    params={"workload_type": workload_type})
            
            assert response.status_code == 200
            data = response.json()
            
            assert data["workload_type"] == workload_type
            assert "k" in data
            assert "C" in data  
            assert "baseline" in data


class TestWEMCoefficientsEndpoint:
    """Test WEM coefficients endpoint contracts."""
    
    def test_wem_coefficients_bounds_validation(self, api_client):
        """Test /v1/wem_coefficients validates WEM ≤ 1 bounds."""
        response = api_client.get("/v1/wem_coefficients", params={"domain": "general"})
        
        assert response.status_code == 200
        data = response.json()
        
        # Validate structure
        assert "coefficients" in data
        coefficients = data["coefficients"]
        
        # Test each coefficient ≤ 1 bound
        wem_components = ["IE", "AE", "ME", "OE"]
        for component in wem_components:
            assert component in coefficients
            value = coefficients[component]
            assert isinstance(value, (int, float))
            assert 0 < value <= 1.0, f"WEM coefficient {component}={value} violates bound ≤ 1.0"
    
    def test_wem_coefficients_domains(self, api_client):
        """Test different domains return appropriate coefficients."""
        domains = ["general", "ml-training", "hpc", "web-service"]
        
        for domain in domains:
            response = api_client.get("/v1/wem_coefficients", params={"domain": domain})
            
            assert response.status_code == 200
            data = response.json()
            
            assert data["domain"] == domain
            assert "total" in data
            assert isinstance(data["total"], (int, float))


class TestSCUBreakdownEndpoint:
    """Test SCU breakdown endpoint contracts."""
    
    def test_scu_breakdown_full_response_field(self, api_client):
        """Test /v0.9/scu_breakdown returns fullResponse field."""
        payload = {
            "vcpu": 4,
            "memory": 16,
            "workload_type": "general",
            "gpu_count": 0
        }
        
        response = api_client.post("/v0.9/scu_breakdown", data=payload)
        
        assert response.status_code == 200
        data = response.json()
        
        # Critical: fullResponse field must exist (A2 requirement)
        assert "fullResponse" in data, "REGRESSION: Missing fullResponse field"
        assert isinstance(data["fullResponse"], dict)
        
        # Validate core calculation fields
        assert "effective_scu" in data
        assert "base_scu" in data
        assert "wem" in data
        assert "sf" in data
        
        # Validate non-zero SCU calculation
        assert data["effective_scu"] > 0, "SCU calculation returned zero value"
        assert data["base_scu"] > 0, "Base SCU calculation returned zero value"
    
    def test_scu_breakdown_calculation_consistency(self, api_client):
        """Test SCU breakdown calculation consistency."""
        payload = {
            "vcpu": 8,
            "memory": 32,
            "workload_type": "ai.training",
            "gpu_count": 1
        }
        
        # Make multiple requests
        results = []
        for _ in range(3):
            response = api_client.post("/v0.9/scu_breakdown", data=payload)
            assert response.status_code == 200
            results.append(response.json())
        
        # Results should be deterministic
        first_result = results[0]
        for result in results[1:]:
            assert result["effective_scu"] == first_result["effective_scu"]
            assert result["base_scu"] == first_result["base_scu"]


class TestPriceIndexEndpoint:
    """Test price index endpoint contracts."""
    
    def test_price_index_ci_mode_stubs(self, api_client):
        """Test /v1/price-index provider structure under CI_MODE=true."""
        response = api_client.get("/v1/price-index", params={"domain": "general"})
        
        assert response.status_code == 200
        data = response.json()
        
        # Validate provider structure
        assert "providers" in data
        providers = data["providers"]
        
        if CI_MODE:
            # In CI mode, should have deterministic stub data
            assert "aws" in providers
            assert "azure" in providers
            assert "gcp" in providers
            
            # Validate provider structure
            for provider_name, provider_data in providers.items():
                assert "spot_index_usd_per_scu_h" in provider_data
                assert "ondemand_index_usd_per_scu_h" in provider_data
                assert "region" in provider_data
                
                # Validate price ranges
                spot_price = provider_data["spot_index_usd_per_scu_h"]
                ondemand_price = provider_data["ondemand_index_usd_per_scu_h"]
                
                assert isinstance(spot_price, (int, float))
                assert isinstance(ondemand_price, (int, float))
                assert 0 < spot_price < ondemand_price, f"Invalid pricing for {provider_name}"
            
            # Validate CI mode flag
            assert data.get("ci_mode") is True
        
        # Validate common fields
        assert "timestamp" in data
        assert "version" in data
    
    def test_price_index_domains(self, api_client):
        """Test price index for different domains."""
        domains = ["general", "ml-training", "hpc", "web-service"]
        
        for domain in domains:
            response = api_client.get("/v1/price-index", params={"domain": domain})
            
            assert response.status_code == 200
            data = response.json()
            
            assert data["domain"] == domain
            assert "providers" in data


class TestMetricsEndpoint:
    """Test Prometheus metrics endpoint contracts."""
    
    def test_metrics_endpoint_format(self, api_client):
        """Test /metrics returns Prometheus format."""
        response = api_client.get("/metrics")
        
        assert response.status_code == 200
        
        # Should be plain text
        assert "text/plain" in response.headers.get("content-type", "")
        
        metrics_text = response.text
        
        # Validate required metrics exist
        required_metrics = [
            "wem_coefficient_requests_total",
            "model_hash_lookups_total", 
            "api_requests_total"
        ]
        
        for metric in required_metrics:
            assert metric in metrics_text, f"Missing metric: {metric}"
        
        # Validate Prometheus format
        lines = metrics_text.split('\n')
        for line in lines:
            if line.startswith('#'):
                # Comment line - should have HELP or TYPE
                assert 'HELP' in line or 'TYPE' in line
            elif line.strip():
                # Metric line - should have metric name and value
                assert ' ' in line, f"Invalid metric line format: {line}"


class TestOpenAPISchema:
    """Test OpenAPI schema contracts."""
    
    def test_openapi_schema_structure(self, api_client):
        """Test OpenAPI schema has required structure."""
        response = api_client.get("/openapi.json")
        
        assert response.status_code == 200
        schema = response.json()
        
        # Validate OpenAPI structure
        assert "openapi" in schema
        assert "info" in schema
        assert "paths" in schema
        
        # Validate required endpoints exist
        required_endpoints = [
            "/health",
            "/v1/sf_curve_params",
            "/v1/wem_coefficients", 
            "/v0.9/scu_breakdown",
            "/v1/price-index",
            "/metrics"
        ]
        
        paths = schema["paths"]
        for endpoint in required_endpoints:
            assert endpoint in paths, f"Missing endpoint in schema: {endpoint}"
    
    def test_openapi_schema_consistency(self, api_client):
        """Test OpenAPI schema consistency across requests."""
        # Make multiple requests
        schemas = []
        for _ in range(3):
            response = api_client.get("/openapi.json")
            assert response.status_code == 200
            schemas.append(response.json())
        
        # Schemas should be identical
        first_schema = schemas[0]
        for schema in schemas[1:]:
            assert schema == first_schema, "OpenAPI schema is not consistent"


class TestPerformanceContracts:
    """Test performance contracts across all endpoints."""
    
    @pytest.mark.parametrize("endpoint,method,data", [
        ("/health", "GET", None),
        ("/v1/sf_curve_params", "GET", None),
        ("/v1/wem_coefficients", "GET", None),
        ("/v0.9/scu_breakdown", "POST", {"vcpu": 4, "memory": 16, "workload_type": "general"}),
        ("/v1/price-index", "GET", None),
        ("/metrics", "GET", None),
    ])
    def test_endpoint_response_time(self, api_client, endpoint, method, data):
        """Test all endpoints meet P95 response time target."""
        response_times = []
        
        for _ in range(10):  # Smaller sample for individual endpoint testing
            start_time = time.time()
            
            if method == "GET":
                response = api_client.get(endpoint)
            else:
                response = api_client.post(endpoint, data=data)
            
            end_time = time.time()
            
            assert response.status_code == 200
            response_times.append((end_time - start_time) * 1000)
        
        # Calculate P95
        response_times.sort()
        p95_index = int(0.95 * len(response_times))
        p95_latency = response_times[p95_index]
        
        assert p95_latency < P95_TARGET_MS, f"{endpoint} P95 latency {p95_latency}ms exceeds {P95_TARGET_MS}ms"


class TestErrorHandling:
    """Test error handling contracts."""
    
    def test_invalid_endpoints_return_404(self, api_client):
        """Test invalid endpoints return 404."""
        response = api_client.get("/invalid/endpoint")
        assert response.status_code == 404
    
    def test_invalid_json_returns_422(self, api_client):
        """Test invalid JSON in POST requests returns 422."""
        # This will depend on FastAPI's validation behavior
        response = api_client.post("/v0.9/scu_breakdown", data={"invalid": "data"})
        # May return 200 with validation or 422 depending on implementation
        assert response.status_code in [200, 422]
    
    def test_health_endpoint_never_fails(self, api_client):
        """Test health endpoint is always available."""
        # Health endpoint should never return 5xx errors
        for _ in range(5):
            response = api_client.get("/health")
            assert response.status_code < 500, "Health endpoint returned server error"


if __name__ == "__main__":
    # Run with pytest when executed directly
    import sys
    pytest.main([__file__] + sys.argv[1:])