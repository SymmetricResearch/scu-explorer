"""
Main FastAPI application for Price-Quote Index API
"""
import logging
import asyncio
from contextlib import asynccontextmanager
from typing import Dict, Any
import yaml
import os

from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from .v1.routes import price_index, provision
from .services.price_service import PriceService
from .services.cache_service import CacheService
from .services.provider_service import ProviderService
from .services.normalization_service import NormalizationService

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Global service instances
price_service: PriceService = None
cache_service: CacheService = None
provider_service: ProviderService = None
normalization_service: NormalizationService = None


def load_config() -> Dict[str, Any]:
    """Load configuration from YAML file"""
    try:
        config_path = os.getenv("CONFIG_PATH", "config/price_index_config.yaml")
        
        if os.path.exists(config_path):
            with open(config_path, 'r') as f:
                config = yaml.safe_load(f)
            logger.info(f"Loaded configuration from {config_path}")
        else:
            logger.warning(f"Config file not found at {config_path}, using defaults")
            config = get_default_config()
        
        # Override with environment variables
        config = override_with_env_vars(config)
        return config
        
    except Exception as e:
        logger.error(f"Error loading configuration: {e}")
        return get_default_config()


def get_default_config() -> Dict[str, Any]:
    """Get default configuration"""
    return {
        "api": {
            "title": "SCU Price-Quote Index API",
            "description": "Production-ready API for cloud pricing normalization to SCU values",
            "version": "1.0.0",
            "host": "0.0.0.0",
            "port": 8000,
            "log_level": "info"
        },
        "redis": {
            "host": "localhost",
            "port": 6379,
            "db": 0,
            "max_connections": 20
        },
        "providers": {
            "aws": {
                "aws_access_key_id": os.getenv("AWS_ACCESS_KEY_ID"),
                "aws_secret_access_key": os.getenv("AWS_SECRET_ACCESS_KEY"),
                "aws_default_region": "us-east-1"
            },
            "azure": {
                "azure_subscription_id": os.getenv("AZURE_SUBSCRIPTION_ID"),
                "azure_client_id": os.getenv("AZURE_CLIENT_ID"),
                "azure_client_secret": os.getenv("AZURE_CLIENT_SECRET"),
                "azure_tenant_id": os.getenv("AZURE_TENANT_ID")
            },
            "gcp": {
                "gcp_project_id": os.getenv("GCP_PROJECT_ID"),
                "gcp_credentials_path": os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
            }
        },
        "performance": {
            "cache_ttl_seconds": 900,  # 15 minutes
            "request_timeout_seconds": 30,
            "max_concurrent_requests": 100
        },
        "security": {
            "api_keys": [
                os.getenv("API_KEY_1", "scu-dev-key-123"),
                os.getenv("API_KEY_2", "scu-prod-key-456"),
                os.getenv("API_KEY_3", "scu-test-key-789")
            ],
            "trusted_hosts": ["*"],  # Configure appropriately for production
            "cors_origins": ["*"]    # Configure appropriately for production
        }
    }


