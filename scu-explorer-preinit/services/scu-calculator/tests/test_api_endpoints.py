"""
Integration tests for SCU Calculator API endpoints
Tests all REST endpoints with various scenarios
"""

import pytest
import json
from datetime import datetime

from app.models.scu_models import WorkloadType, Provider


class TestHealthEndpoint:
    """Test health check endpoint"""
    
    def test_health_check_success(self, client):
        """Test health endpoint returns success"""
        response = client.get("/health")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["status"] == "healthy"
        assert "version" in data
        assert "uptime_seconds" in data
        assert "redis_connected" in data
        assert "model_loaded" in data
        assert "cache_stats" in data


class TestSCUCalculationEndpoint:
    """Test SCU calculation endpoint"""
    
    def test_calculate_scu_basic(self, client, basic_scu_request):
        """Test basic SCU calculation"""
        response = client.post("/v1/calculate-scu", json=basic_scu_request.dict())
        
        assert response.status_code == 200
        data = response.json()
        
        # Validate response structure
        assert data["success"] is True
        assert "request_id" in data
        assert "scu_breakdown" in data
        assert "confidence_interval" in data
        assert "performance" in data
        
        # Validate SCU breakdown
        breakdown = data["scu_breakdown"]
        assert breakdown["raw_scu"] > 0
        assert 0 < breakdown["wem"] <= 1
        assert 0 < breakdown["scaling_factor"] <= 1
        assert breakdown["final_scu"] > 0
        assert breakdown["final_scu"] == breakdown["raw_scu"] * breakdown["wem"] * breakdown["scaling_factor"]
        
        # Validate WEM components
        wem_components = breakdown["wem_components"]
        for component in ["instruction_efficiency", "allocation_efficiency", "memory_efficiency", "orchestration_efficiency"]:
            assert 0 < wem_components[component] <= 1
        
        # Validate confidence interval
        ci = data["confidence_interval"]
        assert ci["lower_bound"] >= 0
        assert ci["upper_bound"] > ci["lower_bound"]
        assert 0.6 <= ci["confidence_level"] <= 0.99
        
        # Validate performance
        perf = data["performance"]
        assert perf["calculation_time_ms"] >= 0
        assert "model_version" in perf
        assert "coefficient_sha256" in perf
    
    def test_calculate_scu_gpu(self, client, gpu_scu_request):
        """Test SCU calculation with GPU"""
        response = client.post("/v1/calculate-scu", json=gpu_scu_request.dict())
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["success"] is True
        
        # GPU instances should have higher SCU values
        breakdown = data["scu_breakdown"]
        assert breakdown["final_scu"] > 3.0  # Should be significantly higher than CPU-only
    
    def test_calculate_scu_validation_errors(self, client):
        """Test validation errors for invalid requests"""
        # Test invalid CPU cores
        invalid_request = {
            "hardware": {
                "cpu_cores": -1,  # Invalid
                "memory_gb": 8,
                "gpu_count": 0,
                "gpu_memory_gb": 0
            },
            "workload": {
                "workload_type": "general"
            }
        }
        
        response = client.post("/v1/calculate-scu", json=invalid_request)
        assert response.status_code == 422
    
    def test_calculate_scu_performance(self, client, basic_scu_request, performance_thresholds):
        """Test SCU calculation performance meets requirements"""
        response = client.post("/v1/calculate-scu", json=basic_scu_request.dict())
        
        assert response.status_code == 200
        data = response.json()
        
        # Check response time is under threshold
        calc_time = data["performance"]["calculation_time_ms"]
        assert calc_time < performance_thresholds["max_calculation_time_ms"]
    
    @pytest.mark.parametrize("workload_type", [
        WorkloadType.GENERAL,
        WorkloadType.AI_TRAINING,
        WorkloadType.HPC,
        WorkloadType.WEB
    ])
    def test_calculate_scu_different_workloads(self, client, basic_scu_request, workload_type):
        """Test SCU calculation for different workload types"""
        request_data = basic_scu_request.dict()
        request_data["workload"]["workload_type"] = workload_type.value
        
        response = client.post("/v1/calculate-scu", json=request_data)
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        
        # Different workloads should produce different WEM values
        breakdown = data["scu_breakdown"]
        assert breakdown["wem"] > 0


