"""
Main price service for Price-Quote Index API
"""
import asyncio
import hashlib
import json
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
from collections import defaultdict, deque

from .provider_service import ProviderService
from .cache_service import CacheService
from .normalization_service import NormalizationService

logger = logging.getLogger(__name__)


class PriceService:
    """Main service coordinating pricing data retrieval and processing"""
    
    def __init__(
        self,
        provider_service: Optional[ProviderService] = None,
        cache_service: Optional[CacheService] = None,
        normalization_service: Optional[NormalizationService] = None
    ):
        """
        Initialize price service
        
        Args:
            provider_service: Provider service instance
            cache_service: Cache service instance
            normalization_service: Normalization service instance
        """
        self.provider_service = provider_service or ProviderService()
        self.cache_service = cache_service or CacheService()
        self.normalization_service = normalization_service or NormalizationService()
        
        # Performance metrics tracking
        self.request_metrics = deque(maxlen=1000)  # Track last 1000 requests
        self.response_times = deque(maxlen=1000)   # Track response times
        self.error_count = 0
        self.cache_hits = 0
        self.cache_misses = 0
        
    async def initialize(self) -> None:
        """Initialize all services"""
        try:
            await self.cache_service.connect()
            logger.info("Price service initialized successfully")
        except Exception as e:
            logger.error(f"Error initializing price service: {e}")
            raise
    
    async def shutdown(self) -> None:
        """Shutdown all services"""
        try:
            await self.cache_service.disconnect()
            logger.info("Price service shutdown completed")
        except Exception as e:
            logger.error(f"Error during price service shutdown: {e}")
    
    async def get_current_pricing(
        self,
        domain: str,
        region: Optional[str] = None,
        providers: Optional[List[str]] = None
    ) -> Dict[str, List[Any]]:
        """
        Get current pricing data from providers
        
        Args:
            domain: Domain for normalization context
            region: Region filter
            providers: List of provider names
            
        Returns:
            Dict mapping provider names to price points
        """
        start_time = datetime.utcnow()
        
        try:
            # Record request
            self.request_metrics.append({
                "timestamp": start_time,
                "domain": domain,
                "region": region,
                "providers": providers
            })
            
            # Get pricing from providers
            pricing_data = await self.provider_service.get_current_pricing(
                domain=domain,
                region=region,
                providers=providers
            )
            
            # Record response time
            response_time = (datetime.utcnow() - start_time).total_seconds() * 1000
            self.response_times.append(response_time)
            
            logger.info(
                f"Retrieved pricing for domain={domain}, region={region}, "
                f"providers={len(pricing_data)}, response_time={response_time:.2f}ms"
            )
            
            return pricing_data
            
        except Exception as e:
            self.error_count += 1
            logger.error(f"Error getting current pricing: {e}")
            raise
    
    async def get_historical_pricing(
        self,
        domain: str,
        start_time: datetime,
        end_time: datetime,
        region: Optional[str] = None,
        provider: Optional[str] = None,
        pricing_type: Optional[str] = None,
        granularity: str = "5min"
    ) -> List[Dict[str, Any]]:
        """
        Get historical pricing data with aggregation
        
        Args:
            domain: Domain for normalization
            start_time: Start of time range
            end_time: End of time range
            region: Region filter
            provider: Provider filter
            pricing_type: Pricing type filter (spot/ondemand)
            granularity: Data granularity
            
        Returns:
            List of aggregated historical price data points
        """
        try:
            # Generate cache key for historical data
            cache_key = (
                f"historical:{domain}:{region or 'all'}:{provider or 'all'}:"
                f"{pricing_type or 'all'}:{start_time.isoformat()}:{end_time.isoformat()}:{granularity}"
            )
            
            # Try cache first
            cached_data = await self.cache_service.get(cache_key)
            if cached_data:
                self.cache_hits += 1
                logger.info(f"Historical data cache hit for {cache_key}")
                return cached_data
            
            self.cache_misses += 1
            
            # Get raw historical data from providers
            pricing_types = [pricing_type] if pricing_type else None
            raw_historical_data = await self.provider_service.get_historical_pricing(
                start_time=start_time,
                end_time=end_time,
                domain=domain,
                region=region,
                provider=provider,
                pricing_types=pricing_types
            )
            
            if not raw_historical_data:
                return []
            
            # Aggregate data by time intervals
            aggregated_data = await self._aggregate_historical_data(
                raw_historical_data,
                domain,
                granularity
            )
            
            # Cache the result (shorter TTL for historical data)
            await self.cache_service.set(
                key=cache_key,
                value=aggregated_data,
                ttl_seconds=300  # 5 minutes TTL
            )
            
            logger.info(f"Processed {len(raw_historical_data)} raw points into {len(aggregated_data)} aggregated points")
            return aggregated_data
            
        except Exception as e:
            logger.error(f"Error getting historical pricing: {e}")
            return []
    
    async def _aggregate_historical_data(
        self,
        raw_data: List[Dict[str, Any]],
        domain: str,
        granularity: str
    ) -> List[Dict[str, Any]]:
        """
        Aggregate raw historical data by time intervals
        
        Args:
            raw_data: Raw historical price data
            domain: Domain for normalization
            granularity: Aggregation granularity
            
        Returns:
            List of aggregated data points
        """
        try:
            # Define time intervals based on granularity
            interval_minutes = {
                "5min": 5,
                "15min": 15,
                "1hour": 60,
                "1day": 1440
            }.get(granularity, 5)
            
            # Group data by time intervals
            time_buckets = defaultdict(list)
            
            for data_point in raw_data:
                timestamp = data_point["timestamp"]
                
                # Round timestamp to interval boundary
                interval_start = self._round_to_interval(timestamp, interval_minutes)
                time_buckets[interval_start].append(data_point)
            
            # Aggregate each time bucket
            aggregated_points = []
            
            for interval_timestamp, points in sorted(time_buckets.items()):
                # Group by provider and pricing type
                provider_data = defaultdict(lambda: defaultdict(list))
                
                for point in points:
                    provider_name = point["provider"]
                    pricing_type = point["pricing_type"]
                    
                    # Normalize to SCU if instance spec available
                    if point.get("instance_spec"):
                        scu_value = self.normalization_service._calculate_scu_value(
                            point["instance_spec"],
                            await self.normalization_service.get_domain_coefficients(domain) or 
                            await self.normalization_service.get_domain_coefficients("general")
                        )
                        if scu_value > 0:
                            price_per_scu = point["price_usd_per_hour"] / scu_value
                            provider_data[provider_name][pricing_type].append(price_per_scu)
                
                # Calculate aggregated values for this interval
                if provider_data:
                    spot_prices = []
                    ondemand_prices = []
                    providers_breakdown = {}
                    
                    for provider_name, pricing_data in provider_data.items():
                        spot_avg = (
                            sum(pricing_data["spot"]) / len(pricing_data["spot"])
                            if pricing_data["spot"] else 0.0
                        )
                        ondemand_avg = (
                            sum(pricing_data["ondemand"]) / len(pricing_data["ondemand"])
                            if pricing_data["ondemand"] else 0.0
                        )
                        
                        if spot_avg > 0:
                            spot_prices.append(spot_avg)
                        if ondemand_avg > 0:
                            ondemand_prices.append(ondemand_avg)
                        
                        providers_breakdown[provider_name] = {
                            "spot": round(spot_avg, 4),
                            "ondemand": round(ondemand_avg, 4)
                        }
                    
                    # Calculate overall indices
                    spot_index = sum(spot_prices) / len(spot_prices) if spot_prices else 0.0
                    ondemand_index = sum(ondemand_prices) / len(ondemand_prices) if ondemand_prices else 0.0
                    
                    aggregated_points.append({
                        "timestamp": interval_timestamp,
                        "spot_index": round(spot_index, 4),
                        "ondemand_index": round(ondemand_index, 4),
                        "providers": providers_breakdown
                    })
            
            return aggregated_points
            
        except Exception as e:
            logger.error(f"Error aggregating historical data: {e}")
            return []
    
    def _round_to_interval(self, timestamp: datetime, interval_minutes: int) -> datetime:
        """Round timestamp to interval boundary"""
        total_minutes = timestamp.hour * 60 + timestamp.minute
        rounded_minutes = (total_minutes // interval_minutes) * interval_minutes
        
        return timestamp.replace(
            hour=rounded_minutes // 60,
            minute=rounded_minutes % 60,
            second=0,
            microsecond=0
        )
    
    async def get_dataset_sha(self) -> str:
        """
        Get SHA-256 hash of current pricing dataset
        
        Returns:
            SHA-256 hash of dataset
        """
        try:
            # Get freshness data from all providers
            freshness_data = await self.provider_service.get_pricing_freshness()
            
            # Create deterministic representation
            dataset_info = {
                "providers": sorted(freshness_data.keys()),
                "timestamps": {
                    provider: timestamp.isoformat()
                    for provider, timestamp in sorted(freshness_data.items())
                },
                "version": "v1.0.0"
            }
            
            # Generate SHA-256 hash
            dataset_json = json.dumps(dataset_info, sort_keys=True)
            sha_hash = hashlib.sha256(dataset_json.encode()).hexdigest()
            
            return sha_hash
            
        except Exception as e:
            logger.error(f"Error generating dataset SHA: {e}")
            # Return a default hash if error occurs
            return hashlib.sha256(f"error_{datetime.utcnow().isoformat()}".encode()).hexdigest()
    
    async def get_data_age_minutes(self) -> int:
        """
        Get age of pricing data in minutes
        
        Returns:
            Age in minutes of oldest provider data
        """
        try:
            freshness_data = await self.provider_service.get_pricing_freshness()
            
            if not freshness_data:
                return 0
            
            # Find oldest timestamp
            oldest_timestamp = min(freshness_data.values())
            age = datetime.utcnow() - oldest_timestamp
            
            return int(age.total_seconds() / 60)
            
        except Exception as e:
            logger.error(f"Error calculating data age: {e}")
            return 0
    
    async def check_database(self) -> bool:
        """
        Check database connectivity
        
        Returns:
            True if database is accessible
        """
        try:
            # For this implementation, we're using in-memory services
            # In production, this would check actual database connection
            return True
            
        except Exception as e:
            logger.error(f"Database check failed: {e}")
            return False
    
    async def get_api_metrics(self) -> Dict[str, Any]:
        """
        Get API performance metrics
        
        Returns:
            Dict with API metrics
        """
        try:
            current_time = datetime.utcnow()
            
            # Calculate request rate (requests in last minute)
            recent_requests = [
                req for req in self.request_metrics
                if (current_time - req["timestamp"]).total_seconds() < 60
            ]
            requests_per_second = len(recent_requests) / 60.0
            
            # Calculate response times
            if self.response_times:
                avg_response_time = sum(self.response_times) / len(self.response_times)
                sorted_times = sorted(self.response_times)
                p95_index = int(len(sorted_times) * 0.95)
                p95_response_time = sorted_times[p95_index] if sorted_times else 0.0
            else:
                avg_response_time = 0.0
                p95_response_time = 0.0
            
            # Get provider lag information
            provider_metrics = await self.provider_service.get_provider_metrics()
            provider_lag = {
                provider: metrics["data_age_minutes"]
                for provider, metrics in provider_metrics.items()
            }
            
            return {
                "total_requests": len(self.request_metrics),
                "requests_per_second": round(requests_per_second, 2),
                "avg_response_time_ms": round(avg_response_time, 2),
                "p95_response_time_ms": round(p95_response_time, 2),
                "error_count": self.error_count,
                "cache_hit_rate": (
                    (self.cache_hits / (self.cache_hits + self.cache_misses) * 100)
                    if (self.cache_hits + self.cache_misses) > 0 else 0.0
                ),
                "provider_lag": provider_lag,
                "active_connections": 1,  # Simplified for this implementation
                "uptime_seconds": 0  # Would track actual uptime in production
            }
            
        except Exception as e:
            logger.error(f"Error getting API metrics: {e}")
            return {
                "total_requests": 0,
                "requests_per_second": 0.0,
                "avg_response_time_ms": 0.0,
                "p95_response_time_ms": 0.0,
                "error_count": 0,
                "cache_hit_rate": 0.0,
                "provider_lag": {},
                "active_connections": 0,
                "uptime_seconds": 0
            }