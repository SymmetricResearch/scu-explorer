"""
SCU Market Simulation Engine

Real-time marketplace simulation for SCU capacity trading with supply/demand dynamics,
order book management, and price discovery mechanism.
"""

import asyncio
import logging
import json
import random
import math
from typing import Dict, List, Optional, Any, Tuple
from datetime import datetime, timedelta
from dataclasses import dataclass, asdict
from enum import Enum
from collections import defaultdict, deque
import numpy as np

logger = logging.getLogger(__name__)


class OrderType(Enum):
    BUY = "buy"
    SELL = "sell"


class OrderStatus(Enum):
    OPEN = "open"
    FILLED = "filled"
    PARTIAL_FILL = "partial_fill"
    CANCELLED = "cancelled"


class MarketEventType(Enum):
    DEMAND_SPIKE = "demand_spike"
    CAPACITY_SHORTAGE = "capacity_shortage"
    PROVIDER_OUTAGE = "provider_outage"
    PEAK_HOURS = "peak_hours"
    MAINTENANCE_WINDOW = "maintenance_window"
    SPOT_PRICE_VOLATILITY = "spot_price_volatility"


class Region(Enum):
    US_EAST = "us-east-1"
    US_WEST = "us-west-2"
    EU_WEST = "eu-west-1"
    ASIA_PACIFIC = "ap-southeast-1"


@dataclass
class MarketOrder:
    order_id: str
    user_id: str
    order_type: OrderType
    scu_quantity: float
    price_per_scu_hour: float
    region: Region
    domain: str
    created_at: datetime
    expires_at: Optional[datetime] = None
    status: OrderStatus = OrderStatus.OPEN
    filled_quantity: float = 0.0
    average_fill_price: float = 0.0
    
    @property
    def remaining_quantity(self) -> float:
        return self.scu_quantity - self.filled_quantity


@dataclass
class MarketTrade:
    trade_id: str
    buy_order_id: str
    sell_order_id: str
    scu_quantity: float
    price_per_scu_hour: float
    region: Region
    domain: str
    timestamp: datetime


@dataclass
class MarketEvent:
    event_id: str
    event_type: MarketEventType
    region: Region
    domain: str
    impact_factor: float  # 0.8 = 20% decrease, 1.2 = 20% increase
    duration_minutes: int
    start_time: datetime
    end_time: datetime
    description: str
    active: bool = True


@dataclass
class SupplyDemandState:
    region: Region
    domain: str
    total_supply_scu: float
    available_supply_scu: float
    total_demand_scu: float
    active_demand_scu: float
    utilization_rate: float
    base_price_per_scu_hour: float
    current_price_per_scu_hour: float
    price_volatility: float
    last_updated: datetime


@dataclass
class FuturesContract:
    contract_id: str
    symbol: str  # e.g., SCU25H for March 2025
    expiration_date: datetime
    region: Region
    domain: str
    contract_size_scu: float
    strike_price: float
    current_price: float
    open_interest: int
    daily_volume: int
    created_at: datetime


