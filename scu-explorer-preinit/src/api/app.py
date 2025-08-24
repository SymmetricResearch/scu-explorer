"""
Main FastAPI application for SCU Explorer backend.

This module defines the FastAPI application with all required endpoints for 
the skeptic gate validation including health checks, SCU calculations, and
contract validation endpoints.
"""

import hashlib
import json
import logging
import os
import subprocess
import time
from datetime import datetime
from typing import Dict, Any, Optional

from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import uvicorn

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Feature flags - loaded from environment or default file
FEATURE_FLAGS: Dict[str, Any] = {}

# Database status - mock for now since no real DB is required
DB_STATUS = "ready"

# Metrics counters for Prometheus
class MetricsCollector:
    def __init__(self):
        self.wem_coefficient_requests_total = 0
        self.model_hash_lookups_total = 0
        self.price_cache_hit_count = 0
        self.stale_price_served_count = 0
        self.api_requests_total = 0
    
    def increment_wem_requests(self):
        self.wem_coefficient_requests_total += 1
    
    def increment_model_hash_lookups(self):
        self.model_hash_lookups_total += 1
    
    def increment_api_requests(self):
        self.api_requests_total += 1

metrics = MetricsCollector()

# Pydantic models for request/response validation
class SCUBreakdownRequest(BaseModel):
    vcpu: int = 4
    memory: int = 16
    workload_type: str = "general"
    gpu_count: int = 0

class WEMCoefficientsResponse(BaseModel):
    domain: str
    coefficients: Dict[str, float]
    version: str
    total: float
    k: float
    C: float
    baseline: float

class SFCurveParamsResponse(BaseModel):
    k: float
    C: float
    baseline: float
    workload_type: str
    fullResponse: Dict[str, Any]

class PriceIndexResponse(BaseModel):
    provider: str
    spot_price: float
    ondemand_price: float
    region: str

def load_feature_flags() -> Dict[str, Any]:
    """Load feature flags from file or environment variable."""
    flags_path = os.getenv("FEATURE_FLAGS", "flags/dev.json")
    
    try:
        if os.path.exists(flags_path):
            with open(flags_path, 'r') as f:
                flags = json.load(f)
            logger.info(f"Loaded feature flags from {flags_path}")
            return flags
        else:
            logger.warning(f"Feature flags file not found at {flags_path}, using defaults")
            return {
                "ci_mode": os.getenv("CI_MODE", "false").lower() == "true",
                "mock_data": True,
                "debug_mode": False
            }
    except Exception as e:
        logger.error(f"Error loading feature flags: {e}")
        return {"ci_mode": False, "mock_data": True, "debug_mode": False}

def get_git_sha() -> str:
    """Get current git commit SHA."""
    try:
        result = subprocess.run(
            ["git", "rev-parse", "HEAD"], 
            capture_output=True, 
            text=True, 
            cwd=os.path.dirname(__file__)
        )
        if result.returncode == 0:
            return result.stdout.strip()[:8]  # Short SHA
        else:
            return "unknown"
    except Exception:
        return "unknown"

def get_coefficient_hash() -> str:
    """Get hash of coefficient files."""
    try:
        # Mock coefficient hash - in real implementation would hash coefficient files
        return hashlib.sha256("mock_coefficients_v1.0.0".encode()).hexdigest()[:16]
    except Exception:
        return "unknown"

def get_dataset_hash() -> str:
    """Get hash of dataset files."""
    try:
        # Mock dataset hash - in real implementation would hash dataset files
        return hashlib.sha256("mock_dataset_v1.0.0".encode()).hexdigest()[:16]
    except Exception:
        return "unknown"

def check_database_connection() -> str:
    """Check database connection status."""
    # Mock database check - in real implementation would test actual DB
    return "ready"

def get_price_cache_status() -> Dict[str, Any]:
    """Get price cache freshness status."""
    return {
        "last_update": datetime.utcnow().isoformat(),
        "staleness_seconds": 0,
        "cache_hit_rate": 0.95
    }

