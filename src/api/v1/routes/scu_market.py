"""
SCU Market API endpoints for real marketplace simulation and trading
"""

import logging
import uuid
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request, Body
from pydantic import BaseModel, Field, validator

from ...services.market_simulation_engine import (
    MarketSimulationEngine, MarketOrder, OrderType, Region, 
    MarketEventType, FuturesContract
)
from ...services.cache_service import CacheService
from ...middleware.api_key_middleware import require_api_key

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/scu-market", tags=["scu-market"])

# Global market engine instance
market_engine: Optional[MarketSimulationEngine] = None


# Pydantic models for API requests/responses
class OrderRequest(BaseModel):
    order_type: str = Field(..., regex="^(buy|sell)$", description="Order type: buy or sell")
    scu_quantity: float = Field(..., gt=0, description="Quantity of SCU to trade")
    price_per_scu_hour: float = Field(..., gt=0, description="Price per SCU-hour in USD")
    region: str = Field(..., description="Target region for order")
    domain: str = Field(..., description="Workload domain")
    expires_in_minutes: Optional[int] = Field(default=None, gt=0, le=1440, description="Order expiry in minutes")
    
    @validator('region')
    def validate_region(cls, v):
        valid_regions = [r.value for r in Region]
        if v not in valid_regions:
            raise ValueError(f"Region must be one of: {valid_regions}")
        return v
    
    @validator('domain')
    def validate_domain(cls, v):
        valid_domains = ["general", "ml-training", "hpc", "web-service"]
        if v not in valid_domains:
            raise ValueError(f"Domain must be one of: {valid_domains}")
        return v


class MarketEventRequest(BaseModel):
    event_type: str = Field(..., description="Type of market event")
    region: str = Field(..., description="Affected region")
    domain: str = Field(default="all", description="Affected domain")
    impact_factor: float = Field(..., gt=0.1, lt=3.0, description="Price impact multiplier")
    duration_minutes: int = Field(..., gt=1, le=1440, description="Event duration in minutes")
    description: str = Field(..., max_length=200, description="Event description")


class FuturesOrderRequest(BaseModel):
    contract_id: str = Field(..., description="Futures contract ID")
    order_type: str = Field(..., regex="^(buy|sell)$", description="Order type")
    contracts_quantity: int = Field(..., gt=0, description="Number of contracts")
    price_per_contract: float = Field(..., gt=0, description="Price per contract")


async def get_market_engine(request: Request) -> MarketSimulationEngine:
    """Get or initialize the market simulation engine"""
    global market_engine
    
    if market_engine is None:
        market_engine = MarketSimulationEngine()
        await market_engine.start_simulation()
        logger.info("Market simulation engine initialized and started")
    
    return market_engine


