"""
Redis caching service for Price-Quote Index API
"""
import json
import logging
import hashlib
from typing import Any, Dict, Optional, Union
from datetime import datetime, timedelta
import aioredis
import asyncio

logger = logging.getLogger(__name__)


class CacheService:
    """Redis-based caching service with 15-minute TTL for hot data"""
    
    def __init__(self, redis_config: Optional[Dict[str, Any]] = None):
        """
        Initialize cache service
        
        Args:
            redis_config: Redis configuration dict
        """
        self.redis_config = redis_config or {
            "host": "localhost",
            "port": 6379,
            "db": 0,
            "decode_responses": True,
            "retry_on_timeout": True,
            "socket_connect_timeout": 5,
            "socket_timeout": 5
        }
        
        self.redis: Optional[aioredis.Redis] = None
        self.default_ttl = 900  # 15 minutes default TTL
        self.key_prefix = "scu_price_index:"
        
        # Connection pool configuration
        self.pool_config = {
            "max_connections": 20,
            "retry_on_timeout": True,
            "health_check_interval": 30
        }
        
    async def connect(self) -> None:
        """Establish Redis connection with connection pooling"""
        try:
            # Create connection pool
            self.redis = aioredis.Redis(
                connection_pool=aioredis.ConnectionPool.from_url(
                    f"redis://{self.redis_config['host']}:{self.redis_config['port']}/{self.redis_config['db']}",
                    **self.pool_config
                )
            )
            
            # Test connection
            await self.redis.ping()
            logger.info("Connected to Redis successfully")
            
        except Exception as e:
            logger.warning(f"Failed to connect to Redis: {e} - Running without cache")
            self.redis = None
            # Don't raise - allow service to run without Redis
    
    async def disconnect(self) -> None:
        """Close Redis connection"""
        if self.redis:
            await self.redis.close()
            logger.info("Disconnected from Redis")
    
    async def ping(self) -> bool:
        """Test Redis connection"""
        try:
            if not self.redis:
                await self.connect()
            await self.redis.ping()
            return True
        except Exception as e:
            logger.error(f"Redis ping failed: {e}")
            return False
    
    def _generate_key(self, key: str) -> str:
        """Generate prefixed cache key"""
        return f"{self.key_prefix}{key}"
    
    def _serialize_value(self, value: Any) -> str:
        """Serialize value for Redis storage"""
        if isinstance(value, (str, int, float, bool)):
            return str(value)
        
        # For complex objects, use JSON serialization
        try:
            if isinstance(value, datetime):
                return value.isoformat()
            return json.dumps(value, default=str)
        except Exception as e:
            logger.error(f"Failed to serialize value: {e}")
            return str(value)
    
    def _deserialize_value(self, value: str) -> Any:
        """Deserialize value from Redis"""
        if not value:
            return None
        
        # Try to parse as JSON first
        try:
            return json.loads(value)
        except json.JSONDecodeError:
            # Return as string if JSON parsing fails
            return value
    
    async def get(self, key: str) -> Optional[Any]:
        """
        Get value from cache
        
        Args:
            key: Cache key
            
        Returns:
            Cached value or None if not found
        """
        try:
            if not self.redis:
                return None  # Cache not available
            
            cache_key = self._generate_key(key)
            value = await self.redis.get(cache_key)
            
            if value is not None:
                return self._deserialize_value(value)
            
            return None
            
        except Exception as e:
            logger.error(f"Cache get error for key {key}: {e}")
            return None
    
    async def set(
        self,
        key: str,
        value: Any,
        ttl_seconds: Optional[int] = None
    ) -> bool:
        """
        Set value in cache with TTL
        
        Args:
            key: Cache key
            value: Value to cache
            ttl_seconds: Time to live in seconds (default: 900)
            
        Returns:
            True if successful, False otherwise
        """
        try:
            if not self.redis:
                return False  # Cache not available, but not an error
            
            cache_key = self._generate_key(key)
            serialized_value = self._serialize_value(value)
            ttl = ttl_seconds or self.default_ttl
            
            await self.redis.setex(cache_key, ttl, serialized_value)
            return True
            
        except Exception as e:
            logger.error(f"Cache set error for key {key}: {e}")
            return False
    
    async def delete(self, key: str) -> bool:
        """
        Delete value from cache
        
        Args:
            key: Cache key
            
        Returns:
            True if deleted, False otherwise
        """
        try:
            if not self.redis:
                await self.connect()
            
            cache_key = self._generate_key(key)
            result = await self.redis.delete(cache_key)
            return result > 0
            
        except Exception as e:
            logger.error(f"Cache delete error for key {key}: {e}")
            return False
    
    async def exists(self, key: str) -> bool:
        """
        Check if key exists in cache
        
        Args:
            key: Cache key
            
        Returns:
            True if key exists, False otherwise
        """
        try:
            if not self.redis:
                await self.connect()
            
            cache_key = self._generate_key(key)
            result = await self.redis.exists(cache_key)
            return result > 0
            
        except Exception as e:
            logger.error(f"Cache exists check error for key {key}: {e}")
            return False
    
    async def get_ttl(self, key: str) -> Optional[int]:
        """
        Get remaining TTL for a key
        
        Args:
            key: Cache key
            
        Returns:
            TTL in seconds, None if key doesn't exist, -1 if no TTL
        """
        try:
            if not self.redis:
                await self.connect()
            
            cache_key = self._generate_key(key)
            ttl = await self.redis.ttl(cache_key)
            
            if ttl == -2:  # Key doesn't exist
                return None
            elif ttl == -1:  # Key exists but no TTL
                return -1
            else:
                return ttl
                
        except Exception as e:
            logger.error(f"Cache TTL check error for key {key}: {e}")
            return None
    
    async def increment(self, key: str, amount: int = 1) -> Optional[int]:
        """
        Increment counter value
        
        Args:
            key: Cache key
            amount: Amount to increment by
            
        Returns:
            New value after increment
        """
        try:
            if not self.redis:
                await self.connect()
            
            cache_key = self._generate_key(key)
            result = await self.redis.incrby(cache_key, amount)
            return result
            
        except Exception as e:
            logger.error(f"Cache increment error for key {key}: {e}")
            return None
    
    async def get_multi(self, keys: list[str]) -> Dict[str, Any]:
        """
        Get multiple values from cache
        
        Args:
            keys: List of cache keys
            
        Returns:
            Dict mapping keys to values
        """
        try:
            if not self.redis:
                await self.connect()
            
            cache_keys = [self._generate_key(key) for key in keys]
            values = await self.redis.mget(cache_keys)
            
            result = {}
            for i, (original_key, value) in enumerate(zip(keys, values)):
                if value is not None:
                    result[original_key] = self._deserialize_value(value)
            
            return result
            
        except Exception as e:
            logger.error(f"Cache multi-get error: {e}")
            return {}
    
    async def set_multi(
        self,
        key_value_pairs: Dict[str, Any],
        ttl_seconds: Optional[int] = None
    ) -> bool:
        """
        Set multiple values in cache
        
        Args:
            key_value_pairs: Dict mapping keys to values
            ttl_seconds: Time to live in seconds
            
        Returns:
            True if all successful, False otherwise
        """
        try:
            if not self.redis:
                await self.connect()
            
            pipe = self.redis.pipeline()
            ttl = ttl_seconds or self.default_ttl
            
            for key, value in key_value_pairs.items():
                cache_key = self._generate_key(key)
                serialized_value = self._serialize_value(value)
                pipe.setex(cache_key, ttl, serialized_value)
            
            await pipe.execute()
            return True
            
        except Exception as e:
            logger.error(f"Cache multi-set error: {e}")
            return False
    
    async def flush_pattern(self, pattern: str) -> int:
        """
        Delete all keys matching pattern
        
        Args:
            pattern: Key pattern (supports wildcards)
            
        Returns:
            Number of keys deleted
        """
        try:
            if not self.redis:
                await self.connect()
            
            full_pattern = f"{self.key_prefix}{pattern}"
            keys = await self.redis.keys(full_pattern)
            
            if keys:
                deleted = await self.redis.delete(*keys)
                logger.info(f"Deleted {deleted} keys matching pattern {pattern}")
                return deleted
            
            return 0
            
        except Exception as e:
            logger.error(f"Cache flush pattern error: {e}")
            return 0
    
    async def get_metrics(self) -> Dict[str, Any]:
        """
        Get cache performance metrics
        
        Returns:
            Dict with cache metrics
        """
        try:
            if not self.redis:
                await self.connect()
            
            # Get Redis info
            info = await self.redis.info()
            
            # Calculate hit rate from Redis stats
            keyspace_hits = info.get("keyspace_hits", 0)
            keyspace_misses = info.get("keyspace_misses", 0)
            total_commands = keyspace_hits + keyspace_misses
            
            hit_rate = (keyspace_hits / total_commands * 100) if total_commands > 0 else 0.0
            
            # Memory usage
            used_memory = info.get("used_memory", 0)
            used_memory_mb = used_memory / (1024 * 1024)
            
            return {
                "hit_rate": round(hit_rate, 2),
                "keyspace_hits": keyspace_hits,
                "keyspace_misses": keyspace_misses,
                "total_keys": info.get("db0", {}).get("keys", 0) if "db0" in info else 0,
                "memory_usage_mb": round(used_memory_mb, 2),
                "connected_clients": info.get("connected_clients", 0),
                "commands_processed": info.get("total_commands_processed", 0),
                "uptime_seconds": info.get("uptime_in_seconds", 0)
            }
            
        except Exception as e:
            logger.error(f"Error getting cache metrics: {e}")
            return {
                "hit_rate": 0.0,
                "keyspace_hits": 0,
                "keyspace_misses": 0,
                "total_keys": 0,
                "memory_usage_mb": 0.0,
                "connected_clients": 0,
                "commands_processed": 0,
                "uptime_seconds": 0
            }
    
    async def health_check(self) -> Dict[str, Any]:
        """
        Perform comprehensive health check
        
        Returns:
            Health check results
        """
        health_status = {
            "status": "unhealthy",
            "timestamp": datetime.utcnow().isoformat(),
            "checks": {}
        }
        
        try:
            # Test basic connection
            if await self.ping():
                health_status["checks"]["connection"] = "healthy"
            else:
                health_status["checks"]["connection"] = "unhealthy"
                return health_status
            
            # Test write operation
            test_key = "health_check_test"
            test_value = {"timestamp": datetime.utcnow().isoformat()}
            
            if await self.set(test_key, test_value, ttl_seconds=10):
                health_status["checks"]["write"] = "healthy"
            else:
                health_status["checks"]["write"] = "unhealthy"
                return health_status
            
            # Test read operation
            retrieved_value = await self.get(test_key)
            if retrieved_value is not None:
                health_status["checks"]["read"] = "healthy"
            else:
                health_status["checks"]["read"] = "unhealthy"
                return health_status
            
            # Clean up test key
            await self.delete(test_key)
            health_status["checks"]["cleanup"] = "healthy"
            
            # Get performance metrics
            metrics = await self.get_metrics()
            health_status["metrics"] = metrics
            
            # Overall status
            health_status["status"] = "healthy"
            
        except Exception as e:
            logger.error(f"Cache health check failed: {e}")
            health_status["checks"]["error"] = str(e)
        
        return health_status