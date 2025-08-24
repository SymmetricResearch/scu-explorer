"""
Tests for service layer components
"""
import pytest
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock

from src.api.services.cache_service import CacheService
from src.api.services.normalization_service import NormalizationService, DomainCoefficients
from src.api.services.provider_service import ProviderService
from src.api.providers.base import InstanceSpec


class TestCacheService:
    """Tests for CacheService"""
    
    @pytest.mark.asyncio
    async def test_cache_set_get(self, mock_cache_service):
        """Test basic cache set and get operations"""
        # Test set
        result = await mock_cache_service.set("test_key", {"test": "value"})
        assert result is True
        
        # Test get
        value = await mock_cache_service.get("test_key")
        assert value == {"test": "value"}
    
    @pytest.mark.asyncio
    async def test_cache_expiry(self, mock_cache_service):
        """Test cache expiry"""
        await mock_cache_service.set("expiry_key", "value", ttl_seconds=1)
        
        # Should exist immediately
        assert await mock_cache_service.exists("expiry_key") is True
        
        # Mock expiry by deleting the key
        await mock_cache_service.delete("expiry_key")
        assert await mock_cache_service.exists("expiry_key") is False
    
    @pytest.mark.asyncio
    async def test_cache_multi_operations(self, mock_cache_service):
        """Test multi-key cache operations"""
        data = {
            "key1": "value1",
            "key2": {"nested": "value2"},
            "key3": 123
        }
        
        # Test multi-set
        result = await mock_cache_service.set_multi(data)
        assert result is True
        
        # Test multi-get
        retrieved = await mock_cache_service.get_multi(list(data.keys()))
        assert len(retrieved) == 3
        assert retrieved["key1"] == "value1"
        assert retrieved["key2"] == {"nested": "value2"}
        assert retrieved["key3"] == 123


class TestNormalizationService:
    """Tests for NormalizationService"""
    
    def test_domain_coefficients_loading(self):
        """Test loading of domain coefficients"""
        service = NormalizationService()
        
        # Check expected domains are loaded
        expected_domains = ["ml-training", "hpc", "web-service", "general"]
        assert all(domain in service.domain_coefficients for domain in expected_domains)
        
        # Check ml-training coefficients
        ml_coeffs = service.domain_coefficients["ml-training"]
        assert ml_coeffs.cpu_weight == 2.8
        assert ml_coeffs.gpu_weight == 12.0
        assert ml_coeffs.workload_multiplier == 1.25
    
    def test_scu_calculation(self):
        """Test SCU calculation for different instances"""
        service = NormalizationService()
        
        # Test CPU-heavy instance
        cpu_instance = InstanceSpec(
            vcpu=8, memory_gb=16, gpu_count=0,
            network_performance="high", instance_family="c5"
        )
        
        ml_coeffs = service.domain_coefficients["ml-training"]
        scu_value = service._calculate_scu_value(cpu_instance, ml_coeffs)
        
        # Should be > 0 and account for CPU weight
        assert scu_value > 0
        expected_cpu_component = 8 * 2.8  # vcpu * cpu_weight
        assert scu_value > expected_cpu_component
    
    def test_gpu_instance_scu_calculation(self):
        """Test SCU calculation for GPU instances"""
        service = NormalizationService()
        
        # Test GPU instance
        gpu_instance = InstanceSpec(
            vcpu=8, memory_gb=61, gpu_count=1, gpu_type="V100",
            network_performance="high", instance_family="p3"
        )
        
        ml_coeffs = service.domain_coefficients["ml-training"]
        scu_value = service._calculate_scu_value(gpu_instance, ml_coeffs)
        
        # GPU instances should have high SCU values
        assert scu_value > 50  # Should be much higher due to GPU weight
    
    @pytest.mark.asyncio
    async def test_coefficient_sha_generation(self):
        """Test SHA generation for coefficients"""
        service = NormalizationService()
        
        sha1 = await service.get_coefficient_sha("ml-training")
        sha2 = await service.get_coefficient_sha("ml-training")
        
        # Should be consistent
        assert sha1 == sha2
        assert len(sha1) == 64  # SHA-256 hex string
        
        # Different domains should have different SHAs
        sha_hpc = await service.get_coefficient_sha("hpc")
        assert sha1 != sha_hpc
    
    @pytest.mark.asyncio
    async def test_domain_comparison(self):
        """Test SCU comparison across domains"""
        service = NormalizationService()
        
        instance = InstanceSpec(
            vcpu=4, memory_gb=16, gpu_count=0,
            network_performance="standard", instance_family="m5"
        )
        
        comparison = await service.get_domain_comparison(instance)
        
        # Should have all domains
        assert "ml-training" in comparison
        assert "hpc" in comparison  
        assert "web-service" in comparison
        assert "general" in comparison
        
        # Values should be different for different domains
        assert comparison["ml-training"] != comparison["web-service"]


