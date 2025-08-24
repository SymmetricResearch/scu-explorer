"""
SCU Trading Interface API

Comprehensive trading platform for SCU capacity with price locking, bidding,
portfolio management, and automated trading strategies.
"""

import logging
import uuid
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request, Body
from pydantic import BaseModel, Field, validator
from enum import Enum

from ...services.market_simulation_engine import MarketSimulationEngine, MarketOrder, OrderType, Region
from ...services.marketplace_price_service import MarketplacePriceService
from ...middleware.api_key_middleware import require_api_key

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/scu-trading", tags=["scu-trading"])


class TradeDirection(str, Enum):
    BUY = "buy"
    SELL = "sell"


class OrderTimeInForce(str, Enum):
    GTC = "gtc"  # Good Till Cancelled
    IOC = "ioc"  # Immediate Or Cancel
    FOK = "fok"  # Fill Or Kill
    DAY = "day"  # Day Order


class PositionType(str, Enum):
    LONG = "long"
    SHORT = "short"


class TradingStrategy(str, Enum):
    ARBITRAGE = "arbitrage"
    MOMENTUM = "momentum"
    MEAN_REVERSION = "mean_reversion"
    VOLATILITY = "volatility"
    FUTURES_SPREAD = "futures_spread"


# Pydantic Models
class TradeOrder(BaseModel):
    symbol: str = Field(..., description="Trading symbol (e.g., SCU_US_EAST_GENERAL)")
    direction: TradeDirection = Field(..., description="Trade direction")
    quantity: float = Field(..., gt=0, description="SCU quantity to trade")
    price: Optional[float] = Field(default=None, gt=0, description="Limit price (None for market order)")
    time_in_force: OrderTimeInForce = Field(default=OrderTimeInForce.GTC, description="Order time in force")
    expires_in_minutes: Optional[int] = Field(default=None, description="Order expiry in minutes")


class PositionRequest(BaseModel):
    symbol: str = Field(..., description="Trading symbol")
    position_type: PositionType = Field(..., description="Position type")
    quantity: float = Field(..., gt=0, description="Position size in SCU")
    entry_price: float = Field(..., gt=0, description="Entry price per SCU")
    stop_loss: Optional[float] = Field(default=None, description="Stop loss price")
    take_profit: Optional[float] = Field(default=None, description="Take profit price")


class AutoTradingStrategy(BaseModel):
    strategy_name: str = Field(..., description="Name for the strategy")
    strategy_type: TradingStrategy = Field(..., description="Strategy type")
    symbols: List[str] = Field(..., description="Symbols to trade")
    max_position_size: float = Field(..., gt=0, description="Maximum position size per symbol")
    risk_tolerance: float = Field(..., ge=0.01, le=0.5, description="Risk tolerance (1-50%)")
    enabled: bool = Field(default=True, description="Strategy enabled")
    parameters: Dict[str, Any] = Field(default={}, description="Strategy-specific parameters")


class PriceLockRequest(BaseModel):
    domain: str = Field(..., description="Workload domain")
    region: str = Field(..., description="Target region") 
    quantity: float = Field(..., gt=0, description="SCU quantity to lock")
    duration_hours: int = Field(..., ge=1, le=8760, description="Lock duration in hours")
    max_price: float = Field(..., gt=0, description="Maximum acceptable price per SCU-hour")


# Global services
marketplace_service: Optional[MarketplacePriceService] = None
user_portfolios: Dict[str, Dict[str, Any]] = {}  # In-memory user portfolios
active_strategies: Dict[str, Dict[str, Any]] = {}  # In-memory trading strategies
price_locks: Dict[str, Dict[str, Any]] = {}  # In-memory price locks


async def get_marketplace_service(request: Request) -> MarketplacePriceService:
    """Get marketplace service instance"""
    global marketplace_service
    
    if marketplace_service is None:
        cache_service = getattr(request.app.state, 'cache_service', None)
        provider_service = getattr(request.app.state, 'provider_service', None)
        normalization_service = getattr(request.app.state, 'normalization_service', None)
        
        marketplace_service = MarketplacePriceService(
            provider_service=provider_service,
            cache_service=cache_service,
            normalization_service=normalization_service
        )
        await marketplace_service.initialize()
    
    return marketplace_service


