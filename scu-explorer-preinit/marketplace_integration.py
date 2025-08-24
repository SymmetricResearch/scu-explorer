"""
SCU Marketplace Integration Script

This script integrates the marketplace simulation with the existing API infrastructure,
replacing random price generation with real supply/demand dynamics.
"""

import asyncio
import logging
import sys
import os
from pathlib import Path

# Add the src directory to the path for imports
sys.path.append(str(Path(__file__).parent / "src"))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# Import marketplace services
from src.api.services.marketplace_price_service import MarketplacePriceService
from src.api.services.market_simulation_engine import MarketSimulationEngine
from src.api.services.cache_service import CacheService
from src.api.services.provider_service import ProviderService
from src.api.services.normalization_service import NormalizationService

# Import API routes
from src.api.v1.routes.enhanced_price_index import router as enhanced_price_router
from src.api.v1.routes.scu_market import router as scu_market_router
from src.api.v1.routes.scu_trading import router as scu_trading_router
from src.api.v1.routes.marketplace import router as marketplace_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class MarketplaceIntegration:
    """
    Main integration class for the SCU marketplace system
    """
    
    def __init__(self):
        self.market_engine = None
        self.marketplace_service = None
        self.cache_service = None
        self.provider_service = None
        self.normalization_service = None
        
    async def initialize_services(self):
        """Initialize all marketplace services"""
        try:
            logger.info("Initializing SCU marketplace services...")
            
            # Initialize core services
            self.cache_service = CacheService()
            self.provider_service = ProviderService()
            self.normalization_service = NormalizationService()
            
            # Initialize marketplace service with market simulation
            self.marketplace_service = MarketplacePriceService(
                provider_service=self.provider_service,
                cache_service=self.cache_service,
                normalization_service=self.normalization_service
            )
            
            # Initialize the services
            await self.marketplace_service.initialize()
            
            # Get reference to market engine
            self.market_engine = self.marketplace_service.market_engine
            
            logger.info("✅ SCU marketplace services initialized successfully")
            
            # Display market status
            await self.display_market_status()
            
        except Exception as e:
            logger.error(f"❌ Failed to initialize marketplace services: {e}")
            raise
    
    async def display_market_status(self):
        """Display current market status"""
        try:
            # Get current market prices
            market_prices = await self.market_engine.get_current_market_prices()
            
            logger.info("🏪 SCU MARKETPLACE STATUS")
            logger.info("=" * 50)
            
            for price_key, price_data in market_prices["prices"].items():
                domain = price_data["domain"]
                region = price_data["region"]
                spot_price = price_data["spot_price_per_scu_hour"]
                utilization = price_data["utilization_rate"]
                
                logger.info(
                    f"📊 {domain.upper():12} | {region:12} | "
                    f"${spot_price:6.4f}/SCU-h | Util: {utilization:5.1%}"
                )
            
            # Get active events
            events = await self.market_engine.get_market_events(active_only=True)
            if events["events"]:
                logger.info("\n🚨 Active Market Events:")
                for event in events["events"][:3]:  # Show top 3
                    logger.info(f"   • {event['description']} (Impact: {event['impact_factor']:.2f}x)")
            
            # Get futures contracts
            futures = await self.market_engine.get_futures_contracts()
            logger.info(f"\n📈 Active Futures Contracts: {futures['total_contracts']}")
            
            logger.info("=" * 50)
            
        except Exception as e:
            logger.warning(f"Could not display market status: {e}")
    
    async def run_market_test(self):
        """Run a comprehensive market test"""
        try:
            logger.info("🧪 Running marketplace integration test...")
            
            # Test 1: Get enhanced pricing data
            logger.info("Test 1: Enhanced pricing data...")
            pricing_data = await self.marketplace_service.get_current_pricing("general")
            logger.info(f"✅ Retrieved pricing for {len(pricing_data)} providers")
            
            # Test 2: Market analytics
            logger.info("Test 2: Market analytics...")
            analytics = await self.marketplace_service.get_marketplace_analytics("ml-training")
            logger.info(f"✅ Analytics retrieved: {len(analytics)} metrics")
            
            # Test 3: Arbitrage opportunities
            logger.info("Test 3: Arbitrage opportunities...")
            opportunities = await self.marketplace_service.get_arbitrage_opportunities()
            logger.info(f"✅ Found {len(opportunities)} arbitrage opportunities")
            
            # Test 4: Market depth
            logger.info("Test 4: Market depth analysis...")
            depth = await self.marketplace_service.get_market_depth("hpc")
            logger.info(f"✅ Market depth: {depth.get('liquidity_metrics', {}).get('total_liquidity_scu', 0):.1f} SCU")
            
            # Test 5: Futures pricing
            logger.info("Test 5: Futures pricing...")
            futures_pricing = await self.marketplace_service.get_futures_pricing()
            logger.info(f"✅ Futures contracts: {len(futures_pricing.get('contracts', {}))}")
            
            logger.info("🎉 All marketplace tests passed!")
            
        except Exception as e:
            logger.error(f"❌ Market test failed: {e}")
            raise
    
    async def shutdown_services(self):
        """Shutdown all services gracefully"""
        try:
            logger.info("Shutting down marketplace services...")
            
            if self.marketplace_service:
                await self.marketplace_service.shutdown()
            
            logger.info("✅ Marketplace services shutdown complete")
            
        except Exception as e:
            logger.error(f"Error during shutdown: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """FastAPI lifespan context manager"""
    # Startup
    integration = MarketplaceIntegration()
    await integration.initialize_services()
    
    # Store services in app state
    app.state.marketplace_service = integration.marketplace_service
    app.state.market_engine = integration.market_engine
    app.state.cache_service = integration.cache_service
    app.state.provider_service = integration.provider_service
    app.state.normalization_service = integration.normalization_service
    
    # Run initial test
    await integration.run_market_test()
    
    yield
    
    # Shutdown
    await integration.shutdown_services()


def create_marketplace_app() -> FastAPI:
    """Create FastAPI application with marketplace integration"""
    
    app = FastAPI(
        title="SCU Marketplace API",
        description="Real-time SCU capacity marketplace with supply/demand dynamics",
        version="2.0.0",
        lifespan=lifespan
    )
    
    # Add CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],  # Configure appropriately for production
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Include API routes
    app.include_router(enhanced_price_router, prefix="/api")
    app.include_router(scu_market_router, prefix="/api")
    app.include_router(scu_trading_router, prefix="/api")
    app.include_router(marketplace_router, prefix="/api")
    
    @app.get("/")
    async def root():
        return {
            "service": "SCU Marketplace API",
            "version": "2.0.0",
            "description": "Real-time SCU capacity marketplace with supply/demand dynamics",
            "features": [
                "Supply/demand price discovery",
                "Order book and trading",
                "Futures contracts",
                "Market events simulation",
                "Arbitrage detection",
                "Portfolio management"
            ],
            "endpoints": {
                "enhanced_pricing": "/api/v1/price-index",
                "marketplace_ticker": "/api/v1/marketplace/price-ticker",
                "market_data": "/api/scu-market/prices/current",
                "trading": "/api/scu-trading/orders/place",
                "analytics": "/api/v1/marketplace/analytics/{domain}"
            }
        }
    
    @app.get("/health")
    async def health_check():
        return {
            "status": "healthy",
            "marketplace": "active",
            "timestamp": "2024-08-07T12:00:00Z"
        }
    
    return app


async def run_standalone_test():
    """Run standalone marketplace test without FastAPI"""
    integration = MarketplaceIntegration()
    
    try:
        await integration.initialize_services()
        await integration.run_market_test()
        
        # Demonstrate real-time price changes
        logger.info("\n🔄 Demonstrating real-time price changes...")
        for i in range(5):
            await asyncio.sleep(2)
            market_prices = await integration.market_engine.get_current_market_prices()
            general_price = None
            
            for price_data in market_prices["prices"].values():
                if price_data["domain"] == "general":
                    general_price = price_data["spot_price_per_scu_hour"]
                    break
            
            logger.info(f"  Update {i+1}: General domain spot price: ${general_price:.4f}/SCU-h")
        
        logger.info("🎯 Marketplace integration test completed successfully!")
        
    finally:
        await integration.shutdown_services()


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="SCU Marketplace Integration")
    parser.add_argument("--mode", choices=["test", "server"], default="test",
                      help="Run mode: test (standalone test) or server (FastAPI server)")
    parser.add_argument("--port", type=int, default=8006,
                      help="Port to run server on (default: 8006)")
    
    args = parser.parse_args()
    
    if args.mode == "test":
        print("🚀 Running SCU Marketplace Integration Test")
        asyncio.run(run_standalone_test())
    else:
        print(f"🚀 Starting SCU Marketplace API Server on port {args.port}")
        import uvicorn
        app = create_marketplace_app()
        uvicorn.run(app, host="0.0.0.0", port=args.port)