# Initialize FastAPI app
def create_app() -> FastAPI:
    """Create and configure FastAPI application."""
    global FEATURE_FLAGS
    FEATURE_FLAGS = load_feature_flags()
    
    app = FastAPI(
        title="SCU Explorer API",
        description="Backend API for SCU Explorer with skeptic gate validation",
        version="2.1.0-skeptic",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json"
    )
    
    # Add CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Request timing middleware
    @app.middleware("http")
    async def add_process_time_header(request: Request, call_next):
        """Add process time header and increment metrics."""
        start_time = time.time()
        metrics.increment_api_requests()
        
        try:
            response = await call_next(request)
            process_time = time.time() - start_time
            response.headers["X-Process-Time"] = str(process_time)
            
            logger.info(f"{request.method} {request.url.path} -> {response.status_code} ({process_time*1000:.2f}ms)")
            return response
        except Exception as e:
            process_time = time.time() - start_time
            logger.error(f"{request.method} {request.url.path} -> ERROR ({process_time*1000:.2f}ms): {str(e)}")
            raise
    
    return app

# Create app instance
app = create_app()

# Health endpoint (E1 requirement)
@app.get("/health")
async def health_check():
    """
    Comprehensive health check endpoint that meets E1 requirements.
    
    Returns:
        JSON response with system health status including:
        - Basic health status
        - Build SHA
        - Coefficient SHA  
        - Dataset SHA
        - Effective flags
        - Price freshness
        - Version
        - Database status
        - Timestamp
    """
    return {
        "ok": True,
        "build_sha": get_git_sha(),
        "coeff_sha": get_coefficient_hash(),
        "dataset_sha": get_dataset_hash(),
        "flags": FEATURE_FLAGS,
        "price_freshness": get_price_cache_status(),
        "version": "2.1.0-skeptic",
        "db": check_database_connection(),
        "timestamp": datetime.utcnow().isoformat()
    }

# Contract test endpoints (D2 requirement)
@app.get("/v1/sf_curve_params")
async def get_sf_curve_params(
    workload_type: str = "general",
    topology: str = "fat-tree", 
    nodes: int = 1
) -> SFCurveParamsResponse:
    """Get SF curve parameters with validation."""
    # Mock implementation for contract testing
    k = 1.8 if workload_type == "ai.training" else 1.5
    C = 4.5 if workload_type == "ai.training" else 3.2  
    baseline = 0.92 if workload_type == "ai.training" else 0.88
    
    full_response = {
        "status": "success",
        "parameters": {"k": k, "C": C, "baseline": baseline},
        "metadata": {
            "workload_type": workload_type,
            "topology": topology,
            "nodes": nodes,
            "version": "2.1.0-skeptic"
        }
    }
    
    return SFCurveParamsResponse(
        k=k,
        C=C, 
        baseline=baseline,
        workload_type=workload_type,
        fullResponse=full_response
    )

@app.get("/v1/wem_coefficients")
async def get_wem_coefficients(domain: str = "general") -> WEMCoefficientsResponse:
    """Get WEM coefficients with bounds validation (≤ 1)."""
    metrics.increment_wem_requests()
    
    # Ensure all WEM coefficients are ≤ 1 as per contract requirement
    coefficients = {
        "IE": 0.92,
        "AE": 0.88, 
        "ME": 0.85,
        "OE": 0.90
    }
    
    # Validate bounds
    for key, value in coefficients.items():
        if value > 1.0:
            raise HTTPException(status_code=500, detail=f"WEM coefficient {key} exceeds bound of 1.0")
    
    total = sum(coefficients.values())
    
    return WEMCoefficientsResponse(
        domain=domain,
        coefficients=coefficients,
        version="2.1.0-skeptic",
        total=total,
        k=1.8,  # Additional fields for compatibility
        C=4.5,
        baseline=0.92
    )

@app.post("/v0.9/scu_breakdown")
async def post_scu_breakdown(request: SCUBreakdownRequest) -> Dict[str, Any]:
    """SCU breakdown calculation with fullResponse field validation."""
    start_time = time.time()
    
    # Mock SCU calculation for contract testing
    base_scu = request.vcpu * 2.5 + request.memory * 0.125
    wem = 0.88
    sf = 0.92
    effective_scu = base_scu * wem * sf
    
    calculation_time_ms = (time.time() - start_time) * 1000
    
    # Ensure fullResponse field exists as per A2 requirement
    full_response = {
        "status": "success",
        "effective_scu": round(effective_scu, 2),
        "base_scu": round(base_scu, 2),
        "wem": wem,
        "sf": sf,
        "workload_type": request.workload_type,
        "calculation_time_ms": round(calculation_time_ms, 2),
        "metadata": {
            "version": "2.1.0-skeptic",
            "request_params": {
                "vcpu": request.vcpu,
                "memory": request.memory,
                "workload_type": request.workload_type,
                "gpu_count": request.gpu_count
            }
        }
    }
    
    return {
        "status": "success",
        "effective_scu": round(effective_scu, 2),
        "base_scu": round(base_scu, 2), 
        "wem": wem,
        "sf": sf,
        "workload_type": request.workload_type,
        "calculation_time_ms": round(calculation_time_ms, 2),
        "fullResponse": full_response  # Required field for baseline verification
    }