@router.get("/prices/current")
async def get_current_market_prices(
    region: Optional[str] = Query(default=None, description="Filter by region"),
    domain: Optional[str] = Query(default=None, description="Filter by domain"),
    api_key: str = Depends(require_api_key),
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """
    Get current SCU market prices with supply/demand dynamics.
    
    Returns real-time pricing based on actual marketplace simulation including:
    - Spot and on-demand SCU pricing
    - Supply/demand balance
    - Market utilization rates
    - Price volatility metrics
    """
    try:
        region_enum = Region(region) if region else None
        prices = await engine.get_current_market_prices(region=region_enum, domain=domain)
        
        return {
            "status": "success",
            "data": prices,
            "metadata": {
                "market_status": "active",
                "data_freshness_seconds": 0,  # Real-time data
                "pricing_model": "supply_demand_simulation"
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting current market prices: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve current prices: {str(e)}"
        )


@router.get("/orderbook/{region}/{domain}")
async def get_order_book(
    region: str,
    domain: str,
    depth: int = Query(default=20, ge=1, le=100, description="Order book depth"),
    api_key: str = Depends(require_api_key),
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """
    Get order book for specific region and domain.
    
    Returns current bids and asks with market depth information.
    """
    try:
        region_enum = Region(region)
        order_book = await engine.get_order_book(region_enum, domain)
        
        return {
            "status": "success",
            "data": order_book,
            "metadata": {
                "depth_requested": depth,
                "timestamp": datetime.utcnow().isoformat()
            }
        }
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid region or domain: {str(e)}"
        )
    except Exception as e:
        logger.error(f"Error getting order book: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve order book: {str(e)}"
        )


@router.post("/orders/place")
async def place_market_order(
    order_request: OrderRequest,
    user_id: str = Query(..., description="User identifier"),
    api_key: str = Depends(require_api_key),
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """
    Place a buy or sell order for SCU capacity.
    
    Creates a new order in the marketplace order book and attempts immediate matching.
    """
    try:
        # Create market order
        order_id = f"order_{uuid.uuid4().hex[:12]}"
        
        expires_at = None
        if order_request.expires_in_minutes:
            expires_at = datetime.utcnow() + timedelta(minutes=order_request.expires_in_minutes)
        
        market_order = MarketOrder(
            order_id=order_id,
            user_id=user_id,
            order_type=OrderType(order_request.order_type),
            scu_quantity=order_request.scu_quantity,
            price_per_scu_hour=order_request.price_per_scu_hour,
            region=Region(order_request.region),
            domain=order_request.domain,
            created_at=datetime.utcnow(),
            expires_at=expires_at
        )
        
        result = await engine.place_order(market_order)
        
        return {
            "status": "success",
            "data": result,
            "order_details": {
                "order_id": order_id,
                "user_id": user_id,
                "order_type": order_request.order_type,
                "scu_quantity": order_request.scu_quantity,
                "price_per_scu_hour": order_request.price_per_scu_hour,
                "region": order_request.region,
                "domain": order_request.domain,
                "expires_at": expires_at.isoformat() if expires_at else None
            }
        }
        
    except Exception as e:
        logger.error(f"Error placing market order: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to place order: {str(e)}"
        )


@router.get("/futures/contracts")
async def get_futures_contracts(
    region: Optional[str] = Query(default=None, description="Filter by region"),
    domain: Optional[str] = Query(default=None, description="Filter by domain"),
    active_only: bool = Query(default=True, description="Show only active contracts"),
    api_key: str = Depends(require_api_key),
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """
    Get available SCU futures contracts.
    
    Returns futures contracts for forward capacity booking with pricing and volume data.
    """
    try:
        region_enum = Region(region) if region else None
        contracts = await engine.get_futures_contracts(region=region_enum)
        
        # Filter by domain if specified
        if domain:
            filtered_contracts = {
                k: v for k, v in contracts["contracts"].items()
                if v["domain"] == domain
            }
            contracts["contracts"] = filtered_contracts
            contracts["total_contracts"] = len(filtered_contracts)
        
        # Filter expired contracts if active_only
        if active_only:
            now = datetime.utcnow()
            active_contracts = {
                k: v for k, v in contracts["contracts"].items()
                if v["days_to_expiry"] > 0
            }
            contracts["contracts"] = active_contracts
            contracts["total_contracts"] = len(active_contracts)
        
        return {
            "status": "success",
            "data": contracts,
            "metadata": {
                "filter_region": region,
                "filter_domain": domain,
                "active_only": active_only,
                "timestamp": datetime.utcnow().isoformat()
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting futures contracts: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve futures contracts: {str(e)}"
        )


@router.post("/futures/orders/place")
async def place_futures_order(
    futures_order: FuturesOrderRequest,
    user_id: str = Query(..., description="User identifier"),
    api_key: str = Depends(require_api_key),
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """
    Place a futures order for forward capacity booking.
    
    Creates an order for futures contracts allowing users to lock in future SCU pricing.
    """
    try:
        # Get contract details
        contracts = await engine.get_futures_contracts()
        contract = contracts["contracts"].get(futures_order.contract_id)
        
        if not contract:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Futures contract not found: {futures_order.contract_id}"
            )
        
        order_id = f"futures_order_{uuid.uuid4().hex[:12]}"
        
        # For demo, we'll just record the futures order
        # In production, this would integrate with the futures order book
        futures_order_record = {
            "order_id": order_id,
            "user_id": user_id,
            "contract_id": futures_order.contract_id,
            "contract_symbol": contract["symbol"],
            "order_type": futures_order.order_type,
            "contracts_quantity": futures_order.contracts_quantity,
            "total_scu": futures_order.contracts_quantity * contract["contract_size_scu"],
            "price_per_contract": futures_order.price_per_contract,
            "total_value": futures_order.contracts_quantity * futures_order.price_per_contract,
            "created_at": datetime.utcnow().isoformat(),
            "status": "placed"
        }
        
        logger.info(f"Futures order placed: {order_id} for {futures_order.contracts_quantity} contracts of {futures_order.contract_id}")
        
        return {
            "status": "success",
            "data": {
                "message": f"Futures order placed for {futures_order.contracts_quantity} contracts",
                "order_details": futures_order_record
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error placing futures order: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to place futures order: {str(e)}"
        )


@router.get("/events/active")
async def get_active_market_events(
    region: Optional[str] = Query(default=None, description="Filter by region"),
    api_key: str = Depends(require_api_key),
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """
    Get currently active market events affecting SCU pricing.
    
    Returns events like demand spikes, capacity shortages, provider outages that impact pricing.
    """
    try:
        events = await engine.get_market_events(active_only=True)
        
        # Filter by region if specified
        if region:
            filtered_events = [
                event for event in events["events"]
                if event["region"] == region or event["region"] == "all"
            ]
            events["events"] = filtered_events
            events["total_events"] = len(filtered_events)
        
        return {
            "status": "success",
            "data": events,
            "metadata": {
                "filter_region": region,
                "timestamp": datetime.utcnow().isoformat()
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting market events: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve market events: {str(e)}"
        )


@router.post("/events/trigger")
async def trigger_market_event(
    event_request: MarketEventRequest,
    api_key: str = Depends(require_api_key),
    admin_key: str = Query(..., description="Admin API key for event triggering"),
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """
    Manually trigger a market event (admin only).
    
    Allows administrators to simulate market conditions for testing or demonstration.
    """
    # Simple admin key check (in production, use proper admin authentication)
    if admin_key != "admin_demo_key_2024":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid admin key"
        )
    
    try:
        from ...services.market_simulation_engine import MarketEvent
        
        event_id = f"manual_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
        
        market_event = MarketEvent(
            event_id=event_id,
            event_type=MarketEventType(event_request.event_type),
            region=Region(event_request.region),
            domain=event_request.domain,
            impact_factor=event_request.impact_factor,
            duration_minutes=event_request.duration_minutes,
            start_time=datetime.utcnow(),
            end_time=datetime.utcnow() + timedelta(minutes=event_request.duration_minutes),
            description=event_request.description,
            active=True
        )
        
        engine.active_events.append(market_event)
        
        logger.info(f"Market event manually triggered: {event_request.description}")
        
        return {
            "status": "success",
            "data": {
                "event_id": event_id,
                "message": f"Market event triggered: {event_request.description}",
                "impact_factor": event_request.impact_factor,
                "duration_minutes": event_request.duration_minutes,
                "affected_region": event_request.region,
                "affected_domain": event_request.domain
            }
        }
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid event parameters: {str(e)}"
        )
    except Exception as e:
        logger.error(f"Error triggering market event: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to trigger market event: {str(e)}"
        )


@router.get("/analytics/{region}/{domain}")
async def get_market_analytics(
    region: str,
    domain: str,
    hours: int = Query(default=24, ge=1, le=168, description="Analysis timeframe in hours"),
    api_key: str = Depends(require_api_key),
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """
    Get market analytics for specific region and domain.
    
    Returns price trends, volume analysis, volatility metrics, and market health indicators.
    """
    try:
        region_enum = Region(region)
        analytics = await engine.get_market_analytics(region_enum, domain, hours)
        
        # Add arbitrage opportunities (price differences across regions)
        arbitrage_opportunities = await _calculate_arbitrage_opportunities(engine, domain)
        
        # Add market efficiency metrics
        efficiency_metrics = await _calculate_efficiency_metrics(engine, region_enum, domain)
        
        return {
            "status": "success",
            "data": {
                **analytics,
                "arbitrage_opportunities": arbitrage_opportunities,
                "efficiency_metrics": efficiency_metrics
            },
            "metadata": {
                "analysis_timeframe_hours": hours,
                "timestamp": datetime.utcnow().isoformat()
            }
        }
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid region or domain: {str(e)}"
        )
    except Exception as e:
        logger.error(f"Error getting market analytics: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve market analytics: {str(e)}"
        )


@router.get("/trading/opportunities")
async def get_trading_opportunities(
    domain: Optional[str] = Query(default=None, description="Filter by domain"),
    min_spread_pct: float = Query(default=2.0, ge=0.1, le=20.0, description="Minimum spread percentage"),
    api_key: str = Depends(require_api_key),
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """
    Get current trading opportunities including arbitrage and market inefficiencies.
    
    Returns opportunities for profit based on price spreads and market conditions.
    """
    try:
        opportunities = []
        
        # Get current prices for all regions/domains
        current_prices = await engine.get_current_market_prices()
        
        domains_to_check = [domain] if domain else ["general", "ml-training", "hpc", "web-service"]
        
        for check_domain in domains_to_check:
            domain_prices = {
                region_key: data for region_key, data in current_prices["prices"].items()
                if data["domain"] == check_domain
            }
            
            # Find arbitrage opportunities (price differences across regions)
            regions = list(domain_prices.keys())
            for i, region1 in enumerate(regions):
                for region2 in regions[i+1:]:
                    price1 = domain_prices[region1]["spot_price_per_scu_hour"]
                    price2 = domain_prices[region2]["spot_price_per_scu_hour"]
                    
                    spread_pct = abs(price1 - price2) / min(price1, price2) * 100
                    
                    if spread_pct >= min_spread_pct:
                        opportunities.append({
                            "opportunity_type": "regional_arbitrage",
                            "domain": check_domain,
                            "buy_region": region2 if price2 < price1 else region1,
                            "sell_region": region1 if price2 < price1 else region2,
                            "buy_price": min(price1, price2),
                            "sell_price": max(price1, price2),
                            "spread_pct": round(spread_pct, 2),
                            "potential_profit_per_scu": round(abs(price1 - price2), 4),
                            "confidence": "high" if spread_pct > 5.0 else "medium"
                        })
        
        # Sort by potential profit
        opportunities.sort(key=lambda x: x["potential_profit_per_scu"], reverse=True)
        
        return {
            "status": "success",
            "data": {
                "opportunities": opportunities[:20],  # Top 20 opportunities
                "total_opportunities": len(opportunities),
                "market_timestamp": datetime.utcnow().isoformat()
            },
            "metadata": {
                "min_spread_filter_pct": min_spread_pct,
                "domain_filter": domain,
                "analysis_type": "arbitrage_and_inefficiencies"
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting trading opportunities: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve trading opportunities: {str(e)}"
        )


@router.get("/health")
async def scu_market_health(
    engine: MarketSimulationEngine = Depends(get_market_engine)
):
    """Health check for SCU market simulation"""
    try:
        current_prices = await engine.get_current_market_prices()
        active_events = await engine.get_market_events(active_only=True)
        
        return {
            "status": "healthy",
            "service": "scu-market-simulation",
            "version": "1.0.0",
            "market_status": {
                "simulation_running": engine._running,
                "price_regions": len([r for r in current_prices["prices"] if current_prices["prices"][r]]),
                "active_events": active_events["total_events"],
                "total_futures_contracts": len(engine.futures_contracts),
                "last_update": datetime.utcnow().isoformat()
            },
            "features": {
                "real_time_pricing": True,
                "order_book": True,
                "futures_trading": True,
                "market_events": True,
                "arbitrage_detection": True,
                "supply_demand_simulation": True
            }
        }
        
    except Exception as e:
        logger.error(f"Market health check failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Market health check failed"
        )


# Helper functions

async def _calculate_arbitrage_opportunities(engine: MarketSimulationEngine, domain: str) -> List[Dict[str, Any]]:
    """Calculate arbitrage opportunities across regions"""
    opportunities = []
    
    try:
        prices = await engine.get_current_market_prices(domain=domain)
        domain_prices = {k: v for k, v in prices["prices"].items() if v["domain"] == domain}
        
        regions = list(domain_prices.keys())
        for i, region1 in enumerate(regions):
            for region2 in regions[i+1:]:
                price1 = domain_prices[region1]["spot_price_per_scu_hour"]
                price2 = domain_prices[region2]["spot_price_per_scu_hour"]
                
                spread_pct = abs(price1 - price2) / min(price1, price2) * 100
                
                if spread_pct > 1.0:  # More than 1% difference
                    opportunities.append({
                        "region_pair": f"{region1} <-> {region2}",
                        "price_spread_pct": round(spread_pct, 2),
                        "profit_potential": "high" if spread_pct > 5.0 else "medium"
                    })
    
    except Exception as e:
        logger.warning(f"Error calculating arbitrage opportunities: {e}")
    
    return opportunities


async def _calculate_efficiency_metrics(engine: MarketSimulationEngine, region: Region, domain: str) -> Dict[str, Any]:
    """Calculate market efficiency metrics"""
    try:
        # Get recent trading data
        analytics = await engine.get_market_analytics(region, domain, hours=1)
        
        return {
            "price_efficiency": "high",  # Would calculate based on bid-ask spreads
            "volume_stability": "stable",  # Would calculate based on volume variance
            "volatility_level": "normal",  # Based on price volatility
            "market_depth": "adequate"  # Based on order book depth
        }
        
    except Exception:
        return {
            "price_efficiency": "unknown",
            "volume_stability": "unknown", 
            "volatility_level": "unknown",
            "market_depth": "unknown"
        }