class TestBatchCalculationEndpoint:
    """Test batch SCU calculation endpoint"""
    
    def test_batch_calculate_scu(self, client, batch_scu_requests):
        """Test batch SCU calculation"""
        response = client.post("/v1/calculate-scu/batch", json=batch_scu_requests.dict())
        
        assert response.status_code == 200
        data = response.json()
        
        # Validate batch response structure
        assert "batch_id" in data
        assert data["total_requests"] == len(batch_scu_requests.calculations)
        assert data["successful_calculations"] + data["failed_calculations"] == data["total_requests"]
        assert len(data["results"]) == data["total_requests"]
        assert data["total_time_ms"] > 0
    
    def test_batch_size_limit(self, client):
        """Test batch size limit enforcement"""
        # Create oversized batch (assuming max is 100)
        large_batch = {
            "calculations": [
                {
                    "hardware": {"cpu_cores": 4, "memory_gb": 8, "gpu_count": 0, "gpu_memory_gb": 0},
                    "workload": {"workload_type": "general"}
                }
            ] * 101  # Exceed limit
        }
        
        response = client.post("/v1/calculate-scu/batch", json=large_batch)
        assert response.status_code == 400


class TestInstanceLookupEndpoint:
    """Test instance lookup endpoints"""
    
    def test_get_instance_scu_aws(self, client):
        """Test AWS instance SCU lookup"""
        response = client.get("/v1/instance-scu/aws/c5.xlarge?workload_type=general")
        
        if response.status_code == 200:
            data = response.json()
            assert data["provider"] == "aws"
            assert data["instance_type"] == "c5.xlarge"
            assert data["workload_type"] == "general"
            assert data["scu_value"] > 0
            assert "hardware_specs" in data
            assert "all_workload_values" in data
        else:
            # If instance not found, should be 404
            assert response.status_code == 404
    
    def test_get_instance_scu_invalid_provider(self, client):
        """Test invalid provider returns 400"""
        response = client.get("/v1/instance-scu/invalid/instance")
        assert response.status_code == 400
    
    def test_get_instance_scu_not_found(self, client):
        """Test non-existent instance returns 404"""
        response = client.get("/v1/instance-scu/aws/non-existent-instance")
        assert response.status_code == 404


class TestInstanceListingEndpoint:
    """Test instance listing endpoints"""
    
    def test_list_all_instances(self, client):
        """Test listing all instances"""
        response = client.get("/v1/instances")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "instances" in data
        assert "count" in data
        assert isinstance(data["instances"], list)
        assert data["count"] >= 0
    
    def test_list_instances_by_provider(self, client):
        """Test listing instances by provider"""
        response = client.get("/v1/instances?provider=aws")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["provider"] == "aws"
        assert "instances" in data
    
    def test_list_gpu_instances_only(self, client):
        """Test listing GPU instances only"""
        response = client.get("/v1/instances?gpu_only=true")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "instances" in data
        # All returned instances should have GPU info
        for instance in data["instances"]:
            if "gpu_count" in instance:
                assert instance["gpu_count"] > 0


class TestSimilarInstancesEndpoint:
    """Test similar instances search endpoint"""
    
    def test_find_similar_instances(self, client):
        """Test finding similar instances"""
        response = client.get("/v1/similar-instances?cpu_cores=4&memory_gb=16&gpu_count=0")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "target_specs" in data
        assert "matches" in data
        assert "count" in data
        assert data["target_specs"]["cpu_cores"] == 4
        assert data["target_specs"]["memory_gb"] == 16


class TestWorkloadStatsEndpoint:
    """Test workload statistics endpoint"""
    
    def test_get_workload_stats(self, client):
        """Test workload statistics"""
        response = client.get("/v1/workload-stats?workload_type=general")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["workload_type"] == "general"
        assert "scu_statistics" in data
        
        stats = data["scu_statistics"]
        if stats["count"] > 0:
            assert stats["min"] >= 0
            assert stats["max"] >= stats["min"]
            assert stats["avg"] >= stats["min"]
            assert stats["avg"] <= stats["max"]