@app.get("/v1/price-index")
async def get_price_index(domain: str = "general") -> Dict[str, Any]:
    """Price index endpoint with provider structure under CI_MODE."""
    ci_mode = FEATURE_FLAGS.get("ci_mode", False)
    
    if ci_mode:
        # Return deterministic stub data for CI mode
        return {
            "domain": domain,
            "providers": {
                "aws": {
                    "spot_index_usd_per_scu_h": 0.0050,
                    "ondemand_index_usd_per_scu_h": 0.0120,
                    "region": "us-east-1"
                },
                "azure": {
                    "spot_index_usd_per_scu_h": 0.0055,
                    "ondemand_index_usd_per_scu_h": 0.0125,
                    "region": "eastus"
                },
                "gcp": {
                    "spot_index_usd_per_scu_h": 0.0048,
                    "ondemand_index_usd_per_scu_h": 0.0115,
                    "region": "us-central1"
                }
            },
            "timestamp": datetime.utcnow().isoformat(),
            "version": "2.1.0-skeptic",
            "ci_mode": True
        }
    else:
        # Return mock production data
        return {
            "domain": domain,
            "providers": {
                "aws": {
                    "spot_index_usd_per_scu_h": 0.0052,
                    "ondemand_index_usd_per_scu_h": 0.0118,
                    "region": "us-east-1"
                }
            },
            "timestamp": datetime.utcnow().isoformat(),
            "version": "2.1.0-skeptic", 
            "ci_mode": False
        }

# Prometheus metrics endpoint (E2 requirement)
@app.get("/metrics", response_class=JSONResponse)
async def get_metrics():
    """
    Prometheus metrics endpoint for observability.
    
    Returns metrics in Prometheus exposition format.
    """
    from fastapi.responses import PlainTextResponse
    
    metrics_text = f"""# HELP wem_coefficient_requests_total WEM coefficient API requests
# TYPE wem_coefficient_requests_total counter
wem_coefficient_requests_total {metrics.wem_coefficient_requests_total}

# HELP model_hash_lookups_total Model hash lookups
# TYPE model_hash_lookups_total counter  
model_hash_lookups_total {metrics.model_hash_lookups_total}

# HELP price_cache_hit_count Price cache hits
# TYPE price_cache_hit_count counter
price_cache_hit_count {metrics.price_cache_hit_count}

# HELP stale_price_served_count Stale price data served
# TYPE stale_price_served_count counter
stale_price_served_count {metrics.stale_price_served_count}

# HELP api_requests_total Total API requests
# TYPE api_requests_total counter
api_requests_total {metrics.api_requests_total}
"""
    
    return PlainTextResponse(content=metrics_text, media_type="text/plain")

# Root endpoint
@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "service": "SCU Explorer API",
        "version": "2.1.0-skeptic", 
        "status": "operational",
        "documentation": "/docs",
        "health_check": "/health",
        "metrics": "/metrics",
        "build_sha": get_git_sha(),
        "feature_flags": FEATURE_FLAGS
    }

# Additional model hash endpoint for frontend compatibility
@app.get("/v1/scu_model_hash")
async def get_scu_model_hash():
    """Get SCU model hash."""
    metrics.increment_model_hash_lookups()
    
    return {
        "model_hash": get_coefficient_hash(),
        "version": "2.1.0-skeptic",
        "timestamp": datetime.utcnow().isoformat()
    }

if __name__ == "__main__":
    # Load environment variables for startup
    port = int(os.getenv("PORT", "8000"))
    host = os.getenv("HOST", "0.0.0.0")
    log_level = os.getenv("UVICORN_LOG_LEVEL", "info")
    
    logger.info(f"🚀 Starting SCU Explorer API on {host}:{port}")
    logger.info(f"Feature flags: {FEATURE_FLAGS}")
    logger.info(f"Build SHA: {get_git_sha()}")
    
    uvicorn.run(
        "src.api.app:app",
        host=host,
        port=port,
        log_level=log_level,
        reload=False,
        access_log=True,
        timeout_keep_alive=5
    )