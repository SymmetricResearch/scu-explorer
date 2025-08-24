"""
Marketplace Price Service

Enhanced price service that integrates market simulation with real cloud provider pricing.
Replaces random walk pricing with supply/demand dynamics and real marketplace simulation.
"""

import asyncio
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
from collections import defaultdict

from .price_service import PriceService
from .market_simulation_engine import MarketSimulationEngine, Region
from .cache_service import CacheService
from .provider_service import ProviderService
from .normalization_service import NormalizationService

logger = logging.getLogger(__name__)


class MarketplacePriceService(PriceService):
    """
    Enhanced price service with market simulation integration
    
    Combines real cloud provider pricing data with marketplace simulation to provide:
    - Supply/demand based price discovery
    - Order book depth and spreads
    - Market events and volatility
    - Futures contract pricing
    - Arbitrage opportunities
    """
    
    def __init__(
        self,
        provider_service: Optional[ProviderService] = None,
        cache_service: Optional[CacheService] = None,
        normalization_service: Optional[NormalizationService] = None
    ):
        super().__init__(provider_service, cache_service, normalization_service)
        
        # Initialize market simulation engine
        self.market_engine = MarketSimulationEngine()
        self._engine_initialized = False
        
        # Domain to region mapping for market simulation
        self.domain_region_mapping = {
            "general": Region.US_EAST,
            "ml-training": Region.US_WEST, 
            "hpc": Region.US_EAST,
            "web-service": Region.US_EAST
        }
        
        # Price blending weights (market sim vs provider data)
        self.market_weight = 0.7  # 70% market simulation
        self.provider_weight = 0.3  # 30% real provider data
    
    async def initialize(self) -> None:
        """Initialize services including market simulation engine"""
        await super().initialize()
        
        if not self._engine_initialized:
            await self.market_engine.start_simulation()
            self._engine_initialized = True
            logger.info("Marketplace price service with market simulation initialized")
    
    async def shutdown(self) -> None:
        """Shutdown all services including market engine"""
        if self._engine_initialized:
            await self.market_engine.stop_simulation()
            self._engine_initialized = False
        
        await super().shutdown()
        logger.info("Marketplace price service shutdown completed")
    
    async def get_current_pricing(
        self,
        domain: str,
        region: Optional[str] = None,
        providers: Optional[List[str]] = None
    ) -> Dict[str, List[Any]]:
        """
        Get enhanced pricing data combining market simulation with real provider data
        """
        try:
            start_time = datetime.utcnow()
            
            # Ensure market engine is initialized
            if not self._engine_initialized:
                await self.initialize()
            
            # Get market simulation pricing
            market_prices = await self.market_engine.get_current_market_prices(
                region=self.domain_region_mapping.get(domain, Region.US_EAST),
                domain=domain
            )
            
            # Get real provider pricing for baseline
            provider_pricing = await super().get_current_pricing(domain, region, providers)
            
            # Blend market simulation with real pricing data
            blended_pricing = await self._blend_pricing_sources(
                market_prices, provider_pricing, domain, region
            )
            
            # Add marketplace-specific metadata
            await self._add_marketplace_metadata(blended_pricing, domain, region)
            
            response_time = (datetime.utcnow() - start_time).total_seconds() * 1000
            logger.info(
                f"Marketplace pricing retrieved in {response_time:.2f}ms for "
                f"domain={domain}, region={region}"
            )
            
            return blended_pricing
            
        except Exception as e:
            logger.error(f"Error getting marketplace pricing: {e}")
            # Fallback to standard pricing if market simulation fails
            return await super().get_current_pricing(domain, region, providers)
    
    async def _blend_pricing_sources(
        self,
        market_prices: Dict[str, Any],
        provider_pricing: Dict[str, List[Any]],
        domain: str,
        region: Optional[str]
    ) -> Dict[str, List[Any]]:
        """
        Blend market simulation pricing with real provider pricing
        """
        blended_pricing = {}
        
        try:
            # Extract market prices for the domain
            market_key = f"{self.domain_region_mapping.get(domain, Region.US_EAST).value}_{domain}"
            market_data = market_prices.get("prices", {}).get(market_key, {})
            
            if not market_data:
                logger.warning(f"No market data found for {domain}, using provider data only")
                return provider_pricing
            
            market_spot = market_data.get("spot_price_per_scu_hour", 0.01)
            market_ondemand = market_data.get("ondemand_price_per_scu_hour", 0.025)
            utilization = market_data.get("utilization_rate", 0.7)
            volatility = market_data.get("price_volatility", 0.1)
            
            # For each provider, create blended pricing
            providers_to_process = providers if provider_pricing else ["aws", "azure", "gcp"]
            
            for provider in providers_to_process:
                provider_data = provider_pricing.get(provider, [])
                
                # If we have real provider data, blend it; otherwise use market sim
                if provider_data and len(provider_data) > 0:
                    blended_instances = []
                    
                    for instance_data in provider_data:
                        # Get original price
                        original_spot = instance_data.get("spot_price", market_spot)
                        original_ondemand = instance_data.get("ondemand_price", market_ondemand)
                        
                        # Blend with market pricing
                        blended_spot = (
                            self.market_weight * market_spot + 
                            self.provider_weight * original_spot
                        )
                        blended_ondemand = (
                            self.market_weight * market_ondemand + 
                            self.provider_weight * original_ondemand
                        )
                        
                        # Apply market conditions
                        blended_spot *= (1 + (utilization - 0.7) * 0.3)  # Utilization adjustment
                        blended_ondemand *= (1 + volatility * 0.1)  # Volatility adjustment
                        
                        blended_instance = {
                            **instance_data,
                            "spot_price": round(blended_spot, 4),
                            "ondemand_price": round(blended_ondemand, 4),
                            "price_source": "marketplace_blend",
                            "market_utilization": round(utilization, 3),
                            "market_volatility": round(volatility, 3)
                        }
                        
                        blended_instances.append(blended_instance)
                    
                    blended_pricing[provider] = blended_instances
                
                else:
                    # No real provider data, use market simulation with synthetic instances
                    synthetic_instances = await self._generate_synthetic_instances(
                        provider, domain, market_spot, market_ondemand, utilization
                    )
                    blended_pricing[provider] = synthetic_instances
            
            return blended_pricing
            
        except Exception as e:
            logger.error(f"Error blending pricing sources: {e}")
            return provider_pricing  # Fallback to original provider pricing
    
    async def _generate_synthetic_instances(
        self,
        provider: str,
        domain: str,
        base_spot: float,
        base_ondemand: float,
        utilization: float
    ) -> List[Dict[str, Any]]:
        """
        Generate synthetic instance pricing when no real provider data is available
        """
        synthetic_instances = []
        
        # Define common instance configurations by provider
        instance_configs = {
            "aws": [
                {"type": "m5.large", "cpu": 2, "memory": 8, "multiplier": 0.8},
                {"type": "m5.xlarge", "cpu": 4, "memory": 16, "multiplier": 1.0},
                {"type": "m5.2xlarge", "cpu": 8, "memory": 32, "multiplier": 1.9},
                {"type": "c5.large", "cpu": 2, "memory": 4, "multiplier": 0.7},
                {"type": "r5.large", "cpu": 2, "memory": 16, "multiplier": 1.1}
            ],
            "azure": [
                {"type": "Standard_D2s_v3", "cpu": 2, "memory": 8, "multiplier": 0.85},
                {"type": "Standard_D4s_v3", "cpu": 4, "memory": 16, "multiplier": 1.05},
                {"type": "Standard_D8s_v3", "cpu": 8, "memory": 32, "multiplier": 2.0},
                {"type": "Standard_F2s_v2", "cpu": 2, "memory": 4, "multiplier": 0.75},
                {"type": "Standard_E2s_v3", "cpu": 2, "memory": 16, "multiplier": 1.15}
            ],
            "gcp": [
                {"type": "n2-standard-2", "cpu": 2, "memory": 8, "multiplier": 0.82},
                {"type": "n2-standard-4", "cpu": 4, "memory": 16, "multiplier": 1.02},
                {"type": "n2-standard-8", "cpu": 8, "memory": 32, "multiplier": 1.95},
                {"type": "n2-highcpu-2", "cpu": 2, "memory": 2, "multiplier": 0.65},
                {"type": "n2-highmem-2", "cpu": 2, "memory": 16, "multiplier": 1.2}
            ]
        }
        
        configs = instance_configs.get(provider, instance_configs["aws"])
        
        for config in configs:
            # Calculate SCU-normalized pricing
            scu_normalized_spot = base_spot * config["multiplier"]
            scu_normalized_ondemand = base_ondemand * config["multiplier"]
            
            # Apply utilization pressure
            utilization_factor = 1.0 + (utilization - 0.7) * 0.2
            
            synthetic_instance = {
                "instance_type": config["type"],
                "provider": provider,
                "region": "us-east-1",  # Default region
                "cpu_count": config["cpu"],
                "memory_gb": config["memory"],
                "spot_price": round(scu_normalized_spot * utilization_factor, 4),
                "ondemand_price": round(scu_normalized_ondemand * utilization_factor, 4),
                "price_source": "market_simulation",
                "market_utilization": round(utilization, 3),
                "timestamp": datetime.utcnow(),
                "instance_spec": {
                    "cpu": config["cpu"],
                    "memory_gb": config["memory"],
                    "storage_type": "ssd",
                    "network_performance": "moderate"
                }
            }
            
            synthetic_instances.append(synthetic_instance)
        
        return synthetic_instances
    
    async def _add_marketplace_metadata(
        self,
        pricing_data: Dict[str, List[Any]],
        domain: str,
        region: Optional[str]
    ) -> None:
        """
        Add marketplace-specific metadata to pricing data
        """
        try:
            # Get order book information
            market_region = self.domain_region_mapping.get(domain, Region.US_EAST)
            order_book = await self.market_engine.get_order_book(market_region, domain)
            
            # Get active market events
            market_events = await self.market_engine.get_market_events(active_only=True)
            
            # Add metadata to each provider's data
            for provider_name, instances in pricing_data.items():
                for instance in instances:
                    instance["marketplace_metadata"] = {
                        "order_book_depth": {
                            "bid_count": order_book["market_depth"]["bid_count"],
                            "ask_count": order_book["market_depth"]["ask_count"],
                            "spread_pct": order_book.get("spread", {}).get("spread_pct", 0.0)
                        },
                        "active_events": len(market_events["events"]),
                        "market_region": market_region.value,
                        "last_market_update": datetime.utcnow().isoformat()
                    }
                    
        except Exception as e:
            logger.warning(f"Error adding marketplace metadata: {e}")
            # Continue without metadata if there's an error
    
    async def get_marketplace_analytics(self, domain: str, hours: int = 24) -> Dict[str, Any]:
        """
        Get comprehensive marketplace analytics for a domain
        """
        try:
            if not self._engine_initialized:
                await self.initialize()
            
            market_region = self.domain_region_mapping.get(domain, Region.US_EAST)
            
            # Get market analytics
            analytics = await self.market_engine.get_market_analytics(
                market_region, domain, hours
            )
            
            # Get order book
            order_book = await self.market_engine.get_order_book(market_region, domain)
            
            # Get futures contracts
            futures = await self.market_engine.get_futures_contracts(region=market_region)
            domain_futures = {
                k: v for k, v in futures["contracts"].items()
                if v["domain"] == domain
            }
            
            # Get market events
            events = await self.market_engine.get_market_events(active_only=True)
            domain_events = [
                e for e in events["events"]
                if e["domain"] == domain or e["domain"] == "all"
            ]
            
            # Combine all analytics
            comprehensive_analytics = {
                **analytics,
                "order_book_summary": {
                    "total_bids": len(order_book["bids"]),
                    "total_asks": len(order_book["asks"]),
                    "best_bid": order_book["spread"]["best_bid"],
                    "best_ask": order_book["spread"]["best_ask"],
                    "total_bid_volume": order_book["market_depth"]["total_bid_volume"],
                    "total_ask_volume": order_book["market_depth"]["total_ask_volume"]
                },
                "futures_summary": {
                    "active_contracts": len(domain_futures),
                    "total_open_interest": sum(f["open_interest"] for f in domain_futures.values()),
                    "nearest_expiry": min(
                        [f["days_to_expiry"] for f in domain_futures.values()],
                        default=0
                    )
                },
                "market_events_summary": {
                    "active_events": len(domain_events),
                    "event_types": list(set(e["event_type"] for e in domain_events))
                },
                "marketplace_health": {
                    "simulation_active": self.market_engine._running,
                    "data_freshness": "real-time",
                    "pricing_model": "supply_demand_simulation"
                }
            }
            
            return comprehensive_analytics
            
        except Exception as e:
            logger.error(f"Error getting marketplace analytics: {e}")
            return {"error": f"Failed to retrieve marketplace analytics: {str(e)}"}
    
    async def get_arbitrage_opportunities(self, min_spread_pct: float = 2.0) -> List[Dict[str, Any]]:
        """
        Get current arbitrage opportunities across regions and domains
        """
        try:
            if not self._engine_initialized:
                await self.initialize()
            
            opportunities = []
            
            # Get current prices for all domains
            all_prices = await self.market_engine.get_current_market_prices()
            
            # Group by domain
            domain_prices = defaultdict(dict)
            for region_domain_key, price_data in all_prices["prices"].items():
                region = price_data["region"]
                domain = price_data["domain"]
                domain_prices[domain][region] = price_data
            
            # Find arbitrage opportunities within each domain
            for domain, region_prices in domain_prices.items():
                regions = list(region_prices.keys())
                
                for i, region1 in enumerate(regions):
                    for region2 in regions[i+1:]:
                        price1 = region_prices[region1]["spot_price_per_scu_hour"]
                        price2 = region_prices[region2]["spot_price_per_scu_hour"]
                        
                        spread_pct = abs(price1 - price2) / min(price1, price2) * 100
                        
                        if spread_pct >= min_spread_pct:
                            buy_region = region2 if price2 < price1 else region1
                            sell_region = region1 if price2 < price1 else region2
                            
                            opportunities.append({
                                "opportunity_id": f"arb_{domain}_{buy_region}_{sell_region}",
                                "type": "regional_arbitrage",
                                "domain": domain,
                                "buy_region": buy_region,
                                "sell_region": sell_region,
                                "buy_price": min(price1, price2),
                                "sell_price": max(price1, price2),
                                "spread_pct": round(spread_pct, 2),
                                "profit_per_scu": round(abs(price1 - price2), 4),
                                "estimated_volume": region_prices[buy_region]["available_supply_scu"],
                                "confidence_score": min(95, 70 + spread_pct * 2),  # Higher spread = higher confidence
                                "last_updated": datetime.utcnow().isoformat()
                            })
            
            # Sort by profit potential
            opportunities.sort(key=lambda x: x["profit_per_scu"], reverse=True)
            
            return opportunities
            
        except Exception as e:
            logger.error(f"Error getting arbitrage opportunities: {e}")
            return []
    
    async def get_market_depth(self, domain: str) -> Dict[str, Any]:
        """
        Get market depth information for trading decisions
        """
        try:
            if not self._engine_initialized:
                await self.initialize()
            
            market_region = self.domain_region_mapping.get(domain, Region.US_EAST)
            order_book = await self.market_engine.get_order_book(market_region, domain)
            
            # Calculate liquidity metrics
            total_liquidity = (
                order_book["market_depth"]["total_bid_volume"] +
                order_book["market_depth"]["total_ask_volume"]
            )
            
            depth_analysis = {
                "domain": domain,
                "region": market_region.value,
                "order_book": order_book,
                "liquidity_metrics": {
                    "total_liquidity_scu": round(total_liquidity, 1),
                    "bid_ask_ratio": round(
                        order_book["market_depth"]["total_bid_volume"] / 
                        max(order_book["market_depth"]["total_ask_volume"], 1), 2
                    ),
                    "market_imbalance": round(
                        abs(order_book["market_depth"]["total_bid_volume"] - 
                            order_book["market_depth"]["total_ask_volume"]) / 
                        max(total_liquidity, 1), 3
                    )
                },
                "trading_conditions": {
                    "liquidity_level": "high" if total_liquidity > 1000 else "medium" if total_liquidity > 500 else "low",
                    "spread_quality": "tight" if order_book.get("spread", {}).get("spread_pct", 10) < 2.0 else "wide",
                    "market_activity": "active" if len(order_book["bids"]) + len(order_book["asks"]) > 10 else "quiet"
                },
                "timestamp": datetime.utcnow().isoformat()
            }
            
            return depth_analysis
            
        except Exception as e:
            logger.error(f"Error getting market depth: {e}")
            return {"error": f"Failed to retrieve market depth: {str(e)}"}
    
    async def get_futures_pricing(self, domain: Optional[str] = None) -> Dict[str, Any]:
        """
        Get futures contract pricing for forward capacity planning
        """
        try:
            if not self._engine_initialized:
                await self.initialize()
            
            futures = await self.market_engine.get_futures_contracts()
            
            # Filter by domain if specified
            if domain:
                filtered_futures = {
                    k: v for k, v in futures["contracts"].items()
                    if v["domain"] == domain
                }
                futures["contracts"] = filtered_futures
            
            # Add term structure analysis
            term_structure = await self._analyze_term_structure(futures["contracts"], domain)
            
            return {
                **futures,
                "term_structure": term_structure,
                "market_conditions": {
                    "contango_backwardation": await self._detect_contango_backwardation(futures["contracts"]),
                    "volatility_surface": await self._calculate_volatility_surface(domain)
                }
            }
            
        except Exception as e:
            logger.error(f"Error getting futures pricing: {e}")
            return {"error": f"Failed to retrieve futures pricing: {str(e)}"}
    
    async def _analyze_term_structure(self, contracts: Dict[str, Any], domain: Optional[str]) -> Dict[str, Any]:
        """Analyze the term structure of futures contracts"""
        if not contracts:
            return {"error": "No contracts available for analysis"}
        
        # Group contracts by expiration
        by_expiry = defaultdict(list)
        for contract in contracts.values():
            if not domain or contract["domain"] == domain:
                by_expiry[contract["days_to_expiry"]].append(contract["current_price"])
        
        # Calculate term structure metrics
        term_points = []
        for days, prices in sorted(by_expiry.items()):
            avg_price = sum(prices) / len(prices)
            term_points.append({
                "days_to_expiry": days,
                "average_price": round(avg_price, 4),
                "contract_count": len(prices)
            })
        
        return {
            "term_points": term_points,
            "slope": "upward" if len(term_points) > 1 and term_points[-1]["average_price"] > term_points[0]["average_price"] else "downward",
            "curve_type": "normal" if len(term_points) > 1 else "insufficient_data"
        }
    
    async def _detect_contango_backwardation(self, contracts: Dict[str, Any]) -> str:
        """Detect if market is in contango or backwardation"""
        if len(contracts) < 2:
            return "insufficient_data"
        
        # Compare near vs far month contracts
        sorted_contracts = sorted(contracts.values(), key=lambda x: x["days_to_expiry"])
        
        if len(sorted_contracts) >= 2:
            near_price = sorted_contracts[0]["current_price"]
            far_price = sorted_contracts[-1]["current_price"]
            
            if far_price > near_price * 1.02:  # 2% threshold
                return "contango"
            elif far_price < near_price * 0.98:
                return "backwardation"
            else:
                return "flat"
        
        return "insufficient_data"
    
    async def _calculate_volatility_surface(self, domain: Optional[str]) -> Dict[str, Any]:
        """Calculate implied volatility surface (simplified)"""
        try:
            if domain:
                market_region = self.domain_region_mapping.get(domain, Region.US_EAST)
                analytics = await self.market_engine.get_market_analytics(market_region, domain, hours=24)
                volatility = analytics.get("price_analytics", {}).get("volatility", 0.1)
            else:
                volatility = 0.1  # Default volatility
            
            return {
                "implied_volatility": round(volatility * 100, 2),  # Convert to percentage
                "volatility_level": "high" if volatility > 0.15 else "medium" if volatility > 0.05 else "low",
                "calculation_method": "historical_price_returns"
            }
            
        except Exception:
            return {
                "implied_volatility": 10.0,
                "volatility_level": "medium",
                "calculation_method": "default"
            }