class TestMetricsEndpoint:
    """Test metrics endpoint"""
    
    def test_get_metrics(self, client):
        """Test metrics endpoint"""
        response = client.get("/v1/metrics")
        
        assert response.status_code == 200
        data = response.json()
        
        # Validate metrics structure
        required_fields = [
            "total_calculations", "successful_calculations", "failed_calculations",
            "cache_hits", "cache_misses", "avg_calculation_time_ms",
            "window_start", "window_end"
        ]
        
        for field in required_fields:
            assert field in data


class TestCacheEndpoints:
    """Test cache management endpoints"""
    
    def test_get_cache_stats(self, client):
        """Test cache statistics endpoint"""
        response = client.get("/v1/cache/stats")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "cache_statistics" in data
        assert "health_status" in data
    
    def test_flush_cache(self, client):
        """Test cache flush endpoint"""
        response = client.post("/v1/cache/flush")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "message" in data
        assert "deleted_entries" in data


class TestCatalogInfoEndpoint:
    """Test catalog information endpoint"""
    
    def test_get_catalog_info(self, client):
        """Test catalog information"""
        response = client.get("/v1/catalog-info")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "catalog_metadata" in data
        assert "validation_results" in data
        assert "coefficient_info" in data


class TestRootEndpoints:
    """Test root and informational endpoints"""
    
    def test_root_endpoint(self, client):
        """Test root endpoint provides service information"""
        response = client.get("/")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "service" in data
        assert "version" in data
        assert "capabilities" in data
        assert "endpoints" in data
        assert data["service"] == "scu-calculator"
    
    def test_version_endpoint(self, client):
        """Test version endpoint"""
        response = client.get("/version")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "service_version" in data
        assert "model_version" in data
        assert "coefficients_hash" in data
        assert "baseline_reference" in data


class TestErrorHandling:
    """Test error handling and edge cases"""
    
    def test_invalid_json(self, client):
        """Test invalid JSON handling"""
        response = client.post(
            "/v1/calculate-scu",
            data="invalid json",
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 422
    
    def test_missing_required_fields(self, client):
        """Test missing required fields"""
        response = client.post("/v1/calculate-scu", json={})
        assert response.status_code == 422
    
    def test_invalid_workload_type(self, client):
        """Test invalid workload type"""
        invalid_request = {
            "hardware": {"cpu_cores": 4, "memory_gb": 8, "gpu_count": 0, "gpu_memory_gb": 0},
            "workload": {"workload_type": "invalid_workload"}
        }
        
        response = client.post("/v1/calculate-scu", json=invalid_request)
        assert response.status_code == 422


class TestPerformanceRequirements:
    """Test performance requirements are met"""
    
    def test_calculation_latency(self, client, basic_scu_request):
        """Test calculation meets P95 latency requirement"""
        import time
        
        start_time = time.time()
        response = client.post("/v1/calculate-scu", json=basic_scu_request.dict())
        end_time = time.time()
        
        assert response.status_code == 200
        
        # Check total response time
        total_time_ms = (end_time - start_time) * 1000
        assert total_time_ms < 200  # Target P95 latency
        
        # Check reported calculation time
        data = response.json()
        calc_time = data["performance"]["calculation_time_ms"]
        assert calc_time < 200
    
    @pytest.mark.asyncio
    async def test_concurrent_calculations(self, client, basic_scu_request):
        """Test concurrent calculation handling"""
        import asyncio
        import httpx
        
        async def make_request():
            async with httpx.AsyncClient(app=client.app) as ac:
                response = await ac.post("/v1/calculate-scu", json=basic_scu_request.dict())
                return response
        
        # Run 10 concurrent requests
        tasks = [make_request() for _ in range(10)]
        responses = await asyncio.gather(*tasks)
        
        # All should succeed
        for response in responses:
            assert response.status_code == 200
            data = response.json()
            assert data["success"] is True