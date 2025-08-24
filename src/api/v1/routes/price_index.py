"""
Price-Quote Index API endpoints for SCU Explorer
"""
import logging
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from fastapi.responses import JSONResponse

from ..schemas.price_index import (
    PriceIndexRequest, PriceIndexResponse,
    QuoteHistoryRequest, QuoteHistoryResponse,
    HealthCheckResponse, MetricsResponse,
    DomainType, Region, CloudProvider
)
from ...services.price_service import PriceService
from ...services.cache_service import CacheService
from ...services.provider_service import ProviderService
from ...services.normalization_service import NormalizationService
from ...middleware.api_key_middleware import require_api_key

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/v1", tags=["price-index"])

# Dependency injection for services  
async def get_price_service(request: Request) -> PriceService:
    """Get price service instance from app state"""
    return request.app.state.price_service

async def get_cache_service(request: Request) -> CacheService:
    """Get cache service instance from app state"""
    return request.app.state.cache_service

async def get_provider_service(request: Request) -> ProviderService:
    """Get provider service instance from app state"""
    return request.app.state.provider_service

async def get_normalization_service(request: Request) -> NormalizationService:
    """Get normalization service instance from app state"""
    return request.app.state.normalization_service


@router.get("/price-index", response_model=PriceIndexResponse)
async def get_price_index(
    domain: Optional[DomainType] = Query(
        default=DomainType.GENERAL,
        description="Domain for SCU normalization"
    ),
    region: Optional[Region] = Query(
        default=None,
        description="Cloud region filter"
    ),
    providers: Optional[str] = Query(
        default=None,
        description="Comma-separated list of providers (aws,azure,gcp)"
    ),
    include_historical: Optional[bool] = Query(
        default=False,
        description="Include historical trend data"
    ),
    api_key: str = Depends(require_api_key),
    price_service: PriceService = Depends(get_price_service),
    cache_service: CacheService = Depends(get_cache_service),
    normalization_service: NormalizationService = Depends(get_normalization_service)
) -> PriceIndexResponse:
    """
    Get current price index for specified domain and region
    
    Returns normalized SCU pricing across cloud providers with:
    - Spot and on-demand pricing indices
    - Per-provider breakdown
    - Data freshness and cache information
    - SHA hashes for coefficient verification
    """
    try:
        start_time = datetime.utcnow()
        
        # Parse provider list
        provider_list = None
        if providers:
            provider_list = [p.strip().lower() for p in providers.split(",")]
            # Validate providers
            valid_providers = [p.value for p in CloudProvider]
            for provider in provider_list:
                if provider not in valid_providers:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Invalid provider: {provider}. Valid providers: {valid_providers}"
                    )
        
        # Generate cache key
        cache_key = f"price_index:{domain.value}:{region or 'global'}:{','.join(provider_list or [])}"
        
        # Try cache first
        cached_result = await cache_service.get(cache_key)
        if cached_result:
            logger.info(f"Cache hit for price index: {cache_key}")
            return PriceIndexResponse.parse_obj(cached_result)
        
        logger.info(f"Cache miss for price index: {cache_key}")
        
        # Get current pricing data from all providers
        pricing_data = await price_service.get_current_pricing(
            domain=domain.value,
            region=region.value if region else None,
            providers=provider_list
        )
        
        if not pricing_data:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="No pricing data available from providers"
            )
        
        # Normalize prices to SCU
        normalized_prices = await normalization_service.normalize_to_scu(
            pricing_data=pricing_data,
            domain=domain.value
        )
        
        # Calculate aggregated indices
        spot_prices = []
        ondemand_prices = []
        provider_breakdown = {}
        
        for provider_name, prices in normalized_prices.items():
            spot_price = prices.get("spot", 0.0)
            ondemand_price = prices.get("ondemand", 0.0)
            
            spot_prices.append(spot_price)
            ondemand_prices.append(ondemand_price)
            
            provider_breakdown[provider_name] = {
                "spot": round(spot_price, 4),
                "ondemand": round(ondemand_price, 4)
            }
        
        # Calculate weighted averages (simple average for now)
        spot_index = sum(spot_prices) / len(spot_prices) if spot_prices else 0.0
        ondemand_index = sum(ondemand_prices) / len(ondemand_prices) if ondemand_prices else 0.0
        
        # Get coefficient and dataset hashes
        coeff_sha = await normalization_service.get_coefficient_sha(domain.value)
        dataset_sha = await price_service.get_dataset_sha()
        
        # Calculate data freshness
        data_freshness_minutes = await price_service.get_data_age_minutes()
        
        # Build response
        response = PriceIndexResponse(
            domain=domain.value,
            region=region.value if region else None,
            timestamp=datetime.utcnow(),
            spotIndexUsdPerScuH=round(spot_index, 4),
            ondemandIndexUsdPerScuH=round(ondemand_index, 4),
            providers=provider_breakdown,
            coeff_sha=coeff_sha,
            dataset_sha=dataset_sha,
            cache_ttl_seconds=900,  # 15 minutes
            data_freshness_minutes=data_freshness_minutes
        )
        
        # Cache the result
        await cache_service.set(
            key=cache_key,
            value=response.dict(),
            ttl_seconds=900  # 15 minutes TTL
        )
        
        # Log performance metrics
        response_time_ms = (datetime.utcnow() - start_time).total_seconds() * 1000
        logger.info(
            f"Price index served in {response_time_ms:.2f}ms for "
            f"domain={domain.value}, region={region}, providers={provider_list}"
        )
        
        return response
        
    except Exception as e:
        logger.error(f"Error getting price index: {str(e)}")
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve price index"
        )


