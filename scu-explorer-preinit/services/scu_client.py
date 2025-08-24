"""
SCU Calculator Microservice Client
Provides interface to integrate with the unified API server
"""

import logging
import httpx
import asyncio
from typing import Dict, Any, Optional, List
from datetime import datetime
import json


logger = logging.getLogger(__name__)


class SCUCalculatorClient:
    """Client for SCU Calculator microservice"""
    
    def __init__(self, base_url: str = "http://localhost:8003", timeout: float = 10.0):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.client: Optional[httpx.AsyncClient] = None
        
        # Performance tracking
        self.request_count = 0
        self.total_time_ms = 0
        self.error_count = 0
    
    async def __aenter__(self):
        """Async context manager entry"""
        self.client = httpx.AsyncClient(
            base_url=self.base_url,
            timeout=self.timeout,
            headers={"Content-Type": "application/json"}
        )
        return self
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Async context manager exit"""
        if self.client:
            await self.client.aclose()
    
    def _get_sync_client(self) -> httpx.Client:
        """Get synchronous client for non-async usage"""
        return httpx.Client(
            base_url=self.base_url,
            timeout=self.timeout,
            headers={"Content-Type": "application/json"}
        )
    
    async def health_check(self) -> Dict[str, Any]:
        """Check health of SCU calculator service"""
        try:
            if not self.client:
                async with httpx.AsyncClient(base_url=self.base_url, timeout=5.0) as client:
                    response = await client.get("/health")
            else:
                response = await self.client.get("/health")
            
            response.raise_for_status()
            return response.json()
            
        except Exception as e:
            logger.error(f"SCU service health check failed: {str(e)}")
            return {"status": "unhealthy", "error": str(e)}
    
    def health_check_sync(self) -> Dict[str, Any]:
        """Synchronous health check"""
        try:
            with self._get_sync_client() as client:
                response = client.get("/health")
                response.raise_for_status()
                return response.json()
                
        except Exception as e:
            logger.error(f"SCU service health check failed: {str(e)}")
            return {"status": "unhealthy", "error": str(e)}
    
    async def calculate_scu(
        self,
        cpu_cores: int,
        memory_gb: float,
        gpu_count: int = 0,
        gpu_type: Optional[str] = None,
        gpu_memory_gb: float = 0,
        workload_type: str = "general",
        runtime_hours: float = 1.0,
        nodes: int = 1,
        tolerance_level: float = 0.95,
        provider: Optional[str] = None,
        instance_type: Optional[str] = None,
        region: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Calculate SCU for given hardware specifications
        
        Returns transparent breakdown: SCU = RawSCU × WEM × SF
        """
        start_time = datetime.utcnow()
        self.request_count += 1
        
        try:
            # Build request payload
            request_data = {
                "hardware": {
                    "cpu_cores": cpu_cores,
                    "memory_gb": memory_gb,
                    "gpu_count": gpu_count,
                    "gpu_type": gpu_type,
                    "gpu_memory_gb": gpu_memory_gb
                },
                "workload": {
                    "workload_type": workload_type,
                    "runtime_hours": runtime_hours,
                    "tolerance_level": tolerance_level
                }
            }
            
            # Add cluster info if multi-node
            if nodes > 1:
                request_data["cluster"] = {
                    "nodes": nodes,
                    "topology": "fat-tree"
                }
            
            # Add provider info if available
            if provider:
                request_data["provider"] = provider
            if instance_type:
                request_data["instance_type"] = instance_type
            if region:
                request_data["region"] = region
            
            # Make request
            if not self.client:
                async with httpx.AsyncClient(base_url=self.base_url, timeout=self.timeout) as client:
                    response = await client.post("/v1/calculate-scu", json=request_data)
            else:
                response = await self.client.post("/v1/calculate-scu", json=request_data)
            
            response.raise_for_status()
            result = response.json()
            
            # Track performance
            calc_time = (datetime.utcnow() - start_time).total_seconds() * 1000
            self.total_time_ms += calc_time
            
            logger.info(f"SCU calculation completed: {result.get('scu_breakdown', {}).get('final_scu', 0):.4f} SCU in {calc_time:.1f}ms")
            
            return result
            
        except httpx.RequestError as e:
            self.error_count += 1
            logger.error(f"SCU calculation request failed: {str(e)}")
            return self._create_error_response(str(e), "request_error")
            
        except httpx.HTTPStatusError as e:
            self.error_count += 1
            logger.error(f"SCU calculation HTTP error {e.response.status_code}: {e.response.text}")
            return self._create_error_response(f"HTTP {e.response.status_code}", "http_error")
            
        except Exception as e:
            self.error_count += 1
            logger.error(f"SCU calculation failed: {str(e)}")
            return self._create_error_response(str(e), "unknown_error")
    
    def calculate_scu_sync(
        self,
        cpu_cores: int,
        memory_gb: float,
        gpu_count: int = 0,
        gpu_type: Optional[str] = None,
        gpu_memory_gb: float = 0,
        workload_type: str = "general",
        runtime_hours: float = 1.0,
        nodes: int = 1,
        tolerance_level: float = 0.95,
        provider: Optional[str] = None,
        instance_type: Optional[str] = None,
        region: Optional[str] = None
    ) -> Dict[str, Any]:
        """Synchronous SCU calculation for non-async contexts"""
        start_time = datetime.utcnow()
        self.request_count += 1
        
        try:
            # Build request payload
            request_data = {
                "hardware": {
                    "cpu_cores": cpu_cores,
                    "memory_gb": memory_gb,
                    "gpu_count": gpu_count,
                    "gpu_type": gpu_type,
                    "gpu_memory_gb": gpu_memory_gb
                },
                "workload": {
                    "workload_type": workload_type,
                    "runtime_hours": runtime_hours,
                    "tolerance_level": tolerance_level
                }
            }
            
            # Add cluster info if multi-node
            if nodes > 1:
                request_data["cluster"] = {
                    "nodes": nodes,
                    "topology": "fat-tree"
                }
            
            # Add provider info if available
            if provider:
                request_data["provider"] = provider
            if instance_type:
                request_data["instance_type"] = instance_type
            if region:
                request_data["region"] = region
            
            # Make request
            with self._get_sync_client() as client:
                response = client.post("/v1/calculate-scu", json=request_data)
            
            response.raise_for_status()
            result = response.json()
            
            # Track performance
            calc_time = (datetime.utcnow() - start_time).total_seconds() * 1000
            self.total_time_ms += calc_time
            
            logger.info(f"SCU calculation completed: {result.get('scu_breakdown', {}).get('final_scu', 0):.4f} SCU in {calc_time:.1f}ms")
            
            return result
            
        except httpx.RequestError as e:
            self.error_count += 1
            logger.error(f"SCU calculation request failed: {str(e)}")
            return self._create_error_response(str(e), "request_error")
            
        except httpx.HTTPStatusError as e:
            self.error_count += 1
            logger.error(f"SCU calculation HTTP error {e.response.status_code}: {e.response.text}")
            return self._create_error_response(f"HTTP {e.response.status_code}", "http_error")
            
        except Exception as e:
            self.error_count += 1
            logger.error(f"SCU calculation failed: {str(e)}")
            return self._create_error_response(str(e), "unknown_error")
    
    async def get_instance_scu(
        self,
        provider: str,
        instance_type: str,
        workload_type: str = "general",
        region: Optional[str] = None
    ) -> Dict[str, Any]:
        """Get precomputed SCU values for known instance types"""
        try:
            url = f"/v1/instance-scu/{provider}/{instance_type}"
            params = {"workload_type": workload_type}
            if region:
                params["region"] = region
            
            if not self.client:
                async with httpx.AsyncClient(base_url=self.base_url, timeout=self.timeout) as client:
                    response = await client.get(url, params=params)
            else:
                response = await self.client.get(url, params=params)
            
            response.raise_for_status()
            return response.json()
            
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 404:
                logger.warning(f"Instance {provider}/{instance_type} not found in catalog")
                return None
            else:
                logger.error(f"Instance lookup HTTP error {e.response.status_code}: {e.response.text}")
                return None
                
        except Exception as e:
            logger.error(f"Instance lookup failed: {str(e)}")
            return None
    
    def get_instance_scu_sync(
        self,
        provider: str,
        instance_type: str,
        workload_type: str = "general",
        region: Optional[str] = None
    ) -> Dict[str, Any]:
        """Synchronous instance SCU lookup"""
        try:
            url = f"/v1/instance-scu/{provider}/{instance_type}"
            params = {"workload_type": workload_type}
            if region:
                params["region"] = region
            
            with self._get_sync_client() as client:
                response = client.get(url, params=params)
            
            response.raise_for_status()
            return response.json()
            
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 404:
                logger.warning(f"Instance {provider}/{instance_type} not found in catalog")
                return None
            else:
                logger.error(f"Instance lookup HTTP error {e.response.status_code}: {e.response.text}")
                return None
                
        except Exception as e:
            logger.error(f"Instance lookup failed: {str(e)}")
            return None
    
    def _create_error_response(self, error_message: str, error_type: str) -> Dict[str, Any]:
        """Create standardized error response"""
        return {
            "success": False,
            "error_message": error_message,
            "error_type": error_type,
            "scu_breakdown": None,
            "confidence_interval": None,
            "performance": {
                "calculation_time_ms": 0,
                "cache_hit": False,
                "model_version": "unavailable",
                "coefficient_sha256": "unavailable"
            },
            "timestamp": datetime.utcnow().isoformat()
        }
    
    def get_performance_stats(self) -> Dict[str, Any]:
        """Get client performance statistics"""
        avg_time = self.total_time_ms / max(1, self.request_count)
        error_rate = self.error_count / max(1, self.request_count)
        
        return {
            "total_requests": self.request_count,
            "total_errors": self.error_count,
            "error_rate": round(error_rate, 3),
            "avg_response_time_ms": round(avg_time, 2),
            "total_time_ms": self.total_time_ms
        }


