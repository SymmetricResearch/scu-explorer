"""
Enhanced Price Index API with Marketplace Integration

Replaces the original price_index.py with full marketplace simulation integration,
providing real-time supply/demand pricing, order book data, and trading opportunities.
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
from ...services.marketplace_price_service import MarketplacePriceService
from ...services.market_simulation_engine import MarketSimulationEngine, Region as MarketRegion
from ...services.cache_service import CacheService
from ...middleware.api_key_middleware import require_api_key

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/v1", tags=["enhanced-price-index"])

# Global services
marketplace_service: Optional[MarketplacePriceService] = None


async def get_marketplace_service(request: Request) -> MarketplacePriceService:
    """Get marketplace price service instance"""
    global marketplace_service
    
    if marketplace_service is None:
        # Initialize with existing services from app state
        cache_service = getattr(request.app.state, 'cache_service', None)
        provider_service = getattr(request.app.state, 'provider_service', None)
        normalization_service = getattr(request.app.state, 'normalization_service', None)
        
        marketplace_service = MarketplacePriceService(
            provider_service=provider_service,
            cache_service=cache_service,
            normalization_service=normalization_service
        )
        await marketplace_service.initialize()
        logger.info("Marketplace price service initialized")
    
    return marketplace_service


@router.get("/price-index", response_model=PriceIndexResponse)
async def get_enhanced_price_index(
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
    include_marketplace: Optional[bool] = Query(
        default=True,
        description="Include marketplace simulation data"
    ),
    include_arbitrage: Optional[bool] = Query(
        default=False,
        description="Include arbitrage opportunities"
    ),
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
) -> PriceIndexResponse:
    """
    Get enhanced price index with marketplace simulation integration.
    
    Returns real-time SCU pricing with:
    - Supply/demand based price discovery
    - Market utilization and volatility data
    - Order book depth information
    - Active market events impact
    - Optional arbitrage opportunities
    """
    try:
        start_time = datetime.utcnow()
        
        # Parse provider list
        provider_list = None
        if providers:
            provider_list = [p.strip().lower() for p in providers.split(",")]
            valid_providers = [p.value for p in CloudProvider]
            for provider in provider_list:
                if provider not in valid_providers:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Invalid provider: {provider}. Valid providers: {valid_providers}"
                    )
        
        # Generate cache key
        cache_key = (
            f"enhanced_price_index:{domain.value}:{region or 'global'}:"
            f"{','.join(provider_list or [])}:{include_marketplace}:{include_arbitrage}"
        )
        
        # Get marketplace pricing (includes real provider data blended with simulation)
        pricing_data = await marketplace_service.get_current_pricing(
            domain=domain.value,
            region=region.value if region else None,
            providers=provider_list
        )
        
        if not pricing_data:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="No pricing data available"
            )
        
        # Calculate enhanced price indices
        spot_prices = []
        ondemand_prices = []
        provider_breakdown = {}
        marketplace_metadata = {}
        
        for provider_name, instances in pricing_data.items():
            if not instances:
                continue
            
            # Calculate average prices for this provider
            provider_spot_prices = [inst.get("spot_price", 0.0) for inst in instances]
            provider_ondemand_prices = [inst.get("ondemand_price", 0.0) for inst in instances]
            
            avg_spot = sum(provider_spot_prices) / len(provider_spot_prices) if provider_spot_prices else 0.0
            avg_ondemand = sum(provider_ondemand_prices) / len(provider_ondemand_prices) if provider_ondemand_prices else 0.0
            
            spot_prices.append(avg_spot)
            ondemand_prices.append(avg_ondemand)
            
            # Extract marketplace metadata from first instance
            if instances and include_marketplace:
                first_instance = instances[0]
                marketplace_meta = first_instance.get("marketplace_metadata", {})
                if marketplace_meta and not marketplace_metadata:
                    marketplace_metadata = marketplace_meta
            
            provider_breakdown[provider_name] = {
                "spot": round(avg_spot, 4),
                "ondemand": round(avg_ondemand, 4),
                "instance_count": len(instances),
                "price_source": instances[0].get("price_source", "unknown") if instances else "unknown"
            }
        
        # Calculate overall indices
        spot_index = sum(spot_prices) / len(spot_prices) if spot_prices else 0.0
        ondemand_index = sum(ondemand_prices) / len(ondemand_prices) if ondemand_prices else 0.0
        
        # Get marketplace analytics if requested
        enhanced_data = {}
        if include_marketplace:
            try:
                analytics = await marketplace_service.get_marketplace_analytics(domain.value)
                enhanced_data["marketplace_analytics"] = {
                    "utilization_rate": analytics.get("price_analytics", {}).get("utilization_rate", 0.7),
                    "volatility": analytics.get("price_analytics", {}).get("volatility", 0.1),
                    "order_book_summary": analytics.get("order_book_summary", {}),
                    "active_events": analytics.get("market_events_summary", {}).get("active_events", 0),
                    "market_health": analytics.get("marketplace_health", {})
                }
            except Exception as e:
                logger.warning(f"Could not get marketplace analytics: {e}")
                enhanced_data["marketplace_analytics"] = {"error": "Analytics unavailable"}
        
        # Get arbitrage opportunities if requested
        if include_arbitrage:
            try:
                opportunities = await marketplace_service.get_arbitrage_opportunities(min_spread_pct=1.5)
                enhanced_data["arbitrage_opportunities"] = opportunities[:5]  # Top 5 opportunities
            except Exception as e:
                logger.warning(f"Could not get arbitrage opportunities: {e}")
                enhanced_data["arbitrage_opportunities"] = []
        
        # Build enhanced response
        response_dict = {
            "domain": domain.value,
            "region": region.value if region else None,
            "timestamp": datetime.utcnow(),
            "spotIndexUsdPerScuH": round(spot_index, 4),
            "ondemandIndexUsdPerScuH": round(ondemand_index, 4),
            "providers": provider_breakdown,
            "coeff_sha": "marketplace_simulation_v1",  # Placeholder
            "dataset_sha": "marketplace_realtime_v1",   # Placeholder
            "cache_ttl_seconds": 30,  # Shorter TTL for real-time data
            "data_freshness_minutes": 0  # Real-time data
        }
        
        # Add enhanced data to response
        if enhanced_data:
            response_dict["enhanced_data"] = enhanced_data
        
        if marketplace_metadata:
            response_dict["marketplace_metadata"] = marketplace_metadata
        
        response = PriceIndexResponse.parse_obj(response_dict)
        
        # Log performance
        response_time_ms = (datetime.utcnow() - start_time).total_seconds() * 1000
        logger.info(
            f"Enhanced price index served in {response_time_ms:.2f}ms for "
            f"domain={domain.value}, marketplace_enabled={include_marketplace}"
        )
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting enhanced price index: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve enhanced price index: {str(e)}"
        )


@router.get("/marketplace/analytics/{domain}")
async def get_detailed_marketplace_analytics(
    domain: DomainType,
    hours: int = Query(default=24, ge=1, le=168, description="Analysis timeframe in hours"),
    include_futures: bool = Query(default=True, description="Include futures contract data"),
    include_depth: bool = Query(default=True, description="Include market depth analysis"),
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """
    Get comprehensive marketplace analytics for specific domain.
    
    Returns detailed market analysis including:
    - Price trends and volatility analysis
    - Order book depth and liquidity metrics
    - Futures contract term structure
    - Market efficiency indicators
    - Trading opportunity analysis
    """
    try:
        analytics_data = {}
        
        # Get comprehensive marketplace analytics
        analytics = await marketplace_service.get_marketplace_analytics(domain.value, hours)
        analytics_data["core_analytics"] = analytics
        
        # Get market depth if requested
        if include_depth:
            depth_data = await marketplace_service.get_market_depth(domain.value)
            analytics_data["market_depth"] = depth_data
        
        # Get futures pricing if requested
        if include_futures:
            futures_data = await marketplace_service.get_futures_pricing(domain.value)
            analytics_data["futures_analysis"] = futures_data
        
        # Get arbitrage opportunities
        arbitrage_opportunities = await marketplace_service.get_arbitrage_opportunities(min_spread_pct=1.0)
        domain_arbitrage = [opp for opp in arbitrage_opportunities if opp["domain"] == domain.value]
        analytics_data["arbitrage_opportunities"] = domain_arbitrage
        
        return {
            "status": "success",
            "domain": domain.value,
            "analysis_timeframe_hours": hours,
            "data": analytics_data,
            "metadata": {
                "data_source": "marketplace_simulation",
                "real_time": True,
                "timestamp": datetime.utcnow().isoformat()
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting marketplace analytics: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve marketplace analytics: {str(e)}"
        )


@router.get("/marketplace/trading-dashboard")
async def get_trading_dashboard(
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """
    Get comprehensive trading dashboard with all market data.
    
    Returns a complete snapshot of the SCU marketplace including:
    - Current prices and spreads across all domains/regions
    - Top arbitrage opportunities
    - Market depth and liquidity analysis
    - Active futures contracts
    - Market events and their impact
    """
    try:
        dashboard_data = {}
        
        # Get current prices for all domains
        domains = ["general", "ml-training", "hpc", "web-service"]
        pricing_data = {}
        
        for domain in domains:
            try:
                domain_pricing = await marketplace_service.get_current_pricing(domain)
                
                # Aggregate domain pricing
                spot_prices = []
                ondemand_prices = []
                
                for provider_instances in domain_pricing.values():
                    if provider_instances:
                        spot_prices.extend([inst.get("spot_price", 0) for inst in provider_instances])
                        ondemand_prices.extend([inst.get("ondemand_price", 0) for inst in provider_instances])
                
                avg_spot = sum(spot_prices) / len(spot_prices) if spot_prices else 0.0
                avg_ondemand = sum(ondemand_prices) / len(ondemand_prices) if ondemand_prices else 0.0
                
                # Get utilization from first instance metadata
                utilization = 0.7  # Default
                volatility = 0.1   # Default
                
                for provider_instances in domain_pricing.values():
                    if provider_instances and provider_instances[0].get("market_utilization"):
                        utilization = provider_instances[0]["market_utilization"]
                        volatility = provider_instances[0].get("market_volatility", 0.1)
                        break
                
                pricing_data[domain] = {
                    "spot_price": round(avg_spot, 4),
                    "ondemand_price": round(avg_ondemand, 4),
                    "utilization_rate": round(utilization, 3),
                    "volatility": round(volatility, 3),
                    "spread_pct": round((avg_ondemand - avg_spot) / avg_spot * 100, 2) if avg_spot > 0 else 0.0
                }
                
            except Exception as e:
                logger.warning(f"Error getting pricing for {domain}: {e}")
                pricing_data[domain] = {
                    "spot_price": 0.01,
                    "ondemand_price": 0.025,
                    "utilization_rate": 0.7,
                    "volatility": 0.1,
                    "spread_pct": 150.0,
                    "error": str(e)
                }
        
        dashboard_data["current_pricing"] = pricing_data
        
        # Get top arbitrage opportunities across all domains
        all_opportunities = await marketplace_service.get_arbitrage_opportunities(min_spread_pct=0.5)
        dashboard_data["top_arbitrage_opportunities"] = all_opportunities[:10]
        
        # Get market health indicators
        try:
            # Check if market engine is running
            market_engine = marketplace_service.market_engine
            dashboard_data["market_health"] = {
                "simulation_active": market_engine._running if market_engine else False,
                "total_active_events": len(market_engine.active_events) if market_engine else 0,
                "total_futures_contracts": len(market_engine.futures_contracts) if market_engine else 0,
                "data_freshness": "real-time",
                "last_update": datetime.utcnow().isoformat()
            }
        except Exception as e:
            logger.warning(f"Error getting market health: {e}")
            dashboard_data["market_health"] = {
                "simulation_active": False,
                "error": str(e)
            }
        
        # Calculate market summary statistics
        all_spot_prices = [data["spot_price"] for data in pricing_data.values()]
        all_volatilities = [data["volatility"] for data in pricing_data.values()]
        all_utilizations = [data["utilization_rate"] for data in pricing_data.values()]
        
        dashboard_data["market_summary"] = {
            "average_spot_price": round(sum(all_spot_prices) / len(all_spot_prices), 4),
            "price_range": {
                "min": round(min(all_spot_prices), 4),
                "max": round(max(all_spot_prices), 4)
            },
            "average_volatility": round(sum(all_volatilities) / len(all_volatilities), 3),
            "average_utilization": round(sum(all_utilizations) / len(all_utilizations), 3),
            "market_conditions": "volatile" if sum(all_volatilities) / len(all_volatilities) > 0.15 else "stable",
            "total_arbitrage_opportunities": len(all_opportunities)
        }
        
        return {
            "status": "success",
            "data": dashboard_data,
            "metadata": {
                "dashboard_type": "scu_marketplace_trading",
                "data_source": "real_time_simulation",
                "timestamp": datetime.utcnow().isoformat(),
                "refresh_interval_seconds": 30
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting trading dashboard: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve trading dashboard: {str(e)}"
        )


@router.get("/marketplace/price-ticker")
async def get_marketplace_price_ticker(
    domains: Optional[str] = Query(
        default="general,ml-training,hpc,web-service",
        description="Comma-separated list of domains"
    ),
    include_trends: bool = Query(default=True, description="Include price trend indicators"),
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """
    Get price ticker data optimized for frontend price ticker component.
    
    This endpoint is specifically designed to replace the random price data
    with real marketplace simulation data for the SCUPriceTicker component.
    """
    try:
        domain_list = [d.strip() for d in domains.split(",")]
        ticker_data = []
        
        for domain in domain_list:
            try:
                # Get current pricing for domain
                pricing = await marketplace_service.get_current_pricing(domain)
                
                # Calculate averages
                all_spot_prices = []
                all_ondemand_prices = []
                utilization = 0.7
                volatility = 0.1
                
                for provider_instances in pricing.values():
                    if provider_instances:
                        all_spot_prices.extend([inst.get("spot_price", 0) for inst in provider_instances])
                        all_ondemand_prices.extend([inst.get("ondemand_price", 0) for inst in provider_instances])
                        
                        # Get market metadata from first instance
                        if provider_instances[0].get("market_utilization"):
                            utilization = provider_instances[0]["market_utilization"]
                            volatility = provider_instances[0].get("market_volatility", 0.1)
                
                spot_index = sum(all_spot_prices) / len(all_spot_prices) if all_spot_prices else 0.01
                ondemand_index = sum(all_ondemand_prices) / len(all_ondemand_prices) if all_ondemand_prices else 0.025
                
                # Calculate trend (simplified - could use historical data)
                # For now, base trend on utilization and volatility
                if utilization > 0.85:
                    trend = "up"
                    change_percent = min(volatility * 100 * 2, 15.0)  # Cap at 15%
                elif utilization < 0.55:
                    trend = "down" 
                    change_percent = -min(volatility * 100 * 2, 15.0)
                else:
                    trend = "stable"
                    change_percent = (utilization - 0.7) * volatility * 50  # Small changes
                
                ticker_data.append({
                    "domain": domain,
                    "spot_index": round(spot_index, 4),
                    "ondemand_index": round(ondemand_index, 4),
                    "last_updated": datetime.utcnow().isoformat(),
                    "trend": trend,
                    "change_percent": round(change_percent, 2),
                    "market_data": {
                        "utilization_rate": round(utilization, 3),
                        "volatility": round(volatility, 3),
                        "data_source": "marketplace_simulation"
                    } if include_trends else None
                })
                
            except Exception as e:
                logger.warning(f"Error getting ticker data for {domain}: {e}")
                # Provide fallback data
                ticker_data.append({
                    "domain": domain,
                    "spot_index": 0.01,
                    "ondemand_index": 0.025,
                    "last_updated": datetime.utcnow().isoformat(),
                    "trend": "stable",
                    "change_percent": 0.0,
                    "error": str(e)
                })
        
        return {
            "status": "success",
            "data": ticker_data,
            "metadata": {
                "data_source": "marketplace_simulation",
                "real_time": True,
                "domains_requested": len(domain_list),
                "timestamp": datetime.utcnow().isoformat(),
                "update_frequency_seconds": 30
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting marketplace price ticker: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve price ticker data: {str(e)}"
        )


@router.get("/health", response_model=HealthCheckResponse)
async def enhanced_health_check(
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """Enhanced health check including marketplace simulation status"""
    try:
        services_status = {}
        
        # Check marketplace service
        try:
            if marketplace_service._engine_initialized and marketplace_service.market_engine._running:
                services_status["marketplace_simulation"] = "healthy"
            else:
                services_status["marketplace_simulation"] = "degraded"
        except Exception as e:
            logger.warning(f"Marketplace health check failed: {e}")
            services_status["marketplace_simulation"] = "unhealthy"
        
        # Check cache service (if available)
        try:
            if marketplace_service.cache_service:
                await marketplace_service.cache_service.ping()
                services_status["redis"] = "healthy"
            else:
                services_status["redis"] = "not_configured"
        except Exception as e:
            logger.warning(f"Redis health check failed: {e}")
            services_status["redis"] = "unhealthy"
        
        # Determine overall status
        overall_status = "healthy"
        if services_status.get("marketplace_simulation") in ["unhealthy", "degraded"]:
            overall_status = "degraded"
        if services_status.get("redis") == "unhealthy":
            overall_status = "degraded"
        
        return HealthCheckResponse(
            status=overall_status,
            timestamp=datetime.utcnow(),
            version="2.0.0-marketplace",
            services=services_status
        )
        
    except Exception as e:
        logger.error(f"Enhanced health check failed: {str(e)}")
        return HealthCheckResponse(
            status="unhealthy",
            timestamp=datetime.utcnow(),
            version="2.0.0-marketplace",
            services={"error": str(e)}
        )