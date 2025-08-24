"""
Tests for Price-Quote Index API endpoints
"""
import pytest
from datetime import datetime
from unittest.mock import AsyncMock
from fastapi.testclient import TestClient


class TestPriceIndexEndpoint:
    """Tests for /v1/price-index endpoint"""
    
    def test_price_index_success(self, client, mock_app_with_services, api_key_header, sample_normalized_pricing):
        """Test successful price index retrieval"""
        # Setup mocks
        mock_app_with_services.state.provider_service.get_current_pricing.return_value = {
            "aws": [], "azure": [], "gcp": []
        }
        mock_app_with_services.state.normalization_service.normalize_to_scu.return_value = sample_normalized_pricing
        mock_app_with_services.state.normalization_service.get_coefficient_sha.return_value = "mock_coeff_sha"
        mock_app_with_services.state.cache_service.get.return_value = None  # Cache miss
        mock_app_with_services.state.cache_service.set.return_value = True
        
        # Make request
        response = client.get(
            "/v1/price-index?domain=ml-training&region=us-east-1",
            headers=api_key_header
        )
        
        # Assert response
        assert response.status_code == 200
        data = response.json()
        
        assert data["domain"] == "ml-training"
        assert data["region"] == "us-east-1"
        assert "timestamp" in data
        assert "spotIndexUsdPerScuH" in data
        assert "ondemandIndexUsdPerScuH" in data
        assert "providers" in data
        assert "coeff_sha" in data
        assert "dataset_sha" in data
    
    def test_price_index_cache_hit(self, client, mock_app_with_services, api_key_header):
        """Test price index with cache hit"""
        cached_data = {
            "domain": "general",
            "timestamp": datetime.utcnow().isoformat(),
            "spotIndexUsdPerScuH": 0.1342,
            "ondemandIndexUsdPerScuH": 0.2087,
            "providers": {"aws": {"spot": 0.13, "ondemand": 0.21}},
            "coeff_sha": "cached_sha",
            "dataset_sha": "cached_dataset_sha",
            "cache_ttl_seconds": 900,
            "data_freshness_minutes": 2
        }
        
        mock_app_with_services.state.cache_service.get.return_value = cached_data
        
        response = client.get("/v1/price-index", headers=api_key_header)
        
        assert response.status_code == 200
        data = response.json()
        assert data["domain"] == "general"
        assert data["coeff_sha"] == "cached_sha"
    
    def test_price_index_invalid_provider(self, client, mock_app_with_services, api_key_header):
        """Test price index with invalid provider"""
        response = client.get(
            "/v1/price-index?providers=invalid-provider",
            headers=api_key_header
        )
        
        assert response.status_code == 400
        assert "Invalid provider" in response.json()["detail"]
    
    def test_price_index_unauthorized(self, client, mock_app_with_services):
        """Test price index without API key"""
        response = client.get("/v1/price-index")
        assert response.status_code == 401
    
    def test_price_index_invalid_api_key(self, client, mock_app_with_services, invalid_api_key_header):
        """Test price index with invalid API key"""
        response = client.get("/v1/price-index", headers=invalid_api_key_header)
        assert response.status_code == 401


class TestQuoteHistoryEndpoint:
    """Tests for /v1/quote-history endpoint"""
    
    def test_quote_history_success(self, client, mock_app_with_services, api_key_header, sample_historical_data):
        """Test successful quote history retrieval"""
        mock_app_with_services.state.price_service.get_historical_pricing.return_value = sample_historical_data
        mock_app_with_services.state.cache_service.get.return_value = None  # Cache miss
        mock_app_with_services.state.cache_service.set.return_value = True
        
        response = client.get(
            "/v1/quote-history?domain=ml-training&hours_back=24&granularity=5min",
            headers=api_key_header
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["domain"] == "ml-training"
        assert data["granularity"] == "5min"
        assert "data_points" in data
        assert "total_points" in data
        assert "query_timestamp" in data
    
    def test_quote_history_empty_data(self, client, mock_app_with_services, api_key_header):
        """Test quote history with no data"""
        mock_app_with_services.state.price_service.get_historical_pricing.return_value = []
        mock_app_with_services.state.cache_service.get.return_value = None
        
        response = client.get("/v1/quote-history", headers=api_key_header)
        
        assert response.status_code == 200
        data = response.json()
        assert data["total_points"] == 0
        assert data["data_points"] == []
    
    def test_quote_history_invalid_granularity(self, client, mock_app_with_services, api_key_header):
        """Test quote history with invalid granularity"""
        response = client.get(
            "/v1/quote-history?granularity=invalid",
            headers=api_key_header
        )
        
        assert response.status_code == 422  # Validation error
    
    def test_quote_history_invalid_hours_back(self, client, mock_app_with_services, api_key_header):
        """Test quote history with invalid hours_back"""
        response = client.get(
            "/v1/quote-history?hours_back=200",  # Max is 168
            headers=api_key_header
        )
        
        assert response.status_code == 422  # Validation error


class TestHealthEndpoint:
    """Tests for /v1/health endpoint"""
    
    def test_health_check_healthy(self, client, mock_app_with_services):
        """Test healthy service"""
        # Mock all services as healthy
        mock_app_with_services.state.cache_service.ping.return_value = True
        mock_app_with_services.state.price_service.check_database.return_value = True
        mock_app_with_services.state.provider_service.check_providers.return_value = {
            "aws": "healthy", "azure": "healthy", "gcp": "healthy"
        }
        
        response = client.get("/v1/health")
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["version"] == "1.0.0"
        assert "services" in data
    
    def test_health_check_degraded(self, client, mock_app_with_services):
        """Test degraded service"""
        # Mock some services as unhealthy
        mock_app_with_services.state.cache_service.ping.return_value = True
        mock_app_with_services.state.price_service.check_database.return_value = True
        mock_app_with_services.state.provider_service.check_providers.return_value = {
            "aws": "healthy", "azure": "degraded", "gcp": "unhealthy"
        }
        
        response = client.get("/v1/health")
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "degraded"
    
    def test_health_check_unhealthy(self, client, mock_app_with_services):
        """Test unhealthy service"""
        # Mock critical services as unhealthy
        mock_app_with_services.state.cache_service.ping.return_value = False
        
        response = client.get("/v1/health")
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] in ["degraded", "unhealthy"]


class TestMetricsEndpoint:
    """Tests for /v1/metrics endpoint"""
    
    def test_metrics_success(self, client, mock_app_with_services, api_key_header):
        """Test successful metrics retrieval"""
        response = client.get("/v1/metrics", headers=api_key_header)
        
        assert response.status_code == 200
        data = response.json()
        
        # Check expected metrics fields
        expected_fields = [
            "api_requests_total", "api_requests_per_second",
            "cache_hit_rate", "avg_response_time_ms", "p95_response_time_ms",
            "provider_update_lag_minutes", "active_connections"
        ]
        
        for field in expected_fields:
            assert field in data
    
    def test_metrics_unauthorized(self, client, mock_app_with_services):
        """Test metrics endpoint without API key"""
        response = client.get("/v1/metrics")
        assert response.status_code == 401


class TestRootEndpoint:
    """Tests for root endpoint"""
    
    def test_root_endpoint(self, client):
        """Test root endpoint"""
        response = client.get("/")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["service"] == "SCU Price-Quote Index API"
        assert "version" in data
        assert "status" in data
        assert "documentation" in data
        assert "health_check" in data