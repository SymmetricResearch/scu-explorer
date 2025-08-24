"""
FastAPI routes for SCU Calculator microservice
Provides transparent SCU = RawSCU × WEM × SF calculations
"""

import logging
import time
import uuid
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException, Query, Path, Depends
from fastapi.responses import JSONResponse

from ..models.scu_models import (
    SCUCalculationRequest, SCUCalculationResponse, BatchSCUCalculationRequest,
    BatchSCUCalculationResponse, InstanceSCULookup, HealthStatus,
    SCUCalculationMetrics, WorkloadType, Provider, HardwareSpecs,
    WorkloadCharacteristics
)
from ..services.scu_calculator import SCUCalculationService
from ..services.instance_lookup import InstanceLookupService
from ..services.cache_service import SCUCacheService
from ..core.config import get_config, get_coefficients


logger = logging.getLogger(__name__)

# Initialize services
scu_service = SCUCalculationService()
instance_service = InstanceLookupService()
cache_service = SCUCacheService()

# Router
router = APIRouter()

# Service startup time for uptime calculation
service_start_time = datetime.utcnow()


@router.get("/health", response_model=HealthStatus)
async def health_check():
    """Health check endpoint with service status"""
    uptime = (datetime.utcnow() - service_start_time).total_seconds()
    
    # Check Redis connection
    cache_health = cache_service.health_check()
    redis_connected = cache_health.get("healthy", False)
    
    # Get cache stats
    cache_stats = cache_service.get_cache_statistics()
    
    return HealthStatus(
        status="healthy",
        version=get_config().service_version,
        uptime_seconds=uptime,
        redis_connected=redis_connected,
        model_loaded=True,
        cache_stats=cache_stats
    )


@router.post("/v1/calculate-scu", response_model=SCUCalculationResponse)
async def calculate_scu(request: SCUCalculationRequest):
    """
    Calculate SCU for given hardware specs and workload
    Returns transparent breakdown: SCU = RawSCU × WEM × SF
    """
    start_time = time.time()
    
    try:
        logger.info(f"SCU calculation request {request.request_id}: {request.hardware.cpu_cores}C/{request.hardware.memory_gb}GB/{request.hardware.gpu_count}GPU - {request.workload.workload_type.value}")
        
        # Check cache first
        cached_result = await cache_service.get_cached_calculation(request)
        if cached_result:
            logger.info(f"Returning cached result for request {request.request_id}")
            return cached_result
        
        # Perform calculation
        response = await scu_service.calculate_scu(request)
        
        # Cache successful results
        if response.success:
            await cache_service.cache_calculation(request, response)
        
        # Check performance target
        calc_time = int((time.time() - start_time) * 1000)
        if calc_time > get_config().target_p95_latency_ms:
            logger.warning(f"Request {request.request_id} exceeded target latency: {calc_time}ms")
        
        logger.info(f"SCU calculation completed for {request.request_id}: {response.scu_breakdown.final_scu if response.scu_breakdown else 0:.4f} SCU in {calc_time}ms")
        
        return response
        
    except Exception as e:
        logger.error(f"SCU calculation failed for request {request.request_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Calculation failed: {str(e)}")