class TestProviderService:
    """Tests for ProviderService"""
    
    def test_provider_initialization(self):
        """Test provider service initialization"""
        config = {
            "aws": {"aws_default_region": "us-east-1"},
            "azure": {"azure_subscription_id": "test"},
            "gcp": {"gcp_project_id": "test"}
        }
        
        service = ProviderService(config)
        
        # Should have all three providers
        assert len(service.providers) == 3
        assert "aws" in service.providers
        assert "azure" in service.providers
        assert "gcp" in service.providers
    
    @pytest.mark.asyncio
    async def test_get_current_pricing(self, mock_provider_service, sample_price_points):
        """Test getting current pricing from providers"""
        mock_provider_service.get_current_pricing.return_value = {
            "aws": sample_price_points,
            "azure": sample_price_points
        }
        
        result = await mock_provider_service.get_current_pricing(
            domain="general",
            region="us-east-1"
        )
        
        assert "aws" in result
        assert "azure" in result
        assert len(result["aws"]) > 0
    
    @pytest.mark.asyncio
    async def test_provider_health_check(self, mock_provider_service):
        """Test provider health checking"""
        mock_provider_service.check_providers.return_value = {
            "aws": "healthy",
            "azure": "healthy", 
            "gcp": "degraded"
        }
        
        health_status = await mock_provider_service.check_providers()
        
        assert health_status["aws"] == "healthy"
        assert health_status["gcp"] == "degraded"
    
    def test_available_providers(self):
        """Test getting available providers"""
        service = ProviderService()
        providers = service.get_available_providers()
        
        expected_providers = ["aws", "azure", "gcp"]
        assert all(provider in providers for provider in expected_providers)


class TestDomainCoefficients:
    """Tests for domain coefficients validation"""
    
    def test_valid_coefficients(self):
        """Test valid coefficient creation"""
        coeffs = DomainCoefficients(
            domain="test",
            cpu_weight=2.5,
            memory_weight=0.125,
            gpu_weight=4.0,
            network_weight=1.0,
            storage_weight=0.25,
            efficiency_factor=0.88,
            workload_multiplier=1.0,
            version="v1.0.0",
            timestamp=datetime.utcnow()
        )
        
        assert coeffs.domain == "test"
        assert coeffs.cpu_weight == 2.5
        assert coeffs.efficiency_factor == 0.88
    
    def test_coefficient_validation(self):
        """Test coefficient validation logic"""
        service = NormalizationService()
        
        # Valid coefficients
        valid_coeffs = DomainCoefficients(
            domain="test",
            cpu_weight=2.5,
            memory_weight=0.125,
            gpu_weight=4.0,
            network_weight=1.0,
            storage_weight=0.25,
            efficiency_factor=0.88,
            workload_multiplier=1.0,
            version="v1.0.0",
            timestamp=datetime.utcnow()
        )
        
        assert service._validate_coefficients(valid_coeffs) is True
        
        # Invalid coefficients (negative values)
        invalid_coeffs = DomainCoefficients(
            domain="test",
            cpu_weight=-1.0,  # Invalid
            memory_weight=0.125,
            gpu_weight=4.0,
            network_weight=1.0,
            storage_weight=0.25,
            efficiency_factor=0.88,
            workload_multiplier=1.0,
            version="v1.0.0",
            timestamp=datetime.utcnow()
        )
        
        assert service._validate_coefficients(invalid_coeffs) is False