"""
Abstract base class for cloud provider price adapters
"""
from abc import ABC, abstractmethod
from typing import Dict, List, Optional, Any, Tuple
from datetime import datetime
from dataclasses import dataclass
import logging

logger = logging.getLogger(__name__)


@dataclass
class InstanceSpec:
    """Instance specification for pricing"""
    vcpu: int
    memory_gb: float
    gpu_count: int = 0
    gpu_type: Optional[str] = None
    network_performance: str = "standard"
    storage_type: str = "ebs"
    instance_family: Optional[str] = None


@dataclass 
class PricePoint:
    """Single price point from a provider"""
    instance_type: str
    region: str
    pricing_type: str  # "spot" or "ondemand"
    price_usd_per_hour: float
    timestamp: datetime
    availability_zone: Optional[str] = None
    instance_spec: Optional[InstanceSpec] = None
    currency: str = "USD"
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary representation"""
        return {
            "instance_type": self.instance_type,
            "region": self.region,
            "pricing_type": self.pricing_type,
            "price_usd_per_hour": self.price_usd_per_hour,
            "timestamp": self.timestamp.isoformat(),
            "availability_zone": self.availability_zone,
            "currency": self.currency,
            "instance_spec": {
                "vcpu": self.instance_spec.vcpu,
                "memory_gb": self.instance_spec.memory_gb,
                "gpu_count": self.instance_spec.gpu_count,
                "gpu_type": self.instance_spec.gpu_type,
                "network_performance": self.instance_spec.network_performance,
                "storage_type": self.instance_spec.storage_type,
                "instance_family": self.instance_spec.instance_family
            } if self.instance_spec else None
        }


class ProviderAdapter(ABC):
    """Abstract base class for cloud provider price adapters"""
    
    def __init__(self, config: Dict[str, Any]):
        """
        Initialize provider adapter with configuration
        
        Args:
            config: Provider-specific configuration dict
        """
        self.config = config
        self.provider_name = self.get_provider_name()
        self.logger = logging.getLogger(f"{__name__}.{self.provider_name}")
        
    @abstractmethod
    def get_provider_name(self) -> str:
        """Return the provider name (e.g., 'aws', 'azure', 'gcp')"""
        pass
    
    @abstractmethod
    async def get_current_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None,
        include_spot: bool = True,
        include_ondemand: bool = True
    ) -> List[PricePoint]:
        """
        Get current pricing data from the provider
        
        Args:
            regions: List of regions to query (None for all)
            instance_types: List of instance types to query (None for all)
            include_spot: Whether to include spot pricing
            include_ondemand: Whether to include on-demand pricing
            
        Returns:
            List of current price points
        """
        pass
    
    @abstractmethod
    async def get_historical_pricing(
        self,
        start_time: datetime,
        end_time: datetime,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None,
        pricing_types: Optional[List[str]] = None
    ) -> List[PricePoint]:
        """
        Get historical pricing data from the provider
        
        Args:
            start_time: Start of time range
            end_time: End of time range
            regions: List of regions to query (None for all)
            instance_types: List of instance types to query (None for all)
            pricing_types: List of pricing types ("spot", "ondemand")
            
        Returns:
            List of historical price points
        """
        pass
    
    @abstractmethod
    async def get_supported_regions(self) -> List[str]:
        """Get list of supported regions for this provider"""
        pass
    
    @abstractmethod
    async def get_supported_instance_types(self, region: Optional[str] = None) -> List[str]:
        """Get list of supported instance types for this provider"""
        pass
    
    @abstractmethod
    async def get_instance_specifications(
        self,
        instance_types: Optional[List[str]] = None
    ) -> Dict[str, InstanceSpec]:
        """
        Get detailed specifications for instance types
        
        Args:
            instance_types: List of instance types to query (None for all)
            
        Returns:
            Dict mapping instance type to InstanceSpec
        """
        pass
    
    async def validate_connection(self) -> bool:
        """
        Validate connection to provider API
        
        Returns:
            True if connection is valid, False otherwise
        """
        try:
            regions = await self.get_supported_regions()
            return len(regions) > 0
        except Exception as e:
            self.logger.error(f"Connection validation failed: {e}")
            return False
    
    async def get_pricing_freshness(self) -> datetime:
        """
        Get timestamp of most recent pricing data
        
        Returns:
            Timestamp of most recent data
        """
        try:
            # Get a small sample of current pricing to check freshness
            recent_prices = await self.get_current_pricing()
            if recent_prices:
                return max(price.timestamp for price in recent_prices)
            return datetime.utcnow()
        except Exception as e:
            self.logger.warning(f"Could not determine pricing freshness: {e}")
            return datetime.utcnow()
    
    def normalize_region_name(self, provider_region: str) -> str:
        """
        Normalize provider-specific region name to standard format
        
        Args:
            provider_region: Provider's region identifier
            
        Returns:
            Normalized region name
        """
        # Default implementation - providers can override
        return provider_region.lower().replace("_", "-")
    
    def normalize_instance_type(self, provider_instance: str) -> str:
        """
        Normalize provider-specific instance type to standard format
        
        Args:
            provider_instance: Provider's instance type identifier
            
        Returns:
            Normalized instance type name
        """
        # Default implementation - providers can override
        return provider_instance.lower()
    
    async def get_fx_rate_usd(self, from_currency: str) -> float:
        """
        Get foreign exchange rate to convert to USD
        
        Args:
            from_currency: Source currency code
            
        Returns:
            FX rate to convert to USD
        """
        if from_currency.upper() == "USD":
            return 1.0
        
        # In production, this would call a real FX service
        # For now, return mock rates
        fx_rates = {
            "EUR": 1.08,
            "GBP": 1.26,
            "JPY": 0.0067,
            "CAD": 0.74,
            "AUD": 0.66
        }
        
        rate = fx_rates.get(from_currency.upper(), 1.0)
        self.logger.debug(f"FX rate {from_currency} -> USD: {rate}")
        return rate
    
    def calculate_base_scu(self, spec: InstanceSpec) -> float:
        """
        Calculate base SCU value for instance specification
        
        Args:
            spec: Instance specification
            
        Returns:
            Base SCU value
        """
        # Base SCU calculation: vCPU * 2.5 + memory_gb * 0.125 + GPU factor
        base_scu = spec.vcpu * 2.5 + spec.memory_gb * 0.125
        
        # Add GPU contribution
        if spec.gpu_count > 0:
            gpu_multiplier = self._get_gpu_multiplier(spec.gpu_type)
            base_scu += spec.gpu_count * gpu_multiplier * 10.0
        
        return base_scu
    
    def _get_gpu_multiplier(self, gpu_type: Optional[str]) -> float:
        """Get GPU type multiplier for SCU calculation"""
        if not gpu_type:
            return 1.0
            
        gpu_multipliers = {
            # NVIDIA
            "v100": 4.5,
            "a100": 6.0,
            "h100": 8.0,
            "t4": 1.5,
            "k80": 1.0,
            "p3": 3.0,
            "p4": 3.5,
            
            # AMD
            "mi100": 4.0,
            "mi250": 5.0,
            
            # Intel
            "max1100": 3.0,
            "max1550": 4.0
        }
        
        # Normalize GPU type for lookup
        normalized_type = gpu_type.lower().replace("-", "").replace("_", "")
        for gpu_key, multiplier in gpu_multipliers.items():
            if gpu_key in normalized_type:
                return multiplier
        
        return 2.0  # Default multiplier for unknown GPU types


class ProviderError(Exception):
    """Base exception for provider adapter errors"""
    def __init__(self, message: str, provider: str, error_code: Optional[str] = None):
        super().__init__(message)
        self.provider = provider
        self.error_code = error_code


class ProviderConnectionError(ProviderError):
    """Exception for provider connection issues"""
    pass


class ProviderAuthenticationError(ProviderError):
    """Exception for provider authentication issues"""
    pass


class ProviderRateLimitError(ProviderError):
    """Exception for provider rate limiting"""
    pass