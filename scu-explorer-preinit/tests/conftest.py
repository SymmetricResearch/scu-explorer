"""
Pytest configuration and fixtures for SCU Price-Quote Index API tests
"""
import asyncio
import pytest
from unittest.mock import AsyncMock, MagicMock
from typing import Dict, Any, List
from datetime import datetime
import fakeredis

from fastapi.testclient import TestClient
from src.api.main import app
from src.api.services.cache_service import CacheService
from src.api.services.provider_service import ProviderService
from src.api.services.normalization_service import NormalizationService
from src.api.services.price_service import PriceService
from src.api.providers.base import PricePoint, InstanceSpec


@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the default event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture
def client():
    """FastAPI test client"""
    return TestClient(app)


@pytest.fixture
def mock_redis():
    """Mock Redis server for testing"""
    return fakeredis.FakeAsyncRedis()


@pytest.fixture
async def mock_cache_service(mock_redis):
    """Mock cache service with fake Redis"""
    cache_service = CacheService()
    cache_service.redis = mock_redis
    return cache_service


@pytest.fixture
def mock_provider_service():
    """Mock provider service"""
    service = MagicMock(spec=ProviderService)
    service.get_current_pricing = AsyncMock()
    service.get_historical_pricing = AsyncMock()
    service.check_providers = AsyncMock()
    service.get_pricing_freshness = AsyncMock()
    return service


@pytest.fixture
def mock_normalization_service():
    """Mock normalization service"""
    service = MagicMock(spec=NormalizationService)
    service.normalize_to_scu = AsyncMock()
    service.get_coefficient_sha = AsyncMock()
    return service


@pytest.fixture
def sample_price_points():
    """Sample price points for testing"""
    return [
        PricePoint(
            instance_type="m5.large",
            region="us-east-1",
            pricing_type="ondemand",
            price_usd_per_hour=0.096,
            timestamp=datetime.utcnow(),
            instance_spec=InstanceSpec(
                vcpu=2, memory_gb=8, gpu_count=0,
                network_performance="up_to_10_gbps",
                instance_family="m5"
            )
        ),
        PricePoint(
            instance_type="m5.large",
            region="us-east-1", 
            pricing_type="spot",
            price_usd_per_hour=0.0384,
            timestamp=datetime.utcnow(),
            instance_spec=InstanceSpec(
                vcpu=2, memory_gb=8, gpu_count=0,
                network_performance="up_to_10_gbps",
                instance_family="m5"
            )
        )
    ]


@pytest.fixture
def sample_provider_pricing(sample_price_points):
    """Sample provider pricing data"""
    return {
        "aws": sample_price_points,
        "azure": sample_price_points,
        "gcp": sample_price_points
    }


@pytest.fixture
def sample_normalized_pricing():
    """Sample normalized pricing data"""
    return {
        "aws": {"spot": 0.1298, "ondemand": 0.2012},
        "azure": {"spot": 0.1387, "ondemand": 0.2152},
        "gcp": {"spot": 0.1341, "ondemand": 0.2098}
    }


@pytest.fixture
def sample_historical_data():
    """Sample historical price data"""
    base_time = datetime.utcnow()
    return [
        {
            "timestamp": base_time,
            "spot_index": 0.1342,
            "ondemand_index": 0.2087,
            "providers": {
                "aws": {"spot": 0.1298, "ondemand": 0.2012},
                "azure": {"spot": 0.1387, "ondemand": 0.2152},
                "gcp": {"spot": 0.1341, "ondemand": 0.2098}
            }
        }
    ]


@pytest.fixture
def api_key_header():
    """Valid API key header for testing"""
    return {"Authorization": "Bearer scu-test-key-789"}


@pytest.fixture
def invalid_api_key_header():
    """Invalid API key header for testing"""
    return {"Authorization": "Bearer invalid-key"}


@pytest.fixture
async def mock_app_with_services(mock_cache_service, mock_provider_service, mock_normalization_service):
    """Mock app with injected services"""
    # Mock price service
    mock_price_service = MagicMock(spec=PriceService)
    mock_price_service.get_current_pricing = AsyncMock()
    mock_price_service.get_historical_pricing = AsyncMock()
    mock_price_service.get_dataset_sha = AsyncMock(return_value="mock_dataset_sha")
    mock_price_service.get_data_age_minutes = AsyncMock(return_value=3)
    mock_price_service.check_database = AsyncMock(return_value=True)
    mock_price_service.get_api_metrics = AsyncMock(return_value={
        "total_requests": 100,
        "requests_per_second": 1.5,
        "avg_response_time_ms": 45.2,
        "p95_response_time_ms": 128.5,
        "error_count": 2,
        "cache_hit_rate": 85.6,
        "provider_lag": {"aws": 2, "azure": 3, "gcp": 1},
        "active_connections": 5,
        "uptime_seconds": 3600
    })
    
    # Inject services into app state
    app.state.cache_service = mock_cache_service
    app.state.provider_service = mock_provider_service
    app.state.normalization_service = mock_normalization_service
    app.state.price_service = mock_price_service
    
    return app


# Pytest async marker
pytest_plugins = ('pytest_asyncio',)