@router.get("/quote-history", response_model=QuoteHistoryResponse)
async def get_quote_history(
    domain: Optional[DomainType] = Query(
        default=DomainType.GENERAL,
        description="Domain for SCU normalization"
    ),
    region: Optional[Region] = Query(
        default=None,
        description="Cloud region filter"
    ),
    provider: Optional[CloudProvider] = Query(
        default=None,
        description="Cloud provider filter"
    ),
    pricing_type: Optional[str] = Query(
        default=None,
        description="Pricing type filter (spot/ondemand)",
        pattern="^(spot|ondemand)$"
    ),
    hours_back: int = Query(
        default=24,
        ge=1,
        le=168,
        description="Number of hours of history to retrieve"
    ),
    granularity: str = Query(
        default="5min",
        description="Data granularity (5min/15min/1hour/1day)",
        pattern="^(5min|15min|1hour|1day)$"
    ),
    api_key: str = Depends(require_api_key),
    price_service: PriceService = Depends(get_price_service),
    cache_service: CacheService = Depends(get_cache_service)
) -> QuoteHistoryResponse:
    """
    Get historical price quotes for specified parameters
    
    Returns time-series pricing data with configurable granularity
    and filtering options for domain, region, and provider.
    """
    try:
        start_time = datetime.utcnow()
        
        # Generate cache key
        cache_key = (
            f"quote_history:{domain.value}:{region or 'global'}:"
            f"{provider or 'all'}:{pricing_type or 'all'}:"
            f"{hours_back}h:{granularity}"
        )
        
        # Try cache first
        cached_result = await cache_service.get(cache_key)
        if cached_result:
            logger.info(f"Cache hit for quote history: {cache_key}")
            return QuoteHistoryResponse.parse_obj(cached_result)
        
        logger.info(f"Cache miss for quote history: {cache_key}")
        
        # Calculate time range
        end_time = datetime.utcnow()
        start_time_query = end_time - timedelta(hours=hours_back)
        
        # Get historical data
        historical_data = await price_service.get_historical_pricing(
            domain=domain.value,
            region=region.value if region else None,
            provider=provider.value if provider else None,
            pricing_type=pricing_type,
            start_time=start_time_query,
            end_time=end_time,
            granularity=granularity
        )
        
        if not historical_data:
            # Return empty response if no data
            response = QuoteHistoryResponse(
                domain=domain.value,
                region=region.value if region else None,
                provider=provider.value if provider else None,
                pricing_type=pricing_type,
                granularity=granularity,
                data_points=[],
                total_points=0,
                query_timestamp=datetime.utcnow(),
                oldest_point=None,
                newest_point=None
            )
        else:
            # Convert historical data to response format
            data_points = []
            timestamps = []
            
            for data_point in historical_data:
                timestamps.append(data_point["timestamp"])
                data_points.append({
                    "timestamp": data_point["timestamp"],
                    "spotIndexUsdPerScuH": data_point["spot_index"],
                    "ondemandIndexUsdPerScuH": data_point["ondemand_index"],
                    "providers": data_point["providers"]
                })
            
            response = QuoteHistoryResponse(
                domain=domain.value,
                region=region.value if region else None,
                provider=provider.value if provider else None,
                pricing_type=pricing_type,
                granularity=granularity,
                data_points=data_points,
                total_points=len(data_points),
                query_timestamp=datetime.utcnow(),
                oldest_point=min(timestamps) if timestamps else None,
                newest_point=max(timestamps) if timestamps else None
            )
        
        # Cache the result (shorter TTL for historical data)
        await cache_service.set(
            key=cache_key,
            value=response.dict(),
            ttl_seconds=300  # 5 minutes TTL
        )
        
        # Log performance metrics
        response_time_ms = (datetime.utcnow() - start_time).total_seconds() * 1000
        logger.info(
            f"Quote history served in {response_time_ms:.2f}ms for "
            f"domain={domain.value}, {len(data_points)} points"
        )
        
        return response
        
    except Exception as e:
        logger.error(f"Error getting quote history: {str(e)}")
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve quote history"
        )


