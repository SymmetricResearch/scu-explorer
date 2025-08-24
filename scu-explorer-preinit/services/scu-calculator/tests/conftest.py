"""
Pytest configuration and fixtures for SCU Calculator tests
"""

import pytest
import asyncio
from unittest.mock import MagicMock
from fastapi.testclient import TestClient

from app.main import app
from app.models.scu_models import (
    SCUCalculationRequest, HardwareSpecs, WorkloadCharacteristics,
    WorkloadType, GPUType, ClusterConfiguration, TopologyType, Provider
)
from app.services.scu_calculator import SCUCalculationService
from app.services.cache_service import SCUCacheService
from app.services.instance_lookup import InstanceLookupService


@pytest.fixture(scope="session")
def event_loop():
    """Create an event loop for async tests"""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture
def client():
    """Test client for FastAPI app"""
    return TestClient(app)


@pytest.fixture
def mock_redis():
    """Mock Redis client for testing cache service"""
    mock = MagicMock()
    mock.ping.return_value = True
    mock.get.return_value = None
    mock.setex.return_value = True
    mock.delete.return_value = 1
    mock.keys.return_value = ["test:key:1", "test:key:2"]
    mock.info.return_value = {
        "used_memory_human": "1.2MB",
        "uptime_in_seconds": 3600,
        "db2": {"keys": 10, "expires": 5}
    }
    return mock


@pytest.fixture
def sample_hardware():
    """Sample hardware specifications for testing"""
    return HardwareSpecs(
        cpu_cores=8,
        memory_gb=32,
        gpu_count=1,
        gpu_type=GPUType.V100,
        gpu_memory_gb=16
    )


@pytest.fixture
def sample_workload():
    """Sample workload characteristics for testing"""
    return WorkloadCharacteristics(
        workload_type=WorkloadType.AI_TRAINING,
        runtime_hours=4.0,
        parallel_efficiency=0.85,
        memory_intensity=0.7,
        io_intensity=0.3,
        tolerance_level=0.95
    )


@pytest.fixture
def sample_cluster():
    """Sample cluster configuration for testing"""
    return ClusterConfiguration(
        nodes=4,
        topology=TopologyType.FAT_TREE,
        interconnect_bandwidth_gbps=100.0
    )


@pytest.fixture
def sample_scu_request(sample_hardware, sample_workload, sample_cluster):
    """Sample SCU calculation request"""
    return SCUCalculationRequest(
        hardware=sample_hardware,
        workload=sample_workload,
        cluster=sample_cluster,
        provider=Provider.AWS,
        instance_type="p3.2xlarge",
        region="us-east-1"
    )


@pytest.fixture
def basic_scu_request():
    """Basic SCU calculation request without optional fields"""
    return SCUCalculationRequest(
        hardware=HardwareSpecs(
            cpu_cores=4,
            memory_gb=16,
            gpu_count=0,
            gpu_memory_gb=0
        ),
        workload=WorkloadCharacteristics(
            workload_type=WorkloadType.GENERAL
        )
    )


@pytest.fixture
def gpu_scu_request():
    """GPU-enabled SCU calculation request"""
    return SCUCalculationRequest(
        hardware=HardwareSpecs(
            cpu_cores=8,
            memory_gb=61,
            gpu_count=1,
            gpu_type=GPUType.V100,
            gpu_memory_gb=16
        ),
        workload=WorkloadCharacteristics(
            workload_type=WorkloadType.AI_TRAINING,
            runtime_hours=2.0
        )
    )


@pytest.fixture
def batch_scu_requests(basic_scu_request, gpu_scu_request):
    """Batch of SCU calculation requests"""
    from app.models.scu_models import BatchSCUCalculationRequest
    
    return BatchSCUCalculationRequest(
        calculations=[basic_scu_request, gpu_scu_request]
    )


@pytest.fixture
def scu_service():
    """SCU calculation service instance"""
    return SCUCalculationService()


@pytest.fixture
def cache_service_mock(mock_redis):
    """Mock cache service for testing"""
    service = SCUCacheService()
    service.redis_client = mock_redis
    service.connection_healthy = True
    return service


@pytest.fixture
def instance_service():
    """Instance lookup service instance"""
    return InstanceLookupService()


# Test data fixtures
@pytest.fixture
def expected_scu_values():
    """Expected SCU values for validation"""
    return {
        "basic_cpu_only": {
            "raw_scu_range": (0.5, 2.0),
            "final_scu_range": (0.3, 1.5),
            "variance_range": (5.0, 15.0)
        },
        "gpu_training": {
            "raw_scu_range": (5.0, 15.0), 
            "final_scu_range": (3.0, 12.0),
            "variance_range": (5.0, 20.0)
        }
    }


@pytest.fixture
def performance_thresholds():
    """Performance thresholds for testing"""
    return {
        "max_calculation_time_ms": 200,
        "max_batch_time_per_item_ms": 50,
        "min_cache_hit_rate": 0.8,
        "max_variance_percentage": 25.0,
        "min_confidence": 0.6
    }


@pytest.fixture
def mock_instance_catalog():
    """Mock instance catalog data for testing"""
    return {
        "version": "1.0.0-test",
        "providers": {
            "aws": {
                "regions": ["us-east-1", "us-west-2"],
                "instances": {
                    "c5.xlarge": {
                        "cpu_cores": 4,
                        "memory_gb": 8,
                        "gpu_count": 0,
                        "gpu_type": None,
                        "gpu_memory_gb": 0,
                        "scu_values": {
                            "general": 1.25,
                            "ai.training": 0.98,
                            "hpc": 1.72
                        }
                    },
                    "p3.2xlarge": {
                        "cpu_cores": 8,
                        "memory_gb": 61,
                        "gpu_count": 1,
                        "gpu_type": "V100",
                        "gpu_memory_gb": 16,
                        "scu_values": {
                            "general": 8.5,
                            "ai.training": 10.88,
                            "hpc": 11.69
                        }
                    }
                }
            }
        },
        "calculation_metadata": {
            "model_version": "v1.0.0-test",
            "baseline_reference": "NVIDIA_V100_40GB",
            "last_recalculated": "2025-08-07T00:00:00Z"
        }
    }


# Async fixtures
@pytest.fixture
async def async_scu_service():
    """Async SCU calculation service for async tests"""
    return SCUCalculationService()


# Parametrized fixtures for different test scenarios
@pytest.fixture(params=[
    WorkloadType.GENERAL,
    WorkloadType.AI_TRAINING,
    WorkloadType.HPC,
    WorkloadType.WEB
])
def workload_type(request):
    """Parametrized workload types"""
    return request.param


@pytest.fixture(params=[
    (1, 2, 0),    # Small CPU-only
    (4, 16, 0),   # Medium CPU-only  
    (8, 32, 1),   # Medium with GPU
    (32, 128, 4)  # Large with multiple GPUs
])
def hardware_configs(request):
    """Parametrized hardware configurations"""
    cpu_cores, memory_gb, gpu_count = request.param
    return {
        "cpu_cores": cpu_cores,
        "memory_gb": memory_gb,
        "gpu_count": gpu_count,
        "gpu_memory_gb": 16 if gpu_count > 0 else 0,
        "gpu_type": GPUType.V100 if gpu_count > 0 else None
    }


# Mock external dependencies
@pytest.fixture
def mock_external_apis(monkeypatch):
    """Mock external API calls"""
    def mock_cloud_api(*args, **kwargs):
        return {"status": "mocked", "data": []}
    
    # Mock any external API calls here
    monkeypatch.setattr("requests.get", mock_cloud_api)
    monkeypatch.setattr("requests.post", mock_cloud_api)