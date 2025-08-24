"""
Redis caching service for SCU calculations
Provides fast caching of expensive SCU calculations with appropriate TTL
"""

import json
import logging
import hashlib
from typing import Optional, Dict, Any, Union
import redis
import asyncio
from datetime import datetime, timedelta

from ..models.scu_models import SCUCalculationRequest, SCUCalculationResponse
from ..core.config import get_config


logger = logging.getLogger(__name__)


class SCUCacheService:
    """Redis-based caching service for SCU calculations"""
    
    def __init__(self):
        self.config = get_config()
        self.redis_client: Optional[redis.Redis] = None
        self.connection_healthy = False
        
        # Cache statistics
        self.cache_hits = 0
        self.cache_misses = 0
        self.cache_errors = 0
        
        # Initialize Redis connection
        self._initialize_redis()
    
    def _initialize_redis(self):
        """Initialize Redis connection with error handling"""
        try:
            if not self.config.cache_enabled:
                logger.info("Redis caching disabled by configuration")
                return
            
            self.redis_client = redis.Redis(
                host=self.config.redis_host,
                port=self.config.redis_port,
                db=self.config.redis_db,
                password=self.config.redis_password,
                socket_timeout=5,
                socket_connect_timeout=5,
                retry_on_timeout=True,
                decode_responses=True
            )
            
            # Test connection
            self.redis_client.ping()
            self.connection_healthy = True
            logger.info(f"Redis cache connected to {self.config.redis_host}:{self.config.redis_port}")
            
        except redis.RedisError as e:
            logger.warning(f"Redis connection failed: {str(e)}. Operating without cache.")
            self.redis_client = None
            self.connection_healthy = False
        except Exception as e:
            logger.error(f"Unexpected error initializing Redis: {str(e)}")
            self.redis_client = None
            self.connection_healthy = False
    
    def _generate_cache_key(self, request: SCUCalculationRequest) -> str:
        """Generate a consistent cache key for SCU calculation request"""
        # Create a deterministic hash of the request parameters
        key_data = {
            "hardware": {
                "cpu_cores": request.hardware.cpu_cores,
                "memory_gb": request.hardware.memory_gb,
                "gpu_count": request.hardware.gpu_count,
                "gpu_type": request.hardware.gpu_type.value if request.hardware.gpu_type else None,
                "gpu_memory_gb": request.hardware.gpu_memory_gb
            },
            "workload": {
                "workload_type": request.workload.workload_type.value,
                "runtime_hours": request.workload.runtime_hours,
                "parallel_efficiency": request.workload.parallel_efficiency,
                "memory_intensity": request.workload.memory_intensity,
                "io_intensity": request.workload.io_intensity,
                "tolerance_level": request.workload.tolerance_level
            },
            "cluster": {
                "nodes": request.cluster.nodes if request.cluster else 1,
                "topology": request.cluster.topology.value if request.cluster else "fat-tree",
                "interconnect_bandwidth_gbps": request.cluster.interconnect_bandwidth_gbps if request.cluster else None
            },
            "provider": request.provider.value if request.provider else None,
            "instance_type": request.instance_type
        }
        
        # Create SHA-256 hash of the normalized key data
        key_json = json.dumps(key_data, sort_keys=True)
        key_hash = hashlib.sha256(key_json.encode()).hexdigest()[:16]
        
        return f"scu:calc:{key_hash}"
    
    async def get_cached_calculation(self, request: SCUCalculationRequest) -> Optional[SCUCalculationResponse]:
        """Get cached SCU calculation if available"""
        if not self.connection_healthy or not self.redis_client:
            return None
        
        try:
            cache_key = self._generate_cache_key(request)
            
            # Get cached result
            cached_data = self.redis_client.get(cache_key)
            if cached_data is None:
                self.cache_misses += 1
                return None
            
            # Deserialize cached response
            cached_dict = json.loads(cached_data)
            
            # Reconstruct SCUCalculationResponse
            response = self._deserialize_response(cached_dict)
            
            # Update performance metrics to indicate cache hit
            if response and response.performance:
                response.performance.cache_hit = True
                response.performance.calculation_time_ms = 0  # Cached results are instant
            
            self.cache_hits += 1
            logger.debug(f"Cache hit for key {cache_key}")
            return response
            
        except redis.RedisError as e:
            self.cache_errors += 1
            logger.warning(f"Redis error during cache get: {str(e)}")
            return None
        except json.JSONDecodeError as e:
            self.cache_errors += 1
            logger.warning(f"JSON decode error for cached data: {str(e)}")
            return None
        except Exception as e:
            self.cache_errors += 1
            logger.error(f"Unexpected error during cache get: {str(e)}")
            return None
    
    async def cache_calculation(self, request: SCUCalculationRequest, response: SCUCalculationResponse):
        """Cache SCU calculation result"""
        if not self.connection_healthy or not self.redis_client:
            return
        
        # Only cache successful calculations
        if not response.success:
            return
        
        try:
            cache_key = self._generate_cache_key(request)
            
            # Serialize response for caching
            cached_data = self._serialize_response(response)
            cached_json = json.dumps(cached_data)
            
            # Store with TTL
            self.redis_client.setex(
                cache_key,
                self.config.redis_ttl_seconds,
                cached_json
            )
            
            logger.debug(f"Cached calculation for key {cache_key} (TTL: {self.config.redis_ttl_seconds}s)")
            
        except redis.RedisError as e:
            self.cache_errors += 1
            logger.warning(f"Redis error during cache set: {str(e)}")
        except Exception as e:
            self.cache_errors += 1
            logger.error(f"Unexpected error during cache set: {str(e)}")
    
    def _serialize_response(self, response: SCUCalculationResponse) -> Dict[str, Any]:
        """Serialize SCUCalculationResponse for caching"""
        return {
            "request_id": response.request_id,
            "success": response.success,
            "scu_breakdown": {
                "raw_scu": response.scu_breakdown.raw_scu,
                "wem": response.scu_breakdown.wem,
                "wem_components": {
                    "instruction_efficiency": response.scu_breakdown.wem_components.instruction_efficiency,
                    "allocation_efficiency": response.scu_breakdown.wem_components.allocation_efficiency,
                    "memory_efficiency": response.scu_breakdown.wem_components.memory_efficiency,
                    "orchestration_efficiency": response.scu_breakdown.wem_components.orchestration_efficiency
                },
                "scaling_factor": response.scu_breakdown.scaling_factor,
                "final_scu": response.scu_breakdown.final_scu,
                "variance_percentage": response.scu_breakdown.variance_percentage,
                "confidence_interval": response.scu_breakdown.confidence_interval,
                "calculation_method": response.scu_breakdown.calculation_method,
                "baseline_reference": response.scu_breakdown.baseline_reference
            } if response.scu_breakdown else None,
            "confidence_interval": {
                "lower_bound": response.confidence_interval.lower_bound,
                "upper_bound": response.confidence_interval.upper_bound,
                "confidence_level": response.confidence_interval.confidence_level
            } if response.confidence_interval else None,
            "performance": {
                "calculation_time_ms": response.performance.calculation_time_ms,
                "cache_hit": False,  # Original calculation, not cached
                "model_version": response.performance.model_version,
                "coefficient_sha256": response.performance.coefficient_sha256
            },
            "timestamp": response.timestamp.isoformat(),
            "error_message": response.error_message,
            "warnings": response.warnings,
            "cached_at": datetime.utcnow().isoformat()
        }
    
    def _deserialize_response(self, cached_data: Dict[str, Any]) -> Optional[SCUCalculationResponse]:
        """Deserialize cached data back to SCUCalculationResponse"""
        try:
            from ..models.scu_models import (
                SCUCalculationResponse, SCUBreakdown, WEMComponents,
                PerformanceMetrics, ConfidenceInterval
            )
            
            # Reconstruct WEM components
            wem_data = cached_data["scu_breakdown"]["wem_components"]
            wem_components = WEMComponents(
                instruction_efficiency=wem_data["instruction_efficiency"],
                allocation_efficiency=wem_data["allocation_efficiency"],
                memory_efficiency=wem_data["memory_efficiency"],
                orchestration_efficiency=wem_data["orchestration_efficiency"]
            )
            
            # Reconstruct SCU breakdown
            breakdown_data = cached_data["scu_breakdown"]
            scu_breakdown = SCUBreakdown(
                raw_scu=breakdown_data["raw_scu"],
                wem=breakdown_data["wem"],
                wem_components=wem_components,
                scaling_factor=breakdown_data["scaling_factor"],
                final_scu=breakdown_data["final_scu"],
                variance_percentage=breakdown_data["variance_percentage"],
                confidence_interval=breakdown_data["confidence_interval"],
                calculation_method=breakdown_data["calculation_method"],
                baseline_reference=breakdown_data["baseline_reference"]
            )
            
            # Reconstruct confidence interval
            ci_data = cached_data.get("confidence_interval")
            confidence_interval = None
            if ci_data:
                confidence_interval = ConfidenceInterval(
                    lower_bound=ci_data["lower_bound"],
                    upper_bound=ci_data["upper_bound"],
                    confidence_level=ci_data["confidence_level"]
                )
            
            # Reconstruct performance metrics
            perf_data = cached_data["performance"]
            performance = PerformanceMetrics(
                calculation_time_ms=0,  # Cached result is instant
                cache_hit=True,
                model_version=perf_data["model_version"],
                coefficient_sha256=perf_data["coefficient_sha256"]
            )
            
            # Reconstruct response
            return SCUCalculationResponse(
                request_id=cached_data["request_id"],
                success=cached_data["success"],
                scu_breakdown=scu_breakdown,
                confidence_interval=confidence_interval,
                performance=performance,
                timestamp=datetime.fromisoformat(cached_data["timestamp"]),
                error_message=cached_data.get("error_message"),
                warnings=cached_data.get("warnings", [])
            )
            
        except (KeyError, ValueError, TypeError) as e:
            logger.warning(f"Failed to deserialize cached response: {str(e)}")
            return None
    
    def get_cache_statistics(self) -> Dict[str, Union[int, float, bool]]:
        """Get cache performance statistics"""
        total_requests = self.cache_hits + self.cache_misses
        hit_rate = self.cache_hits / max(1, total_requests)
        
        stats = {
            "cache_enabled": self.config.cache_enabled,
            "connection_healthy": self.connection_healthy,
            "cache_hits": self.cache_hits,
            "cache_misses": self.cache_misses,
            "cache_errors": self.cache_errors,
            "total_requests": total_requests,
            "hit_rate": round(hit_rate, 3),
            "ttl_seconds": self.config.redis_ttl_seconds
        }
        
        # Get Redis info if connected
        if self.connection_healthy and self.redis_client:
            try:
                redis_info = self.redis_client.info()
                stats.update({
                    "redis_memory_used": redis_info.get("used_memory_human", "unknown"),
                    "redis_keyspace": redis_info.get(f"db{self.config.redis_db}", {}),
                    "redis_uptime": redis_info.get("uptime_in_seconds", 0)
                })
            except redis.RedisError:
                pass
        
        return stats
    
    def flush_cache(self, pattern: str = "scu:*") -> int:
        """Flush cache entries matching pattern"""
        if not self.connection_healthy or not self.redis_client:
            return 0
        
        try:
            keys = self.redis_client.keys(pattern)
            if keys:
                deleted = self.redis_client.delete(*keys)
                logger.info(f"Flushed {deleted} cache entries matching pattern '{pattern}'")
                return deleted
            return 0
            
        except redis.RedisError as e:
            logger.error(f"Error flushing cache: {str(e)}")
            return 0
    
    def health_check(self) -> Dict[str, Any]:
        """Health check for cache service"""
        if not self.config.cache_enabled:
            return {
                "status": "disabled",
                "healthy": True,
                "message": "Caching disabled by configuration"
            }
        
        try:
            if self.redis_client:
                # Test connection
                latency = self.redis_client.ping()
                self.connection_healthy = True
                
                return {
                    "status": "healthy",
                    "healthy": True,
                    "latency_ms": round(latency * 1000, 2),
                    "host": self.config.redis_host,
                    "port": self.config.redis_port,
                    "db": self.config.redis_db
                }
            else:
                return {
                    "status": "disconnected",
                    "healthy": False,
                    "message": "Redis client not initialized"
                }
                
        except redis.RedisError as e:
            self.connection_healthy = False
            return {
                "status": "unhealthy",
                "healthy": False,
                "error": str(e)
            }
    
    def reconnect(self):
        """Attempt to reconnect to Redis"""
        logger.info("Attempting to reconnect to Redis")
        self._initialize_redis()