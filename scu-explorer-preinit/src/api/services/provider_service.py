"""
Provider management service for Price-Quote Index API
"""
import asyncio
import logging
from typing import Dict, List, Optional, Any, Union
from datetime import datetime, timedelta

from ..providers.base import ProviderAdapter, PricePoint
from ..providers.aws_adapter import AWSAdapter
from ..providers.azure_adapter import AzureAdapter
from ..providers.gcp_adapter import GCPAdapter

logger = logging.getLogger(__name__)


class ProviderService:
    """Service for managing cloud provider adapters and pricing data"""
    
    def __init__(self, config: Optional[Dict[str, Any]] = None):
        """
        Initialize provider service
        
        Args:
            config: Provider configuration dict
        """
        self.config = config or {}
        self.providers: Dict[str, ProviderAdapter] = {}
        self._initialize_providers()
        
    def _initialize_providers(self) -> None:
        """Initialize all provider adapters"""
        try:
            # Initialize AWS adapter
            aws_config = self.config.get("aws", {})
            self.providers["aws"] = AWSAdapter(aws_config)
            
            # Initialize Azure adapter
            azure_config = self.config.get("azure", {})
            self.providers["azure"] = AzureAdapter(azure_config)
            
            # Initialize GCP adapter
            gcp_config = self.config.get("gcp", {})
            self.providers["gcp"] = GCPAdapter(gcp_config)
            
            logger.info(f"Initialized {len(self.providers)} provider adapters")
            
        except Exception as e:
            logger.error(f"Error initializing providers: {e}")
            raise
    
    async def get_current_pricing(
        self,
        domain: str,
        region: Optional[str] = None,
        providers: Optional[List[str]] = None
    ) -> Dict[str, List[PricePoint]]:
        """
        Get current pricing from all or specified providers
        
        Args:
            domain: Domain for filtering (not used in provider calls but for context)
            region: Region filter
            providers: List of provider names to query
            
        Returns:
            Dict mapping provider names to price point lists
        """
        try:
            # Default to all providers if none specified
            if providers is None:
                providers = list(self.providers.keys())
            
            # Validate requested providers
            invalid_providers = set(providers) - set(self.providers.keys())
            if invalid_providers:
                logger.warning(f"Invalid providers requested: {invalid_providers}")
                providers = [p for p in providers if p in self.providers]
            
            if not providers:
                logger.error("No valid providers available")
                return {}
            
            # Get pricing from all providers concurrently
            pricing_tasks = []
            for provider_name in providers:
                adapter = self.providers[provider_name]
                regions_list = [region] if region else None
                
                task = asyncio.create_task(
                    self._safe_get_pricing(adapter, regions_list),
                    name=f"pricing_{provider_name}"
                )
                pricing_tasks.append((provider_name, task))
            
            # Wait for all pricing tasks to complete
            pricing_results = {}
            for provider_name, task in pricing_tasks:
                try:
                    price_points = await task
                    if price_points:
                        pricing_results[provider_name] = price_points
                        logger.info(f"Retrieved {len(price_points)} price points from {provider_name}")
                    else:
                        logger.warning(f"No pricing data from {provider_name}")
                except Exception as e:
                    logger.error(f"Error getting pricing from {provider_name}: {e}")
            
            return pricing_results
            
        except Exception as e:
            logger.error(f"Error getting current pricing: {e}")
            return {}
    
    async def _safe_get_pricing(
        self,
        adapter: ProviderAdapter,
        regions: Optional[List[str]] = None,
        timeout: float = 10.0
    ) -> List[PricePoint]:
        """
        Safely get pricing from provider with timeout
        
        Args:
            adapter: Provider adapter
            regions: Regions to query
            timeout: Timeout in seconds
            
        Returns:
            List of price points
        """
        try:
            return await asyncio.wait_for(
                adapter.get_current_pricing(regions=regions),
                timeout=timeout
            )
        except asyncio.TimeoutError:
            logger.error(f"Timeout getting pricing from {adapter.provider_name}")
            return []
        except Exception as e:
            logger.error(f"Error getting pricing from {adapter.provider_name}: {e}")
            return []
    
    async def get_historical_pricing(
        self,
        start_time: datetime,
        end_time: datetime,
        domain: str,
        region: Optional[str] = None,
        provider: Optional[str] = None,
        pricing_types: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """
        Get historical pricing data
        
        Args:
            start_time: Start of time range
            end_time: End of time range
            domain: Domain filter
            region: Region filter
            provider: Provider filter
            pricing_types: Pricing type filters
            
        Returns:
            List of historical price data points
        """
        try:
            # Determine which providers to query
            providers_to_query = []
            if provider and provider in self.providers:
                providers_to_query = [provider]
            else:
                providers_to_query = list(self.providers.keys())
            
            # Get historical data from providers
            all_historical_data = []
            
            for provider_name in providers_to_query:
                adapter = self.providers[provider_name]
                regions_list = [region] if region else None
                
                try:
                    historical_points = await adapter.get_historical_pricing(
                        start_time=start_time,
                        end_time=end_time,
                        regions=regions_list,
                        pricing_types=pricing_types
                    )
                    
                    # Convert to standardized format
                    for point in historical_points:
                        all_historical_data.append({
                            "timestamp": point.timestamp,
                            "provider": provider_name,
                            "instance_type": point.instance_type,
                            "region": point.region,
                            "pricing_type": point.pricing_type,
                            "price_usd_per_hour": point.price_usd_per_hour,
                            "instance_spec": point.instance_spec
                        })
                        
                except Exception as e:
                    logger.error(f"Error getting historical data from {provider_name}: {e}")
            
            # Sort by timestamp
            all_historical_data.sort(key=lambda x: x["timestamp"])
            
            logger.info(f"Retrieved {len(all_historical_data)} historical price points")
            return all_historical_data
            
        except Exception as e:
            logger.error(f"Error getting historical pricing: {e}")
            return []
    
    async def check_providers(self) -> Dict[str, str]:
        """
        Check health status of all providers
        
        Returns:
            Dict mapping provider names to status
        """
        provider_status = {}
        
        # Check each provider concurrently
        check_tasks = []
        for provider_name, adapter in self.providers.items():
            task = asyncio.create_task(
                self._check_provider_health(adapter),
                name=f"health_check_{provider_name}"
            )
            check_tasks.append((provider_name, task))
        
        # Wait for all health checks
        for provider_name, task in check_tasks:
            try:
                is_healthy = await task
                provider_status[provider_name] = "healthy" if is_healthy else "unhealthy"
            except Exception as e:
                logger.error(f"Health check failed for {provider_name}: {e}")
                provider_status[provider_name] = "error"
        
        return provider_status
    
    async def _check_provider_health(self, adapter: ProviderAdapter) -> bool:
        """
        Check health of individual provider
        
        Args:
            adapter: Provider adapter
            
        Returns:
            True if provider is healthy
        """
        try:
            return await asyncio.wait_for(
                adapter.validate_connection(),
                timeout=5.0
            )
        except Exception as e:
            logger.error(f"Health check error for {adapter.provider_name}: {e}")
            return False
    
    async def get_supported_regions(self, provider: Optional[str] = None) -> Dict[str, List[str]]:
        """
        Get supported regions for providers
        
        Args:
            provider: Specific provider name or None for all
            
        Returns:
            Dict mapping provider names to supported regions
        """
        try:
            providers_to_query = []
            if provider and provider in self.providers:
                providers_to_query = [provider]
            else:
                providers_to_query = list(self.providers.keys())
            
            regions_data = {}
            
            # Get regions from providers concurrently
            region_tasks = []
            for provider_name in providers_to_query:
                adapter = self.providers[provider_name]
                task = asyncio.create_task(
                    adapter.get_supported_regions(),
                    name=f"regions_{provider_name}"
                )
                region_tasks.append((provider_name, task))
            
            # Collect results
            for provider_name, task in region_tasks:
                try:
                    regions = await task
                    regions_data[provider_name] = regions
                except Exception as e:
                    logger.error(f"Error getting regions from {provider_name}: {e}")
                    regions_data[provider_name] = []
            
            return regions_data
            
        except Exception as e:
            logger.error(f"Error getting supported regions: {e}")
            return {}
    
    async def get_supported_instance_types(
        self,
        provider: Optional[str] = None,
        region: Optional[str] = None
    ) -> Dict[str, List[str]]:
        """
        Get supported instance types for providers
        
        Args:
            provider: Specific provider name or None for all
            region: Region filter
            
        Returns:
            Dict mapping provider names to supported instance types
        """
        try:
            providers_to_query = []
            if provider and provider in self.providers:
                providers_to_query = [provider]
            else:
                providers_to_query = list(self.providers.keys())
            
            instance_types_data = {}
            
            # Get instance types from providers concurrently
            instance_tasks = []
            for provider_name in providers_to_query:
                adapter = self.providers[provider_name]
                task = asyncio.create_task(
                    adapter.get_supported_instance_types(region=region),
                    name=f"instances_{provider_name}"
                )
                instance_tasks.append((provider_name, task))
            
            # Collect results
            for provider_name, task in instance_tasks:
                try:
                    instance_types = await task
                    instance_types_data[provider_name] = instance_types
                except Exception as e:
                    logger.error(f"Error getting instance types from {provider_name}: {e}")
                    instance_types_data[provider_name] = []
            
            return instance_types_data
            
        except Exception as e:
            logger.error(f"Error getting supported instance types: {e}")
            return {}
    
    async def get_pricing_freshness(self, provider: Optional[str] = None) -> Dict[str, datetime]:
        """
        Get pricing data freshness timestamps
        
        Args:
            provider: Specific provider name or None for all
            
        Returns:
            Dict mapping provider names to freshness timestamps
        """
        try:
            providers_to_query = []
            if provider and provider in self.providers:
                providers_to_query = [provider]
            else:
                providers_to_query = list(self.providers.keys())
            
            freshness_data = {}
            
            # Get freshness from providers concurrently
            freshness_tasks = []
            for provider_name in providers_to_query:
                adapter = self.providers[provider_name]
                task = asyncio.create_task(
                    adapter.get_pricing_freshness(),
                    name=f"freshness_{provider_name}"
                )
                freshness_tasks.append((provider_name, task))
            
            # Collect results
            for provider_name, task in freshness_tasks:
                try:
                    freshness = await task
                    freshness_data[provider_name] = freshness
                except Exception as e:
                    logger.error(f"Error getting freshness from {provider_name}: {e}")
                    freshness_data[provider_name] = datetime.utcnow()
            
            return freshness_data
            
        except Exception as e:
            logger.error(f"Error getting pricing freshness: {e}")
            return {}
    
    async def get_provider_metrics(self) -> Dict[str, Dict[str, Any]]:
        """
        Get metrics from all providers
        
        Returns:
            Dict mapping provider names to metrics
        """
        try:
            metrics = {}
            freshness_data = await self.get_pricing_freshness()
            health_status = await self.check_providers()
            
            for provider_name, adapter in self.providers.items():
                provider_metrics = {
                    "provider_name": provider_name,
                    "status": health_status.get(provider_name, "unknown"),
                    "last_updated": freshness_data.get(provider_name, datetime.utcnow()),
                    "data_age_minutes": self._calculate_age_minutes(
                        freshness_data.get(provider_name, datetime.utcnow())
                    )
                }
                
                metrics[provider_name] = provider_metrics
            
            return metrics
            
        except Exception as e:
            logger.error(f"Error getting provider metrics: {e}")
            return {}
    
    def _calculate_age_minutes(self, timestamp: datetime) -> int:
        """Calculate age in minutes from timestamp"""
        age = datetime.utcnow() - timestamp
        return int(age.total_seconds() / 60)
    
    def get_available_providers(self) -> List[str]:
        """Get list of available provider names"""
        return list(self.providers.keys())
    
    def get_provider_adapter(self, provider_name: str) -> Optional[ProviderAdapter]:
        """
        Get provider adapter by name
        
        Args:
            provider_name: Name of provider
            
        Returns:
            Provider adapter or None if not found
        """
        return self.providers.get(provider_name)