def override_with_env_vars(config: Dict[str, Any]) -> Dict[str, Any]:
    """Override configuration with environment variables"""
    
    # Redis configuration
    config["redis"]["host"] = os.getenv("REDIS_HOST", config["redis"]["host"])
    config["redis"]["port"] = int(os.getenv("REDIS_PORT", config["redis"]["port"]))
    config["redis"]["db"] = int(os.getenv("REDIS_DB", config["redis"]["db"]))
    
    # API configuration
    config["api"]["host"] = os.getenv("API_HOST", config["api"]["host"])
    config["api"]["port"] = int(os.getenv("API_PORT", config["api"]["port"]))
    config["api"]["log_level"] = os.getenv("LOG_LEVEL", config["api"]["log_level"])
    
    return config


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan management"""
    global price_service, cache_service, provider_service, normalization_service
    
    logger.info("🚀 Starting Price-Quote Index API...")
    
    try:
        # Load configuration
        config = load_config()
        
        # Initialize services
        cache_service = CacheService(config["redis"])
        provider_service = ProviderService(config["providers"])
        normalization_service = NormalizationService()
        price_service = PriceService(provider_service, cache_service, normalization_service)
        
        # Initialize price service (connects to Redis)
        await price_service.initialize()
        
        # Store services in app state for dependency injection
        app.state.price_service = price_service
        app.state.cache_service = cache_service
        app.state.provider_service = provider_service
        app.state.normalization_service = normalization_service
        
        logger.info("✅ All services initialized successfully")
        
        yield
        
    except Exception as e:
        logger.error(f"❌ Error during startup: {e}")
        raise
    
    finally:
        logger.info("🛑 Shutting down Price-Quote Index API...")
        
        try:
            if price_service:
                await price_service.shutdown()
            logger.info("✅ Shutdown completed successfully")
        except Exception as e:
            logger.error(f"❌ Error during shutdown: {e}")


def create_app() -> FastAPI:
    """Create FastAPI application instance"""
    
    config = load_config()
    
    app = FastAPI(
        title=config["api"]["title"],
        description=config["api"]["description"],
        version=config["api"]["version"],
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json"
    )
    
    # Add security middleware
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=config["security"]["trusted_hosts"]
    )
    
    # Add CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config["security"]["cors_origins"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Include routers
    app.include_router(price_index.router)
    app.include_router(provision.router)
    
    # Global exception handler
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        """Global exception handler"""
        logger.error(f"Unhandled exception: {exc}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={
                "error": "Internal server error",
                "detail": "An unexpected error occurred",
                "timestamp": f"{request.state.start_time}"
            }
        )
    
    # Request/response middleware for logging and metrics
    @app.middleware("http")
    async def request_response_middleware(request: Request, call_next):
        """Request/response logging and metrics middleware"""
        import time
        
        start_time = time.time()
        request.state.start_time = start_time
        
        # Log incoming request
        logger.info(
            f"➡️  {request.method} {request.url} "
            f"from {request.client.host if request.client else 'unknown'}"
        )
        
        try:
            response = await call_next(request)
            
            # Log response
            process_time = time.time() - start_time
            logger.info(
                f"⬅️  {request.method} {request.url} "
                f"-> {response.status_code} ({process_time*1000:.2f}ms)"
            )
            
            # Add performance headers
            response.headers["X-Process-Time"] = str(process_time)
            
            return response
            
        except Exception as e:
            process_time = time.time() - start_time
            logger.error(
                f"❌ {request.method} {request.url} "
                f"-> ERROR ({process_time*1000:.2f}ms): {str(e)}"
            )
            raise
    
    # Root endpoint
    @app.get("/", tags=["root"])
    async def root():
        """Root endpoint with API information"""
        return {
            "service": "SCU Price-Quote Index API",
            "version": config["api"]["version"],
            "status": "operational",
            "documentation": "/docs",
            "health_check": "/v1/health",
            "metrics": "/v1/metrics"
        }
    
    return app


# Dependency injection functions
async def get_price_service(request: Request) -> PriceService:
    """Get price service from app state"""
    return request.app.state.price_service


async def get_cache_service(request: Request) -> CacheService:
    """Get cache service from app state"""
    return request.app.state.cache_service


async def get_provider_service(request: Request) -> ProviderService:
    """Get provider service from app state"""
    return request.app.state.provider_service


async def get_normalization_service(request: Request) -> NormalizationService:
    """Get normalization service from app state"""
    return request.app.state.normalization_service


# Create app instance
app = create_app()


if __name__ == "__main__":
    config = load_config()
    
    logger.info(f"🚀 Starting server on {config['api']['host']}:{config['api']['port']}")
    
    uvicorn.run(
        "src.api.main:app",
        host=config["api"]["host"],
        port=config["api"]["port"],
        log_level=config["api"]["log_level"],
        reload=False,  # Set to True for development
        access_log=True
    )