@router.get("/health", response_model=HealthCheckResponse)
async def health_check(
    cache_service: CacheService = Depends(get_cache_service),
    price_service: PriceService = Depends(get_price_service),
    provider_service: ProviderService = Depends(get_provider_service)
) -> HealthCheckResponse:
    """
    Health check endpoint for monitoring service status
    
    Returns status of the service and all dependent components.
    """
    try:
        services_status = {}
        
        # Check Redis cache
        try:
            await cache_service.ping()
            services_status["redis"] = "healthy"
        except Exception as e:
            logger.warning(f"Redis health check failed: {e}")
            services_status["redis"] = "unhealthy"
        
        # Check database connection
        try:
            await price_service.check_database()
            services_status["database"] = "healthy"
        except Exception as e:
            logger.warning(f"Database health check failed: {e}")
            services_status["database"] = "unhealthy"
        
        # Check provider services
        try:
            await provider_service.check_providers()
            services_status["providers"] = "healthy"
        except Exception as e:
            logger.warning(f"Provider health check failed: {e}")
            services_status["providers"] = "degraded"
        
        # Determine overall status
        overall_status = "healthy"
        if any(status in ["unhealthy", "degraded"] for status in services_status.values()):
            overall_status = "degraded"
        if services_status.get("redis") == "unhealthy" or services_status.get("database") == "unhealthy":
            overall_status = "unhealthy"
        
        return HealthCheckResponse(
            status=overall_status,
            timestamp=datetime.utcnow(),
            version="1.0.0",
            services=services_status
        )
        
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return HealthCheckResponse(
            status="unhealthy",
            timestamp=datetime.utcnow(),
            version="1.0.0",
            services={"error": str(e)}
        )


@router.get("/metrics", response_model=MetricsResponse)
async def get_metrics(
    api_key: str = Depends(require_api_key),
    price_service: PriceService = Depends(get_price_service),
    cache_service: CacheService = Depends(get_cache_service)
) -> MetricsResponse:
    """
    Get service performance metrics
    
    Returns detailed metrics for monitoring and alerting.
    """
    try:
        # Get metrics from services
        api_metrics = await price_service.get_api_metrics()
        cache_metrics = await cache_service.get_metrics()
        
        return MetricsResponse(
            api_requests_total=api_metrics.get("total_requests", 0),
            api_requests_per_second=api_metrics.get("requests_per_second", 0.0),
            cache_hit_rate=cache_metrics.get("hit_rate", 0.0),
            avg_response_time_ms=api_metrics.get("avg_response_time_ms", 0.0),
            p95_response_time_ms=api_metrics.get("p95_response_time_ms", 0.0),
            provider_update_lag_minutes=api_metrics.get("provider_lag", {}),
            active_connections=api_metrics.get("active_connections", 0),
            redis_memory_usage_mb=cache_metrics.get("memory_usage_mb", 0.0)
        )
        
    except Exception as e:
        logger.error(f"Error getting metrics: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve metrics"
        )