@router.post("/orders/place")
async def place_trading_order(
    order: TradeOrder,
    user_id: str = Query(..., description="User identifier"),
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """
    Place a trading order in the SCU marketplace.
    
    Supports market and limit orders with various time-in-force options.
    """
    try:
        # Parse symbol to extract region and domain
        symbol_parts = order.symbol.split("_")
        if len(symbol_parts) < 4 or symbol_parts[0] != "SCU":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid symbol format. Expected: SCU_REGION_DOMAIN"
            )
        
        region_str = "_".join(symbol_parts[1:3])  # e.g., "US_EAST"
        domain = symbol_parts[3].lower().replace("_", "-")  # e.g., "ml-training"
        
        # Map to market engine region
        region_mapping = {
            "US_EAST": Region.US_EAST,
            "US_WEST": Region.US_WEST,
            "EU_WEST": Region.EU_WEST,
            "AP_SOUTHEAST": Region.ASIA_PACIFIC
        }
        
        region_enum = region_mapping.get(region_str.upper())
        if not region_enum:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported region: {region_str}"
            )
        
        # Get current market price if no limit price specified
        if order.price is None:
            current_prices = await marketplace_service.market_engine.get_current_market_prices(
                region=region_enum, domain=domain
            )
            market_key = f"{region_enum.value}_{domain}"
            market_data = current_prices.get("prices", {}).get(market_key, {})
            
            if not market_data:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"No market data available for {order.symbol}"
                )
            
            # Use current spot price for market orders
            order.price = market_data["spot_price_per_scu_hour"]
        
        # Calculate expiry time
        expires_at = None
        if order.time_in_force == OrderTimeInForce.DAY:
            expires_at = datetime.utcnow().replace(hour=23, minute=59, second=59)
        elif order.expires_in_minutes:
            expires_at = datetime.utcnow() + timedelta(minutes=order.expires_in_minutes)
        
        # Create market order
        market_order = MarketOrder(
            order_id=f"trade_{uuid.uuid4().hex[:12]}",
            user_id=user_id,
            order_type=OrderType.BUY if order.direction == TradeDirection.BUY else OrderType.SELL,
            scu_quantity=order.quantity,
            price_per_scu_hour=order.price,
            region=region_enum,
            domain=domain,
            created_at=datetime.utcnow(),
            expires_at=expires_at
        )
        
        # Place order in market engine
        result = await marketplace_service.market_engine.place_order(market_order)
        
        # Update user portfolio
        await _update_user_portfolio(user_id, market_order, "order_placed")
        
        return {
            "status": "success",
            "data": {
                "order_id": market_order.order_id,
                "symbol": order.symbol,
                "direction": order.direction,
                "quantity": order.quantity,
                "price": order.price,
                "time_in_force": order.time_in_force,
                "expires_at": expires_at.isoformat() if expires_at else None,
                "estimated_cost": order.quantity * order.price,
                "market_result": result
            },
            "metadata": {
                "timestamp": datetime.utcnow().isoformat(),
                "region": region_enum.value,
                "domain": domain
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error placing trading order: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to place trading order: {str(e)}"
        )


@router.post("/positions/open")
async def open_position(
    position: PositionRequest,
    user_id: str = Query(..., description="User identifier"),
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """
    Open a new trading position with optional stop-loss and take-profit orders.
    """
    try:
        position_id = f"pos_{uuid.uuid4().hex[:10]}"
        
        # Parse symbol
        symbol_parts = position.symbol.split("_")
        if len(symbol_parts) < 4:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid symbol format"
            )
        
        # Create position record
        position_record = {
            "position_id": position_id,
            "user_id": user_id,
            "symbol": position.symbol,
            "position_type": position.position_type,
            "quantity": position.quantity,
            "entry_price": position.entry_price,
            "stop_loss": position.stop_loss,
            "take_profit": position.take_profit,
            "opened_at": datetime.utcnow(),
            "status": "open",
            "pnl": 0.0
        }
        
        # Add to user portfolio
        if user_id not in user_portfolios:
            user_portfolios[user_id] = {"positions": [], "orders": [], "balance": 10000.0}
        
        user_portfolios[user_id]["positions"].append(position_record)
        
        # Deduct margin/capital
        required_capital = position.quantity * position.entry_price * 0.1  # 10% margin
        user_portfolios[user_id]["balance"] -= required_capital
        
        return {
            "status": "success",
            "data": {
                "position_id": position_id,
                "position_details": position_record,
                "required_capital": required_capital,
                "remaining_balance": user_portfolios[user_id]["balance"]
            }
        }
        
    except Exception as e:
        logger.error(f"Error opening position: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to open position: {str(e)}"
        )


@router.post("/price-locks/create")
async def create_price_lock(
    price_lock: PriceLockRequest,
    user_id: str = Query(..., description="User identifier"),
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """
    Create a price lock for guaranteed SCU pricing over a specified duration.
    
    Price locks allow users to secure capacity at current market rates,
    protecting against future price increases.
    """
    try:
        # Get current market price
        pricing_data = await marketplace_service.get_current_pricing(price_lock.domain, price_lock.region)
        
        if not pricing_data:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Pricing data unavailable"
            )
        
        # Calculate average current spot price
        all_spot_prices = []
        for provider_instances in pricing_data.values():
            if provider_instances:
                all_spot_prices.extend([inst.get("spot_price", 0) for inst in provider_instances])
        
        current_price = sum(all_spot_prices) / len(all_spot_prices) if all_spot_prices else 0.01
        
        # Check if current price is within acceptable range
        if current_price > price_lock.max_price:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Current price ${current_price:.4f} exceeds maximum ${price_lock.max_price:.4f}"
            )
        
        # Calculate premium for price lock (5-15% depending on duration and volatility)
        base_premium = 0.05  # 5% base premium
        duration_factor = min(price_lock.duration_hours / 8760, 1.0)  # Up to 1 year
        volatility_premium = 0.10 * duration_factor  # Additional volatility premium
        
        total_premium = base_premium + volatility_premium
        locked_price = current_price * (1 + total_premium)
        
        # Create price lock
        lock_id = f"lock_{uuid.uuid4().hex[:10]}"
        expires_at = datetime.utcnow() + timedelta(hours=price_lock.duration_hours)
        
        price_lock_record = {
            "lock_id": lock_id,
            "user_id": user_id,
            "domain": price_lock.domain,
            "region": price_lock.region,
            "quantity": price_lock.quantity,
            "locked_price": round(locked_price, 4),
            "current_market_price": round(current_price, 4),
            "premium_paid": round(locked_price - current_price, 4),
            "premium_percentage": round(total_premium * 100, 2),
            "duration_hours": price_lock.duration_hours,
            "created_at": datetime.utcnow(),
            "expires_at": expires_at,
            "status": "active",
            "total_cost": round(price_lock.quantity * locked_price * price_lock.duration_hours, 2)
        }
        
        # Store price lock
        price_locks[lock_id] = price_lock_record
        
        # Update user portfolio
        if user_id not in user_portfolios:
            user_portfolios[user_id] = {"positions": [], "orders": [], "balance": 10000.0, "price_locks": []}
        
        if "price_locks" not in user_portfolios[user_id]:
            user_portfolios[user_id]["price_locks"] = []
        
        user_portfolios[user_id]["price_locks"].append(price_lock_record)
        
        return {
            "status": "success",
            "data": {
                "lock_id": lock_id,
                "price_lock_details": price_lock_record,
                "savings_analysis": {
                    "break_even_price": round(locked_price, 4),
                    "protected_against_increases": True,
                    "max_potential_savings": "unlimited",
                    "cost_vs_spot": f"+{round(total_premium * 100, 1)}%"
                }
            },
            "metadata": {
                "lock_type": "spot_price_protection",
                "risk_profile": "conservative",
                "recommendation": "Suitable for predictable workloads with cost sensitivity"
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating price lock: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create price lock: {str(e)}"
        )


@router.post("/strategies/create")
async def create_auto_trading_strategy(
    strategy: AutoTradingStrategy,
    user_id: str = Query(..., description="User identifier"),
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """
    Create an automated trading strategy for SCU capacity.
    
    Supports various strategies including arbitrage, momentum, mean reversion,
    volatility trading, and futures spread trading.
    """
    try:
        strategy_id = f"strat_{uuid.uuid4().hex[:10]}"
        
        # Validate strategy parameters
        await _validate_strategy_parameters(strategy)
        
        strategy_record = {
            "strategy_id": strategy_id,
            "user_id": user_id,
            "strategy_name": strategy.strategy_name,
            "strategy_type": strategy.strategy_type,
            "symbols": strategy.symbols,
            "max_position_size": strategy.max_position_size,
            "risk_tolerance": strategy.risk_tolerance,
            "enabled": strategy.enabled,
            "parameters": strategy.parameters,
            "created_at": datetime.utcnow(),
            "performance": {
                "total_trades": 0,
                "winning_trades": 0,
                "total_pnl": 0.0,
                "max_drawdown": 0.0,
                "sharpe_ratio": 0.0
            },
            "current_positions": [],
            "last_execution": None
        }
        
        # Store strategy
        active_strategies[strategy_id] = strategy_record
        
        # Add to user portfolio
        if user_id not in user_portfolios:
            user_portfolios[user_id] = {"positions": [], "orders": [], "balance": 10000.0}
        
        if "strategies" not in user_portfolios[user_id]:
            user_portfolios[user_id]["strategies"] = []
        
        user_portfolios[user_id]["strategies"].append(strategy_record)
        
        return {
            "status": "success",
            "data": {
                "strategy_id": strategy_id,
                "strategy_details": strategy_record,
                "deployment_status": "active" if strategy.enabled else "paused",
                "risk_assessment": await _assess_strategy_risk(strategy)
            },
            "metadata": {
                "strategy_category": strategy.strategy_type.value,
                "automation_level": "fully_automated",
                "monitoring_required": True
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating trading strategy: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create trading strategy: {str(e)}"
        )


@router.get("/portfolio/{user_id}")
async def get_user_portfolio(
    user_id: str,
    include_performance: bool = Query(default=True, description="Include performance metrics"),
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """
    Get comprehensive user portfolio including positions, orders, strategies, and performance.
    """
    try:
        portfolio = user_portfolios.get(user_id, {
            "positions": [],
            "orders": [],
            "balance": 10000.0,
            "price_locks": [],
            "strategies": []
        })
        
        # Update position PnL with current market prices
        if include_performance and portfolio["positions"]:
            await _update_position_pnl(portfolio["positions"], marketplace_service)
        
        # Calculate portfolio summary
        summary = await _calculate_portfolio_summary(portfolio, marketplace_service)
        
        return {
            "status": "success",
            "data": {
                "user_id": user_id,
                "portfolio": portfolio,
                "summary": summary,
                "performance": await _calculate_performance_metrics(portfolio) if include_performance else None
            },
            "metadata": {
                "last_updated": datetime.utcnow().isoformat(),
                "data_source": "real_time"
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting user portfolio: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve user portfolio: {str(e)}"
        )


@router.get("/market/opportunities")
async def get_current_trading_opportunities(
    strategy_types: Optional[str] = Query(
        default=None,
        description="Comma-separated list of strategy types to filter by"
    ),
    min_profit_threshold: float = Query(default=0.02, description="Minimum profit threshold (2%)"),
    max_risk_level: float = Query(default=0.1, description="Maximum risk level (10%)"),
    api_key: str = Depends(require_api_key),
    marketplace_service: MarketplacePriceService = Depends(get_marketplace_service)
):
    """
    Get current trading opportunities across all SCU markets.
    
    Identifies profitable trading opportunities based on market conditions,
    price spreads, volatility, and strategy-specific patterns.
    """
    try:
        opportunities = []
        
        # Get arbitrage opportunities
        arbitrage_opps = await marketplace_service.get_arbitrage_opportunities(
            min_spread_pct=min_profit_threshold * 100
        )
        
        for arb in arbitrage_opps:
            if arb["profit_per_scu"] / arb["buy_price"] >= min_profit_threshold:
                opportunities.append({
                    "opportunity_id": arb["opportunity_id"],
                    "type": "arbitrage",
                    "description": f"Regional arbitrage: Buy {arb['domain']} in {arb['buy_region']}, sell in {arb['sell_region']}",
                    "expected_profit_pct": arb["spread_pct"],
                    "profit_per_unit": arb["profit_per_scu"],
                    "risk_level": 0.02,  # Low risk for arbitrage
                    "time_horizon": "immediate",
                    "capital_required": arb["buy_price"] * 100,  # Example: 100 SCU
                    "confidence_score": arb["confidence_score"],
                    "details": arb
                })
        
        # Get volatility trading opportunities
        vol_opportunities = await _identify_volatility_opportunities(marketplace_service, min_profit_threshold)
        opportunities.extend(vol_opportunities)
        
        # Get futures spread opportunities  
        futures_opportunities = await _identify_futures_opportunities(marketplace_service, min_profit_threshold)
        opportunities.extend(futures_opportunities)
        
        # Filter by strategy types if specified
        if strategy_types:
            filter_types = [t.strip().lower() for t in strategy_types.split(",")]
            opportunities = [opp for opp in opportunities if opp["type"].lower() in filter_types]
        
        # Filter by risk level
        opportunities = [opp for opp in opportunities if opp["risk_level"] <= max_risk_level]
        
        # Sort by expected profit
        opportunities.sort(key=lambda x: x["expected_profit_pct"], reverse=True)
        
        return {
            "status": "success",
            "data": {
                "opportunities": opportunities[:20],  # Top 20
                "total_opportunities": len(opportunities),
                "market_conditions": await _assess_market_conditions(marketplace_service),
                "filters_applied": {
                    "min_profit_threshold": min_profit_threshold,
                    "max_risk_level": max_risk_level,
                    "strategy_types": strategy_types
                }
            },
            "metadata": {
                "scan_timestamp": datetime.utcnow().isoformat(),
                "update_frequency": "real_time",
                "risk_disclaimer": "Past performance does not guarantee future results"
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting trading opportunities: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve trading opportunities: {str(e)}"
        )


@router.get("/health")
async def trading_health_check():
    """Health check for SCU trading services"""
    try:
        return {
            "status": "healthy",
            "service": "scu-trading",
            "version": "1.0.0",
            "features": {
                "order_placement": True,
                "position_management": True,
                "price_locks": True,
                "automated_strategies": True,
                "portfolio_tracking": True,
                "opportunity_scanning": True
            },
            "statistics": {
                "active_users": len(user_portfolios),
                "active_strategies": len(active_strategies),
                "active_price_locks": len(price_locks),
                "total_positions": sum(len(p.get("positions", [])) for p in user_portfolios.values())
            },
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Trading health check failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Trading health check failed"
        )


# Helper functions

async def _update_user_portfolio(user_id: str, order: MarketOrder, action: str):
    """Update user portfolio with order information"""
    if user_id not in user_portfolios:
        user_portfolios[user_id] = {"positions": [], "orders": [], "balance": 10000.0}
    
    order_record = {
        "order_id": order.order_id,
        "action": action,
        "symbol": f"SCU_{order.region.value}_{order.domain}",
        "direction": order.order_type.value,
        "quantity": order.scu_quantity,
        "price": order.price_per_scu_hour,
        "timestamp": datetime.utcnow().isoformat(),
        "status": order.status.value
    }
    
    user_portfolios[user_id]["orders"].append(order_record)


async def _update_position_pnl(positions: List[Dict], marketplace_service: MarketplacePriceService):
    """Update position profit/loss with current market prices"""
    for position in positions:
        if position["status"] != "open":
            continue
        
        try:
            # Parse symbol to get domain
            symbol_parts = position["symbol"].split("_")
            domain = symbol_parts[-1].lower().replace("_", "-")
            
            # Get current price
            pricing_data = await marketplace_service.get_current_pricing(domain)
            
            current_price = 0.01  # Default
            for provider_instances in pricing_data.values():
                if provider_instances:
                    current_price = provider_instances[0].get("spot_price", 0.01)
                    break
            
            # Calculate PnL
            if position["position_type"] == "long":
                pnl = (current_price - position["entry_price"]) * position["quantity"]
            else:
                pnl = (position["entry_price"] - current_price) * position["quantity"]
            
            position["pnl"] = round(pnl, 2)
            position["current_price"] = round(current_price, 4)
            position["pnl_percentage"] = round((pnl / (position["entry_price"] * position["quantity"])) * 100, 2)
            
        except Exception as e:
            logger.warning(f"Error updating position PnL: {e}")
            position["pnl"] = 0.0
            position["pnl_percentage"] = 0.0


async def _calculate_portfolio_summary(portfolio: Dict, marketplace_service: MarketplacePriceService) -> Dict[str, Any]:
    """Calculate portfolio summary statistics"""
    total_value = portfolio["balance"]
    total_pnl = 0.0
    
    # Add position values
    for position in portfolio.get("positions", []):
        if position["status"] == "open":
            position_value = position["quantity"] * position["entry_price"]
            total_value += position_value
            total_pnl += position.get("pnl", 0.0)
    
    # Add price lock values
    for lock in portfolio.get("price_locks", []):
        if lock["status"] == "active":
            total_value += lock["total_cost"]
    
    return {
        "total_portfolio_value": round(total_value, 2),
        "cash_balance": portfolio["balance"],
        "total_unrealized_pnl": round(total_pnl, 2),
        "positions_count": len([p for p in portfolio.get("positions", []) if p["status"] == "open"]),
        "active_strategies": len(portfolio.get("strategies", [])),
        "active_price_locks": len([l for l in portfolio.get("price_locks", []) if l["status"] == "active"])
    }


async def _calculate_performance_metrics(portfolio: Dict) -> Dict[str, Any]:
    """Calculate portfolio performance metrics"""
    # Simplified performance calculation
    total_trades = len(portfolio.get("orders", []))
    winning_trades = len([o for o in portfolio.get("orders", []) if o.get("pnl", 0) > 0])
    
    return {
        "total_trades": total_trades,
        "win_rate": round((winning_trades / total_trades * 100) if total_trades > 0 else 0, 2),
        "average_trade_size": 100.0,  # Placeholder
        "risk_adjusted_return": 0.15,  # Placeholder
        "max_drawdown": 0.05,  # Placeholder
        "sharpe_ratio": 1.2  # Placeholder
    }


async def _validate_strategy_parameters(strategy: AutoTradingStrategy):
    """Validate trading strategy parameters"""
    if strategy.strategy_type == TradingStrategy.ARBITRAGE:
        required_params = ["min_spread_pct", "max_position_duration_hours"]
        for param in required_params:
            if param not in strategy.parameters:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Missing required parameter for arbitrage strategy: {param}"
                )


async def _assess_strategy_risk(strategy: AutoTradingStrategy) -> Dict[str, Any]:
    """Assess risk level of trading strategy"""
    risk_levels = {
        TradingStrategy.ARBITRAGE: "low",
        TradingStrategy.MOMENTUM: "medium", 
        TradingStrategy.MEAN_REVERSION: "medium",
        TradingStrategy.VOLATILITY: "high",
        TradingStrategy.FUTURES_SPREAD: "medium"
    }
    
    return {
        "risk_level": risk_levels.get(strategy.strategy_type, "medium"),
        "capital_at_risk_pct": min(strategy.risk_tolerance * 100, 50.0),
        "recommended_allocation": f"Max {min(strategy.risk_tolerance * 200, 25.0):.0f}% of portfolio"
    }


async def _identify_volatility_opportunities(marketplace_service, min_profit_threshold) -> List[Dict]:
    """Identify volatility trading opportunities"""
    opportunities = []
    
    try:
        # Get current market data for all domains
        domains = ["general", "ml-training", "hpc", "web-service"]
        
        for domain in domains:
            analytics = await marketplace_service.get_marketplace_analytics(domain, hours=6)
            volatility = analytics.get("price_analytics", {}).get("volatility", 0.1)
            
            if volatility > 0.15:  # High volatility threshold
                opportunities.append({
                    "opportunity_id": f"vol_{domain}_{datetime.utcnow().strftime('%H%M')}",
                    "type": "volatility",
                    "description": f"High volatility in {domain} domain - suitable for straddle strategy",
                    "expected_profit_pct": volatility * 100,
                    "profit_per_unit": volatility * 0.1,  # Estimated
                    "risk_level": 0.08,  # Medium-high risk
                    "time_horizon": "1-6 hours",
                    "capital_required": 500.0,
                    "confidence_score": 75,
                    "details": {
                        "domain": domain,
                        "volatility": volatility,
                        "strategy": "volatility_straddle"
                    }
                })
    
    except Exception as e:
        logger.warning(f"Error identifying volatility opportunities: {e}")
    
    return opportunities


async def _identify_futures_opportunities(marketplace_service, min_profit_threshold) -> List[Dict]:
    """Identify futures spread trading opportunities"""
    opportunities = []
    
    try:
        futures_data = await marketplace_service.get_futures_pricing()
        contracts = futures_data.get("contracts", {})
        
        # Look for calendar spreads (price differences between near and far contracts)
        by_domain = {}
        for contract_id, contract in contracts.items():
            domain = contract["domain"]
            if domain not in by_domain:
                by_domain[domain] = []
            by_domain[domain].append(contract)
        
        for domain, domain_contracts in by_domain.items():
            if len(domain_contracts) >= 2:
                # Sort by expiry
                sorted_contracts = sorted(domain_contracts, key=lambda x: x["days_to_expiry"])
                
                near_contract = sorted_contracts[0]
                far_contract = sorted_contracts[-1]
                
                spread = far_contract["current_price"] - near_contract["current_price"]
                spread_pct = abs(spread) / near_contract["current_price"]
                
                if spread_pct >= min_profit_threshold:
                    opportunities.append({
                        "opportunity_id": f"futures_spread_{domain}",
                        "type": "futures_spread",
                        "description": f"Calendar spread in {domain} futures",
                        "expected_profit_pct": spread_pct * 100,
                        "profit_per_unit": abs(spread),
                        "risk_level": 0.06,
                        "time_horizon": f"{far_contract['days_to_expiry']} days",
                        "capital_required": near_contract["current_price"] * 100,
                        "confidence_score": 80,
                        "details": {
                            "near_contract": near_contract["symbol"],
                            "far_contract": far_contract["symbol"],
                            "spread": spread,
                            "strategy": "calendar_spread"
                        }
                    })
    
    except Exception as e:
        logger.warning(f"Error identifying futures opportunities: {e}")
    
    return opportunities


async def _assess_market_conditions(marketplace_service) -> Dict[str, Any]:
    """Assess overall market conditions for trading"""
    try:
        # Get market data across domains
        market_data = await marketplace_service.market_engine.get_current_market_prices()
        
        # Calculate average volatility and utilization
        total_volatility = 0.0
        total_utilization = 0.0
        price_count = 0
        
        for price_data in market_data.get("prices", {}).values():
            total_volatility += price_data.get("price_volatility", 0.1)
            total_utilization += price_data.get("utilization_rate", 0.7)
            price_count += 1
        
        avg_volatility = total_volatility / price_count if price_count > 0 else 0.1
        avg_utilization = total_utilization / price_count if price_count > 0 else 0.7
        
        # Determine market regime
        if avg_volatility > 0.15:
            regime = "high_volatility"
            best_strategies = ["volatility", "arbitrage"]
        elif avg_utilization > 0.85:
            regime = "supply_constrained"
            best_strategies = ["momentum", "futures_spread"]
        elif avg_utilization < 0.55:
            regime = "oversupplied"
            best_strategies = ["mean_reversion", "arbitrage"]
        else:
            regime = "balanced"
            best_strategies = ["arbitrage", "momentum"]
        
        return {
            "market_regime": regime,
            "average_volatility": round(avg_volatility, 3),
            "average_utilization": round(avg_utilization, 3),
            "recommended_strategies": best_strategies,
            "market_sentiment": "neutral",  # Could be enhanced with more sophisticated analysis
            "liquidity_level": "adequate"  # Based on order book depth
        }
        
    except Exception as e:
        logger.warning(f"Error assessing market conditions: {e}")
        return {
            "market_regime": "unknown",
            "average_volatility": 0.1,
            "average_utilization": 0.7,
            "recommended_strategies": ["arbitrage"],
            "error": str(e)
        }