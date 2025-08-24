"""
SCU Calculator Microservice
Production-ready service for transparent SCU = RawSCU × WEM × SF calculations
"""

import logging
import sys
from contextlib import asynccontextmanager
from typing import Dict, Any

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from .api.routes import router
from .core.config import get_config, get_coefficients
from .services.cache_service import SCUCacheService
from .services.instance_lookup import InstanceLookupService


# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)

logger = logging.getLogger(__name__)

# Global services
cache_service: SCUCacheService
instance_service: InstanceLookupService


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    # Startup
    logger.info("Starting SCU Calculator microservice")
    
    global cache_service, instance_service
    
    # Initialize services
    cache_service = SCUCacheService()
    instance_service = InstanceLookupService()
    
    # Load and validate configuration
    config = get_config()
    coefficients = get_coefficients()
    
    logger.info(f"Service: {config.service_name} v{config.service_version}")
    logger.info(f"Model: {config.model_version} (baseline: {config.baseline_reference})")
    logger.info(f"Coefficients: {coefficients.coefficients_hash}")
    logger.info(f"Cache: {'enabled' if config.cache_enabled else 'disabled'}")
    
    # Validate instance catalog
    validation = instance_service.validate_catalog()
    if not validation["valid"]:
        logger.warning(f"Instance catalog validation issues: {validation['errors']}")
    
    # Check cache health
    cache_health = cache_service.health_check()
    logger.info(f"Cache status: {cache_health['status']}")
    
    logger.info("SCU Calculator microservice started successfully")
    
    yield
    
    # Shutdown
    logger.info("Shutting down SCU Calculator microservice")


# Create FastAPI application
app = FastAPI(
    title="SCU Calculator Microservice",
    description="""
    Production-ready SCU (Standard Compute Unit) calculation service with research-grade accuracy.
    
    Provides transparent calculations using the formula: **SCU = RawSCU × WEM × SF**
    
    Features:
    - Real-time SCU calculations with confidence intervals
    - Precomputed values for common cloud instances (AWS, Azure, GCP)
    - Redis caching for sub-200ms P95 response times
    - Workload-aware efficiency calculations
    - Comprehensive API documentation
    
    Based on sophisticated research algorithms from the SCU research project.
    """,
    version=get_config().service_version,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Add middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(GZipMiddleware, minimum_size=1000)

# Include routes
app.include_router(router, prefix="", tags=["scu-calculator"])


@app.middleware("http")
async def request_logging_middleware(request: Request, call_next):
    """Middleware for request logging and performance monitoring"""
    import time
    
    start_time = time.time()
    
    # Log request
    logger.info(f"📥 {request.method} {request.url.path} - {request.client.host if request.client else 'unknown'}")
    
    try:
        response = await call_next(request)
        
        # Calculate processing time
        process_time = time.time() - start_time
        process_time_ms = round(process_time * 1000, 2)
        
        # Add performance headers
        response.headers["X-Process-Time"] = str(process_time_ms)
        response.headers["X-Service-Version"] = get_config().service_version
        response.headers["X-Model-Version"] = get_config().model_version
        
        # Log response
        logger.info(f"📤 {request.method} {request.url.path} -> {response.status_code} ({process_time_ms}ms)")
        
        return response
        
    except Exception as e:
        process_time = time.time() - start_time
        process_time_ms = round(process_time * 1000, 2)
        
        logger.error(f"❌ {request.method} {request.url.path} -> ERROR ({process_time_ms}ms): {str(e)}")
        raise


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler"""
    logger.error(f"Unhandled exception for {request.method} {request.url}: {str(exc)}")
    
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "message": "An unexpected error occurred during SCU calculation",
            "request_id": str(request.headers.get("x-request-id", "unknown")),
            "service": "scu-calculator",
            "version": get_config().service_version
        }
    )


@app.get("/")
async def root():
    """Root endpoint with service information"""
    config = get_config()
    coefficients = get_coefficients()
    
    # Get service status
    cache_health = cache_service.health_check() if 'cache_service' in globals() else {"status": "initializing"}
    catalog_metadata = instance_service.get_catalog_metadata() if 'instance_service' in globals() else {}
    
    return {
        "service": config.service_name,
        "version": config.service_version,
        "description": "Production-ready SCU calculation microservice with research-grade accuracy",
        "model": {
            "version": config.model_version,
            "baseline_reference": config.baseline_reference,
            "coefficients_hash": coefficients.coefficients_hash
        },
        "capabilities": {
            "real_time_calculation": True,
            "precomputed_lookup": True,
            "confidence_intervals": True,
            "batch_processing": True,
            "redis_caching": config.cache_enabled
        },
        "performance": {
            "target_p95_latency_ms": config.target_p95_latency_ms,
            "max_batch_size": config.max_batch_size,
            "cache_ttl_seconds": config.redis_ttl_seconds
        },
        "status": {
            "healthy": True,
            "cache": cache_health.get("status", "unknown"),
            "catalog_instances": catalog_metadata.get("statistics", {}).get("total_instances", 0)
        },
        "endpoints": {
            "calculate": "POST /v1/calculate-scu",
            "batch_calculate": "POST /v1/calculate-scu/batch", 
            "instance_lookup": "GET /v1/instance-scu/{provider}/{instance_type}",
            "list_instances": "GET /v1/instances",
            "health": "GET /health",
            "metrics": "GET /v1/metrics",
            "documentation": "GET /docs"
        }
    }


@app.get("/version")
async def version():
    """Version information endpoint"""
    config = get_config()
    coefficients = get_coefficients()
    
    return {
        "service_version": config.service_version,
        "model_version": config.model_version,
        "coefficients_hash": coefficients.coefficients_hash,
        "baseline_reference": config.baseline_reference,
        "build_timestamp": "2025-08-07T00:00:00Z"
    }


def create_app() -> FastAPI:
    """Factory function to create FastAPI app"""
    return app


if __name__ == "__main__":
    config = get_config()
    
    logger.info(f"Starting SCU Calculator microservice on {config.host}:{config.port}")
    
    uvicorn.run(
        "app.main:app",
        host=config.host,
        port=config.port,
        reload=config.debug,
        log_level="info",
        access_log=True
    )