@router.post("/v1/calculate-scu/batch", response_model=BatchSCUCalculationResponse)
async def calculate_scu_batch(batch_request: BatchSCUCalculationRequest):
    """Calculate SCU for multiple requests in batch"""
    start_time = time.time()
    
    try:
        logger.info(f"Batch SCU calculation request {batch_request.batch_id}: {len(batch_request.calculations)} calculations")
        
        # Validate batch size
        if len(batch_request.calculations) > get_config().max_batch_size:
            raise HTTPException(
                status_code=400,
                detail=f"Batch size {len(batch_request.calculations)} exceeds maximum {get_config().max_batch_size}"
            )
        
        results = []
        successful = 0
        failed = 0
        
        # Process each calculation
        for calc_request in batch_request.calculations:
            try:
                # Check cache first
                cached_result = await cache_service.get_cached_calculation(calc_request)
                if cached_result:
                    result = cached_result
                else:
                    # Perform calculation
                    result = await scu_service.calculate_scu(calc_request)
                    
                    # Cache successful results
                    if result.success:
                        await cache_service.cache_calculation(calc_request, result)
                
                results.append(result)
                
                if result.success:
                    successful += 1
                else:
                    failed += 1
                    
            except Exception as e:
                logger.error(f"Batch calculation failed for request {calc_request.request_id}: {str(e)}")
                
                # Create error response
                error_response = SCUCalculationResponse(
                    request_id=calc_request.request_id,
                    success=False,
                    error_message=str(e),
                    performance=scu_service.get_metrics()  # Use current metrics
                )
                results.append(error_response)
                failed += 1
        
        total_time_ms = int((time.time() - start_time) * 1000)
        
        logger.info(f"Batch calculation {batch_request.batch_id} completed: {successful} successful, {failed} failed in {total_time_ms}ms")
        
        return BatchSCUCalculationResponse(
            batch_id=batch_request.batch_id,
            total_requests=len(batch_request.calculations),
            successful_calculations=successful,
            failed_calculations=failed,
            results=results,
            total_time_ms=total_time_ms
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Batch calculation failed for batch {batch_request.batch_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Batch calculation failed: {str(e)}")


@router.get("/v1/instance-scu/{provider}/{instance_type}")
async def get_instance_scu(
    provider: str = Path(..., description="Cloud provider (aws, azure, gcp)"),
    instance_type: str = Path(..., description="Instance type (e.g., 'c5.xlarge')"),
    region: Optional[str] = Query(None, description="Cloud region"),
    workload_type: WorkloadType = Query(WorkloadType.GENERAL, description="Workload type")
):
    """Get precomputed SCU values for known instance types"""
    try:
        logger.info(f"Instance SCU lookup: {provider}/{instance_type} - {workload_type.value}")
        
        # Validate provider
        try:
            provider_enum = Provider(provider.lower())
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid provider: {provider}")
        
        # Lookup instance
        instance_lookup = instance_service.get_instance_scu(
            provider=provider.lower(),
            instance_type=instance_type,
            region=region,
            workload_type=workload_type
        )
        
        if not instance_lookup:
            raise HTTPException(
                status_code=404,
                detail=f"Instance {provider}/{instance_type} not found in catalog"
            )
        
        # Get specific SCU value for workload
        scu_value = instance_lookup.scu_values.get(workload_type)
        if scu_value is None:
            raise HTTPException(
                status_code=404,
                detail=f"SCU value not available for workload type {workload_type.value}"
            )
        
        # Create response with additional metadata
        response = {
            "provider": instance_lookup.provider.value,
            "instance_type": instance_lookup.instance_type,
            "region": instance_lookup.region,
            "workload_type": workload_type.value,
            "scu_value": scu_value,
            "hardware_specs": {
                "cpu_cores": instance_lookup.hardware.cpu_cores,
                "memory_gb": instance_lookup.hardware.memory_gb,
                "gpu_count": instance_lookup.hardware.gpu_count,
                "gpu_type": instance_lookup.hardware.gpu_type.value if instance_lookup.hardware.gpu_type else None,
                "gpu_memory_gb": instance_lookup.hardware.gpu_memory_gb
            },
            "all_workload_values": {wl.value: val for wl, val in instance_lookup.scu_values.items()},
            "metadata": {
                "last_updated": instance_lookup.last_updated.isoformat(),
                "data_source": instance_lookup.data_source,
                "calculation_method": "precomputed_catalog"
            }
        }
        
        logger.info(f"Instance lookup successful: {provider}/{instance_type} = {scu_value} SCU")
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Instance lookup failed for {provider}/{instance_type}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Instance lookup failed: {str(e)}")


@router.get("/v1/scu-breakdown/{calculation_id}")
async def get_scu_breakdown(calculation_id: str = Path(..., description="Calculation ID")):
    """Get detailed SCU breakdown for a previous calculation"""
    # Note: This would typically require storing calculation results in a database
    # For now, return an informational message
    
    return JSONResponse(
        status_code=501,
        content={
            "message": "SCU breakdown retrieval not yet implemented",
            "calculation_id": calculation_id,
            "note": "Use real-time calculation endpoints for detailed breakdowns",
            "available_endpoints": [
                "POST /v1/calculate-scu",
                "GET /v1/instance-scu/{provider}/{instance_type}"
            ]
        }
    )


@router.get("/v1/instances")
async def list_instances(
    provider: Optional[str] = Query(None, description="Filter by provider"),
    gpu_only: bool = Query(False, description="Only return GPU instances"),
    gpu_type: Optional[str] = Query(None, description="Filter by GPU type")
):
    """List available instances in the catalog"""
    try:
        if provider:
            # List instances for specific provider
            instances = instance_service.get_instances_by_provider(provider)
            if not instances:
                raise HTTPException(status_code=404, detail=f"No instances found for provider {provider}")
            
            # Filter GPU instances if requested
            if gpu_only:
                gpu_instances = instance_service.get_instances_with_gpu(gpu_type)
                instances = [inst["instance_type"] for inst in gpu_instances if inst["provider"] == provider]
            
            return {
                "provider": provider,
                "instances": instances,
                "count": len(instances)
            }
        else:
            # List all instances
            if gpu_only:
                instances = instance_service.get_instances_with_gpu(gpu_type)
            else:
                instances = instance_service.get_all_instances()
            
            return {
                "instances": instances,
                "count": len(instances),
                "filters": {
                    "gpu_only": gpu_only,
                    "gpu_type": gpu_type
                }
            }
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Instance listing failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Instance listing failed: {str(e)}")


@router.get("/v1/similar-instances")
async def find_similar_instances(
    cpu_cores: int = Query(..., ge=1, le=1024, description="Target CPU cores"),
    memory_gb: float = Query(..., ge=0.5, le=8192, description="Target memory in GB"),
    gpu_count: int = Query(0, ge=0, le=16, description="Target GPU count"),
    tolerance: float = Query(0.2, ge=0.1, le=0.5, description="Matching tolerance (0.1-0.5)")
):
    """Find instances with similar hardware specifications"""
    try:
        similar_instances = instance_service.get_similar_instances(
            cpu_cores=cpu_cores,
            memory_gb=memory_gb,
            gpu_count=gpu_count,
            tolerance=tolerance
        )
        
        return {
            "target_specs": {
                "cpu_cores": cpu_cores,
                "memory_gb": memory_gb,
                "gpu_count": gpu_count
            },
            "tolerance": tolerance,
            "matches": similar_instances,
            "count": len(similar_instances)
        }
        
    except Exception as e:
        logger.error(f"Similar instances search failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Similar instances search failed: {str(e)}")


@router.get("/v1/workload-stats")
async def get_workload_statistics(workload_type: WorkloadType = Query(..., description="Workload type")):
    """Get SCU statistics for a specific workload type across all instances"""
    try:
        stats = instance_service.get_scu_range_for_workload(workload_type)
        
        return {
            "workload_type": workload_type.value,
            "scu_statistics": stats,
            "description": f"SCU value distribution for {workload_type.value} workloads"
        }
        
    except Exception as e:
        logger.error(f"Workload statistics failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Workload statistics failed: {str(e)}")


@router.get("/v1/metrics", response_model=SCUCalculationMetrics)
async def get_metrics():
    """Get service performance metrics"""
    try:
        # Get calculation service metrics
        calc_metrics = scu_service.get_metrics()
        
        # Get cache metrics
        cache_stats = cache_service.get_cache_statistics()
        
        # Calculate time window (last hour)
        window_end = datetime.utcnow()
        window_start = window_end - timedelta(hours=1)
        
        return SCUCalculationMetrics(
            total_calculations=calc_metrics["total_calculations"],
            successful_calculations=calc_metrics["total_calculations"],  # Assuming all successful for now
            failed_calculations=0,  # Would need to track this separately
            cache_hits=cache_stats["cache_hits"],
            cache_misses=cache_stats["cache_misses"],
            avg_calculation_time_ms=calc_metrics["avg_calculation_time_ms"],
            p95_calculation_time_ms=calc_metrics["avg_calculation_time_ms"] * 1.5,  # Rough estimate
            p99_calculation_time_ms=calc_metrics["avg_calculation_time_ms"] * 2.0,  # Rough estimate
            window_start=window_start,
            window_end=window_end
        )
        
    except Exception as e:
        logger.error(f"Metrics collection failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Metrics collection failed: {str(e)}")


@router.get("/v1/catalog-info")
async def get_catalog_info():
    """Get information about the instance catalog"""
    try:
        metadata = instance_service.get_catalog_metadata()
        validation = instance_service.validate_catalog()
        coefficients = get_coefficients()
        
        return {
            "catalog_metadata": metadata,
            "validation_results": validation,
            "coefficient_info": {
                "version": coefficients.config.model_version,
                "hash": coefficients.coefficients_hash,
                "baseline_reference": coefficients.config.baseline_reference
            }
        }
        
    except Exception as e:
        logger.error(f"Catalog info failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Catalog info failed: {str(e)}")


@router.post("/v1/cache/flush")
async def flush_cache():
    """Flush Redis cache (admin endpoint)"""
    try:
        deleted_count = cache_service.flush_cache()
        
        return {
            "message": f"Cache flushed successfully",
            "deleted_entries": deleted_count,
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Cache flush failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Cache flush failed: {str(e)}")


@router.get("/v1/cache/stats")
async def get_cache_stats():
    """Get detailed cache statistics"""
    try:
        stats = cache_service.get_cache_statistics()
        health = cache_service.health_check()
        
        return {
            "cache_statistics": stats,
            "health_status": health,
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Cache stats failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Cache stats failed: {str(e)}")