class MarketSimulationEngine:
    """
    Real-time SCU marketplace simulation with supply/demand dynamics
    """
    
    def __init__(self):
        # Order book: {region: {domain: {"bids": [], "asks": []}}}
        self.order_book: Dict[Region, Dict[str, Dict[str, List[MarketOrder]]]] = defaultdict(
            lambda: defaultdict(lambda: {"bids": [], "asks": []})
        )
        
        # Trade history
        self.trade_history: deque = deque(maxlen=10000)
        self.recent_trades: Dict[Tuple[Region, str], List[MarketTrade]] = defaultdict(list)
        
        # Market events
        self.active_events: List[MarketEvent] = []
        self.event_history: deque = deque(maxlen=1000)
        
        # Supply/demand state for each region-domain combination
        self.supply_demand_states: Dict[Tuple[Region, str], SupplyDemandState] = {}
        
        # Futures contracts
        self.futures_contracts: Dict[str, FuturesContract] = {}
        
        # Market metrics
        self.price_history: Dict[Tuple[Region, str], deque] = defaultdict(lambda: deque(maxlen=1440))  # 24h of 1min data
        self.volume_history: Dict[Tuple[Region, str], deque] = defaultdict(lambda: deque(maxlen=1440))
        self.volatility_history: Dict[Tuple[Region, str], deque] = defaultdict(lambda: deque(maxlen=288))  # 24h of 5min data
        
        # Base prices from cloud providers (USD/SCU-hour)
        self.base_provider_prices = {
            Region.US_EAST: {"general": 0.0085, "ml-training": 0.0072, "hpc": 0.0065, "web-service": 0.0095},
            Region.US_WEST: {"general": 0.0090, "ml-training": 0.0075, "hpc": 0.0068, "web-service": 0.0098},
            Region.EU_WEST: {"general": 0.0092, "ml-training": 0.0078, "hpc": 0.0070, "web-service": 0.0102},
            Region.ASIA_PACIFIC: {"general": 0.0088, "ml-training": 0.0074, "hpc": 0.0067, "web-service": 0.0097}
        }
        
        # Initialize supply/demand states
        self._initialize_market_states()
        self._create_initial_futures_contracts()
        
        # Market simulation task
        self._simulation_task = None
        self._running = False
    
    async def start_simulation(self):
        """Start the market simulation background task"""
        if not self._running:
            self._running = True
            self._simulation_task = asyncio.create_task(self._simulation_loop())
            logger.info("Market simulation engine started")
    
    async def stop_simulation(self):
        """Stop the market simulation"""
        self._running = False
        if self._simulation_task:
            self._simulation_task.cancel()
            try:
                await self._simulation_task
            except asyncio.CancelledError:
                pass
            logger.info("Market simulation engine stopped")
    
    def _initialize_market_states(self):
        """Initialize supply/demand states for all region-domain combinations"""
        domains = ["general", "ml-training", "hpc", "web-service"]
        
        for region in Region:
            for domain in domains:
                base_price = self.base_provider_prices[region][domain]
                
                # Initialize with realistic supply/demand ratios
                total_supply = random.uniform(5000, 15000)  # SCU capacity
                total_demand = random.uniform(3000, 8000)   # SCU demand
                
                state = SupplyDemandState(
                    region=region,
                    domain=domain,
                    total_supply_scu=total_supply,
                    available_supply_scu=total_supply * random.uniform(0.7, 0.95),
                    total_demand_scu=total_demand,
                    active_demand_scu=total_demand * random.uniform(0.6, 0.9),
                    utilization_rate=0.0,  # Will be calculated
                    base_price_per_scu_hour=base_price,
                    current_price_per_scu_hour=base_price,
                    price_volatility=random.uniform(0.05, 0.15),
                    last_updated=datetime.utcnow()
                )
                
                # Calculate utilization
                state.utilization_rate = min(1.0, state.active_demand_scu / state.available_supply_scu)
                
                self.supply_demand_states[(region, domain)] = state
    
    def _create_initial_futures_contracts(self):
        """Create initial futures contracts for different expiration dates"""
        now = datetime.utcnow()
        
        # Create contracts for next 6 months
        for month_offset in range(1, 7):
            expiration = now + timedelta(days=30 * month_offset)
            month_code = chr(ord('A') + expiration.month - 1)  # A=Jan, B=Feb, etc.
            year_code = str(expiration.year)[-2:]
            
            for region in Region:
                for domain in ["general", "ml-training", "hpc", "web-service"]:
                    base_price = self.base_provider_prices[region][domain]
                    
                    contract = FuturesContract(
                        contract_id=f"scu_{region.value}_{domain}_{expiration.strftime('%Y%m')}",
                        symbol=f"SCU{year_code}{month_code}_{region.value.replace('-', '').upper()}_{domain.upper()}",
                        expiration_date=expiration,
                        region=region,
                        domain=domain,
                        contract_size_scu=100.0,  # Standard contract size
                        strike_price=base_price * random.uniform(1.05, 1.15),  # Slight premium
                        current_price=base_price * random.uniform(1.02, 1.12),
                        open_interest=random.randint(50, 500),
                        daily_volume=random.randint(10, 100),
                        created_at=now
                    )
                    
                    self.futures_contracts[contract.contract_id] = contract
    
    async def _simulation_loop(self):
        """Main simulation loop - runs every 30 seconds"""
        while self._running:
            try:
                await self._update_market_dynamics()
                await self._process_market_events()
                await self._generate_random_events()
                await self._update_futures_prices()
                await self._record_market_metrics()
                
                await asyncio.sleep(30)  # Update every 30 seconds
                
            except Exception as e:
                logger.error(f"Error in market simulation loop: {e}")
                await asyncio.sleep(5)
    
    async def _update_market_dynamics(self):
        """Update supply/demand dynamics and calculate new prices"""
        now = datetime.utcnow()
        
        for (region, domain), state in self.supply_demand_states.items():
            # Natural fluctuations
            supply_change = random.uniform(-0.02, 0.02)  # ±2% variation
            demand_change = random.uniform(-0.05, 0.05)  # ±5% variation
            
            # Time-of-day effects (peak hours 9-17 UTC)
            hour = now.hour
            if 9 <= hour <= 17:
                demand_multiplier = 1.2  # 20% higher demand during peak
            else:
                demand_multiplier = 0.9
            
            # Apply changes
            state.available_supply_scu = max(
                state.total_supply_scu * 0.5,
                state.available_supply_scu * (1 + supply_change)
            )
            
            state.active_demand_scu = max(
                0.0,
                state.total_demand_scu * demand_multiplier * (1 + demand_change)
            )
            
            # Update utilization rate
            state.utilization_rate = min(1.0, state.active_demand_scu / state.available_supply_scu)
            
            # Calculate new price based on supply/demand
            new_price = self._calculate_market_price(state)
            
            # Apply market events
            event_multiplier = self._get_event_price_multiplier(region, domain)
            new_price *= event_multiplier
            
            # Smooth price changes to prevent extreme volatility
            price_change_limit = 0.10  # Max 10% change per update
            max_price = state.current_price_per_scu_hour * (1 + price_change_limit)
            min_price = state.current_price_per_scu_hour * (1 - price_change_limit)
            
            state.current_price_per_scu_hour = max(min_price, min(max_price, new_price))
            state.last_updated = now
            
            # Update volatility
            if len(self.price_history[(region, domain)]) > 1:
                recent_prices = list(self.price_history[(region, domain)])[-20:]  # Last 20 data points
                if len(recent_prices) >= 2:
                    price_returns = [
                        (recent_prices[i] / recent_prices[i-1] - 1)
                        for i in range(1, len(recent_prices))
                    ]
                    state.price_volatility = np.std(price_returns) if price_returns else 0.05
    
    def _calculate_market_price(self, state: SupplyDemandState) -> float:
        """Calculate market price based on supply/demand dynamics"""
        base_price = state.base_price_per_scu_hour
        
        # Supply/demand pressure
        if state.utilization_rate > 0.9:
            # High utilization - price premium
            price_multiplier = 1.0 + (state.utilization_rate - 0.9) * 2.0  # Up to 20% premium
        elif state.utilization_rate < 0.5:
            # Low utilization - discount
            price_multiplier = 1.0 - (0.5 - state.utilization_rate) * 0.5  # Up to 25% discount
        else:
            # Normal range
            pressure = (state.utilization_rate - 0.5) / 0.4  # Normalize to [-1, 1]
            price_multiplier = 1.0 + pressure * 0.15  # ±15% variation
        
        # Apply random market noise
        noise_factor = random.uniform(0.98, 1.02)  # ±2% noise
        
        return base_price * price_multiplier * noise_factor
    
    def _get_event_price_multiplier(self, region: Region, domain: str) -> float:
        """Get price multiplier based on active market events"""
        multiplier = 1.0
        
        for event in self.active_events:
            if event.region == region and (event.domain == domain or event.domain == "all"):
                if event.active and datetime.utcnow() <= event.end_time:
                    multiplier *= event.impact_factor
        
        return multiplier
    
    async def _process_market_events(self):
        """Process active market events and remove expired ones"""
        now = datetime.utcnow()
        
        # Remove expired events
        expired_events = [event for event in self.active_events if now > event.end_time]
        for event in expired_events:
            event.active = False
            self.event_history.append(event)
            self.active_events.remove(event)
            logger.info(f"Market event expired: {event.description}")
    
    async def _generate_random_events(self):
        """Randomly generate market events"""
        now = datetime.utcnow()
        
        # Generate event with 2% probability per update cycle
        if random.random() < 0.02:
            event_type = random.choice(list(MarketEventType))
            region = random.choice(list(Region))
            domain = random.choice(["general", "ml-training", "hpc", "web-service", "all"])
            
            # Define event characteristics
            event_configs = {
                MarketEventType.DEMAND_SPIKE: {
                    "impact_factor": random.uniform(1.15, 1.35),
                    "duration_minutes": random.randint(30, 180),
                    "description": f"Sudden demand spike in {domain} workloads"
                },
                MarketEventType.CAPACITY_SHORTAGE: {
                    "impact_factor": random.uniform(1.20, 1.50),
                    "duration_minutes": random.randint(60, 300),
                    "description": f"Capacity shortage affecting {domain} in {region.value}"
                },
                MarketEventType.PROVIDER_OUTAGE: {
                    "impact_factor": random.uniform(1.25, 1.60),
                    "duration_minutes": random.randint(45, 240),
                    "description": f"Provider outage impacting {region.value} capacity"
                },
                MarketEventType.PEAK_HOURS: {
                    "impact_factor": random.uniform(1.10, 1.25),
                    "duration_minutes": random.randint(120, 480),
                    "description": "Peak usage hours driving increased demand"
                },
                MarketEventType.MAINTENANCE_WINDOW: {
                    "impact_factor": random.uniform(0.70, 0.85),
                    "duration_minutes": random.randint(90, 360),
                    "description": f"Scheduled maintenance reducing capacity in {region.value}"
                },
                MarketEventType.SPOT_PRICE_VOLATILITY: {
                    "impact_factor": random.uniform(0.85, 1.15),
                    "duration_minutes": random.randint(30, 120),
                    "description": f"Increased volatility in {domain} spot pricing"
                }
            }
            
            config = event_configs[event_type]
            duration = config["duration_minutes"]
            
            event = MarketEvent(
                event_id=f"event_{now.strftime('%Y%m%d_%H%M%S')}_{random.randint(1000, 9999)}",
                event_type=event_type,
                region=region,
                domain=domain,
                impact_factor=config["impact_factor"],
                duration_minutes=duration,
                start_time=now,
                end_time=now + timedelta(minutes=duration),
                description=config["description"],
                active=True
            )
            
            self.active_events.append(event)
            logger.info(f"New market event: {event.description} (impact: {event.impact_factor:.2f}x)")
    
    async def _update_futures_prices(self):
        """Update futures contract prices based on spot market trends"""
        for contract_id, contract in self.futures_contracts.items():
            # Get current spot price
            spot_state = self.supply_demand_states.get((contract.region, contract.domain))
            if not spot_state:
                continue
            
            spot_price = spot_state.current_price_per_scu_hour
            
            # Calculate time to expiration
            now = datetime.utcnow()
            days_to_expiry = (contract.expiration_date - now).days
            
            # Futures price calculation with contango/backwardation
            time_decay = max(0.01, days_to_expiry / 365)  # Avoid division by zero
            
            # Add volatility premium for longer dated contracts
            volatility_premium = spot_state.price_volatility * time_decay
            
            # Random walk for futures price
            price_change = random.uniform(-0.02, 0.02)  # ±2% change
            
            # Update futures price (converges to spot as expiry approaches)
            if days_to_expiry <= 7:
                # Converge to spot price
                contract.current_price = spot_price * (1 + random.uniform(-0.01, 0.01))
            else:
                # Normal futures pricing
                contract.current_price = max(
                    spot_price * 0.8,  # Floor at 80% of spot
                    min(
                        spot_price * 1.3,  # Ceiling at 130% of spot
                        contract.current_price * (1 + price_change) + volatility_premium
                    )
                )
            
            # Update daily volume and open interest with some randomness
            contract.daily_volume = max(0, int(contract.daily_volume * random.uniform(0.8, 1.2)))
            contract.open_interest = max(1, int(contract.open_interest * random.uniform(0.95, 1.05)))
    
    async def _record_market_metrics(self):
        """Record market metrics for analytics"""
        now = datetime.utcnow()
        
        for (region, domain), state in self.supply_demand_states.items():
            # Record price
            self.price_history[(region, domain)].append({
                "timestamp": now,
                "spot_price": state.current_price_per_scu_hour,
                "base_price": state.base_price_per_scu_hour,
                "utilization": state.utilization_rate
            })
            
            # Calculate and record volume (simulated based on utilization)
            volume = state.active_demand_scu * random.uniform(0.1, 0.3)  # 10-30% of demand as trading volume
            self.volume_history[(region, domain)].append({
                "timestamp": now,
                "volume_scu": volume,
                "trade_count": random.randint(5, 50)
            })
    
    # Public API methods
    
    async def get_current_market_prices(self, region: Optional[Region] = None, domain: Optional[str] = None) -> Dict[str, Any]:
        """Get current market prices with supply/demand information"""
        prices = {}
        
        for (r, d), state in self.supply_demand_states.items():
            if region and r != region:
                continue
            if domain and d != domain:
                continue
            
            key = f"{r.value}_{d}"
            prices[key] = {
                "region": r.value,
                "domain": d,
                "spot_price_per_scu_hour": round(state.current_price_per_scu_hour, 4),
                "base_price_per_scu_hour": round(state.base_price_per_scu_hour, 4),
                "ondemand_price_per_scu_hour": round(state.current_price_per_scu_hour * 2.3, 4),  # On-demand premium
                "utilization_rate": round(state.utilization_rate, 3),
                "available_supply_scu": round(state.available_supply_scu, 1),
                "active_demand_scu": round(state.active_demand_scu, 1),
                "price_volatility": round(state.price_volatility, 4),
                "last_updated": state.last_updated.isoformat()
            }
        
        return {
            "prices": prices,
            "active_events": len(self.active_events),
            "market_timestamp": datetime.utcnow().isoformat()
        }
    
    async def get_order_book(self, region: Region, domain: str) -> Dict[str, Any]:
        """Get order book for specific region/domain"""
        book = self.order_book[region][domain]
        
        # Sort bids (buy orders) by price descending, asks (sell orders) by price ascending
        sorted_bids = sorted(book["bids"], key=lambda x: x.price_per_scu_hour, reverse=True)
        sorted_asks = sorted(book["asks"], key=lambda x: x.price_per_scu_hour)
        
        return {
            "region": region.value,
            "domain": domain,
            "bids": [self._order_to_dict(order) for order in sorted_bids[:20]],  # Top 20
            "asks": [self._order_to_dict(order) for order in sorted_asks[:20]],  # Top 20
            "spread": {
                "best_bid": sorted_bids[0].price_per_scu_hour if sorted_bids else 0.0,
                "best_ask": sorted_asks[0].price_per_scu_hour if sorted_asks else 0.0,
                "spread_pct": 0.0  # Will calculate if both exist
            },
            "market_depth": {
                "total_bid_volume": sum(order.remaining_quantity for order in sorted_bids),
                "total_ask_volume": sum(order.remaining_quantity for order in sorted_asks),
                "bid_count": len(sorted_bids),
                "ask_count": len(sorted_asks)
            }
        }
    
    async def get_futures_contracts(self, region: Optional[Region] = None) -> Dict[str, Any]:
        """Get active futures contracts"""
        contracts = {}
        
        for contract_id, contract in self.futures_contracts.items():
            if region and contract.region != region:
                continue
                
            contracts[contract_id] = {
                "contract_id": contract.contract_id,
                "symbol": contract.symbol,
                "expiration_date": contract.expiration_date.isoformat(),
                "region": contract.region.value,
                "domain": contract.domain,
                "contract_size_scu": contract.contract_size_scu,
                "strike_price": round(contract.strike_price, 4),
                "current_price": round(contract.current_price, 4),
                "price_change": round(contract.current_price - contract.strike_price, 4),
                "price_change_pct": round((contract.current_price - contract.strike_price) / contract.strike_price * 100, 2),
                "open_interest": contract.open_interest,
                "daily_volume": contract.daily_volume,
                "days_to_expiry": (contract.expiration_date - datetime.utcnow()).days
            }
        
        return {
            "contracts": contracts,
            "total_contracts": len(contracts),
            "total_open_interest": sum(c.open_interest for c in self.futures_contracts.values()),
            "total_daily_volume": sum(c.daily_volume for c in self.futures_contracts.values())
        }
    
    async def get_market_events(self, active_only: bool = True) -> Dict[str, Any]:
        """Get market events"""
        events = self.active_events if active_only else list(self.event_history)
        
        return {
            "events": [
                {
                    "event_id": event.event_id,
                    "event_type": event.event_type.value,
                    "region": event.region.value,
                    "domain": event.domain,
                    "impact_factor": event.impact_factor,
                    "description": event.description,
                    "start_time": event.start_time.isoformat(),
                    "end_time": event.end_time.isoformat(),
                    "remaining_minutes": max(0, int((event.end_time - datetime.utcnow()).total_seconds() / 60)),
                    "active": event.active
                }
                for event in events
            ],
            "total_events": len(events)
        }
    
    async def get_market_analytics(self, region: Region, domain: str, hours: int = 24) -> Dict[str, Any]:
        """Get market analytics for specific region/domain"""
        key = (region, domain)
        
        # Get recent price history
        now = datetime.utcnow()
        cutoff_time = now - timedelta(hours=hours)
        
        recent_prices = [
            p for p in self.price_history[key] 
            if p["timestamp"] >= cutoff_time
        ]
        
        recent_volumes = [
            v for v in self.volume_history[key]
            if v["timestamp"] >= cutoff_time
        ]
        
        if not recent_prices:
            return {"error": "No recent price data available"}
        
        # Calculate analytics
        prices = [p["spot_price"] for p in recent_prices]
        volumes = [v["volume_scu"] for v in recent_volumes]
        
        price_change_pct = ((prices[-1] - prices[0]) / prices[0] * 100) if len(prices) > 1 else 0.0
        
        return {
            "region": region.value,
            "domain": domain,
            "timeframe_hours": hours,
            "price_analytics": {
                "current_price": round(prices[-1], 4),
                "price_change_24h": round(price_change_pct, 2),
                "high_24h": round(max(prices), 4),
                "low_24h": round(min(prices), 4),
                "average_price": round(sum(prices) / len(prices), 4),
                "volatility": round(np.std(prices), 4) if len(prices) > 1 else 0.0
            },
            "volume_analytics": {
                "total_volume_scu": round(sum(volumes), 1) if volumes else 0.0,
                "average_volume_scu": round(sum(volumes) / len(volumes), 1) if volumes else 0.0,
                "total_trades": sum(v.get("trade_count", 0) for v in recent_volumes)
            },
            "market_health": {
                "data_points": len(recent_prices),
                "last_update": recent_prices[-1]["timestamp"].isoformat(),
                "utilization_trend": "stable"  # Could calculate actual trend
            }
        }
    
    def _order_to_dict(self, order: MarketOrder) -> Dict[str, Any]:
        """Convert order to dictionary for API responses"""
        return {
            "order_id": order.order_id,
            "order_type": order.order_type.value,
            "scu_quantity": order.scu_quantity,
            "remaining_quantity": order.remaining_quantity,
            "price_per_scu_hour": order.price_per_scu_hour,
            "status": order.status.value,
            "created_at": order.created_at.isoformat(),
            "expires_at": order.expires_at.isoformat() if order.expires_at else None
        }
    
    async def place_order(self, order: MarketOrder) -> Dict[str, Any]:
        """Place a new order in the order book"""
        # Add to appropriate order book
        if order.order_type == OrderType.BUY:
            self.order_book[order.region][order.domain]["bids"].append(order)
        else:
            self.order_book[order.region][order.domain]["asks"].append(order)
        
        logger.info(f"Order placed: {order.order_id} - {order.order_type.value} {order.scu_quantity} SCU at ${order.price_per_scu_hour}")
        
        # Try to match order immediately
        await self._try_match_orders(order.region, order.domain)
        
        return {
            "order_id": order.order_id,
            "status": "placed",
            "message": f"{order.order_type.value.title()} order for {order.scu_quantity} SCU placed at ${order.price_per_scu_hour}/SCU-h"
        }
    
    async def _try_match_orders(self, region: Region, domain: str):
        """Try to match buy and sell orders"""
        book = self.order_book[region][domain]
        bids = sorted([o for o in book["bids"] if o.status == OrderStatus.OPEN], 
                     key=lambda x: x.price_per_scu_hour, reverse=True)
        asks = sorted([o for o in book["asks"] if o.status == OrderStatus.OPEN], 
                     key=lambda x: x.price_per_scu_hour)
        
        trades_made = []
        
        for bid in bids:
            for ask in asks:
                if bid.price_per_scu_hour >= ask.price_per_scu_hour and bid.remaining_quantity > 0 and ask.remaining_quantity > 0:
                    # Match found
                    trade_quantity = min(bid.remaining_quantity, ask.remaining_quantity)
                    trade_price = (bid.price_per_scu_hour + ask.price_per_scu_hour) / 2  # Mid-price
                    
                    # Create trade
                    trade = MarketTrade(
                        trade_id=f"trade_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_{random.randint(1000, 9999)}",
                        buy_order_id=bid.order_id,
                        sell_order_id=ask.order_id,
                        scu_quantity=trade_quantity,
                        price_per_scu_hour=trade_price,
                        region=region,
                        domain=domain,
                        timestamp=datetime.utcnow()
                    )
                    
                    # Update orders
                    bid.filled_quantity += trade_quantity
                    ask.filled_quantity += trade_quantity
                    
                    # Update order status
                    if bid.filled_quantity >= bid.scu_quantity:
                        bid.status = OrderStatus.FILLED
                    else:
                        bid.status = OrderStatus.PARTIAL_FILL
                    
                    if ask.filled_quantity >= ask.scu_quantity:
                        ask.status = OrderStatus.FILLED
                    else:
                        ask.status = OrderStatus.PARTIAL_FILL
                    
                    # Record trade
                    self.trade_history.append(trade)
                    self.recent_trades[(region, domain)].append(trade)
                    trades_made.append(trade)
                    
                    logger.info(f"Trade executed: {trade_quantity} SCU at ${trade_price:.4f} in {region.value}/{domain}")
        
        return trades_made