# Global client instance for easy access
_scu_client: Optional[SCUCalculatorClient] = None


def get_scu_client() -> SCUCalculatorClient:
    """Get global SCU calculator client instance"""
    global _scu_client
    if _scu_client is None:
        _scu_client = SCUCalculatorClient()
    return _scu_client


def set_scu_service_url(url: str):
    """Set SCU service URL for global client"""
    global _scu_client
    _scu_client = SCUCalculatorClient(base_url=url)


# Convenience functions for common operations
async def calculate_scu_simple(
    vcpu: int,
    memory: int,
    workload_type: str = "general",
    gpu_count: int = 0
) -> Dict[str, Any]:
    """Simple SCU calculation function"""
    client = get_scu_client()
    return await client.calculate_scu(
        cpu_cores=vcpu,
        memory_gb=float(memory),
        workload_type=workload_type,
        gpu_count=gpu_count
    )


def calculate_scu_simple_sync(
    vcpu: int,
    memory: int,
    workload_type: str = "general",
    gpu_count: int = 0
) -> Dict[str, Any]:
    """Simple synchronous SCU calculation function"""
    client = get_scu_client()
    return client.calculate_scu_sync(
        cpu_cores=vcpu,
        memory_gb=float(memory),
        workload_type=workload_type,
        gpu_count=gpu_count
    )


def check_scu_service_health() -> bool:
    """Check if SCU service is healthy"""
    client = get_scu_client()
    health = client.health_check_sync()
    return health.get("status") == "healthy"