#!/usr/bin/env python3
"""
SCU Explorer Backend Server with v1.1 Integration
Unified FastAPI server that serves both v0.9 and v1.1 SCU APIs
"""

import logging
import os
import sys
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import uvicorn

# Add the parent directories to the Python path for imports
project_root = Path(__file__).parent.parent.parent.parent
sys.path.insert(0, str(project_root / "src"))

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

def create_app() -> FastAPI:
    """Create and configure the unified FastAPI application."""
    
    app = FastAPI(
        title="SCU Explorer API",
        description="Unified API for SCU Explorer with v0.9 and v1.1 support",
        version="1.1.0",
        docs_url="/docs",
        redoc_url="/redoc",
    )
    
    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Import and include v1.1 routes
    try:
        from api.v1.routes.calculator_v1_1 import router as v11_router
        app.include_router(v11_router)
        logger.info("✅ SCU v1.1 routes included")
    except ImportError as e:
        logger.error(f"❌ Failed to import v1.1 routes: {e}")
    
    # Legacy v0.9 endpoints for backward compatibility
    from .app import app as legacy_app
    
    # Import legacy routes manually
    @app.get("/health")
    async def health_check():
        """Health check endpoint."""
        return {
            "ok": True,
            "service": "scu-api",
            "version": "v1.1.0",
            "api_versions": ["v0.9", "v1.1"],
            "features": {
                "SCU_V1_1": True,
                "component_breakdown": True,
                "mig_support": True,
                "precision_controls": True,
                "architecture_toggles": True,
            }
        }
    
    @app.post("/v0.9/scu_breakdown")
    async def legacy_scu_breakdown(request: dict):
        """Legacy v0.9 SCU breakdown for backward compatibility."""
        vcpu = request.get("vcpu", 4)
        memory = request.get("memory", 16)
        workload_type = request.get("workload_type", "general")
        
        # Simple v0.9 calculation
        base_scu = vcpu * 2.5 + memory * 0.125
        wem = 0.88
        sf = 0.92
        effective_scu = base_scu * wem * sf
        
        return {
            "status": "success",
            "effective_scu": round(effective_scu, 2),
            "base_scu": round(base_scu, 2),
            "wem": wem,
            "sf": sf,
            "workload_type": workload_type,
        }
    
    @app.get("/v1/wem_coefficients")
    async def get_wem_coefficients(domain: str = "general"):
        """WEM coefficients endpoint."""
        return {
            "domain": domain,
            "coefficients": {
                "IE": 0.92,
                "AE": 0.88,
                "ME": 0.85,
                "OE": 0.90
            },
            "version": "1.1.0"
        }
    
    # Mount static files for React frontend
    dist_path = Path(__file__).parent.parent.parent / "dist"
    if dist_path.exists():
        app.mount("/", StaticFiles(directory=str(dist_path), html=True), name="static")
        logger.info(f"✅ Static files mounted from {dist_path}")
    else:
        logger.warning(f"❌ Static files directory not found: {dist_path}")
    
    return app

# Create the app
app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "8005"))
    host = os.getenv("HOST", "0.0.0.0")
    
    logger.info(f"🚀 Starting SCU Explorer Unified Server on {host}:{port}")
    logger.info("📡 API versions: v0.9 (legacy), v1.1 (enhanced)")
    
    uvicorn.run(
        "scu_unified_server:app",
        host=host,
        port=port,
        reload=False,
        log_level="info"
    )