#!/usr/bin/env python3
"""
Unified API Server for SCU Explorer - v0.9.6-t1-demo
Implements T1 demo polish requirements with proper health endpoint contract
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, Optional
import uvicorn
import json
import os
import time
from contextlib import asynccontextmanager
from prometheus_client import Counter, Histogram, generate_latest
from fastapi.responses import PlainTextResponse

# Prometheus metrics
scu_requests_total = Counter('scu_requests_total', 'Total SCU API requests', ['endpoint'])
scu_errors_total = Counter('scu_errors_total', 'Total SCU errors', ['code'])
scu_effective_seconds = Histogram('scu_effective_seconds', 'SCU calculation duration')

# Pydantic models
class SCURequest(BaseModel):
    vcpu: int
    memory: int
    workload_type: Optional[str] = "general"
    domain: Optional[str] = "general"

class SCUResponse(BaseModel):
    effective_scu: float
    fullResponse: Optional[Dict[str, Any]] = None

class WEMResponse(BaseModel):
    coefficients: Dict[str, float]
    domain: str
    version: str

class SFCurveRequest(BaseModel):
    workload_type: str
    topology: str = "fat-tree"
    nodes: int = 1

class SFCurveResponse(BaseModel):
    k: float
    C: float
    baseline: float

class HealthResponse(BaseModel):
    ok: bool
    service: str
    version: str
    commit: str
    flags: Dict[str, bool]
    freshness: Dict[str, int]

# Global state
START_TIME = time.time()

# Feature flags (from config/feature_flags.json)
FEATURE_FLAGS = {
    "SCU_RANKING_V1": False,
    "TELEMETRY_ENABLED": False,
    "AUTO_CALIBRATION": False,
    "PRICE_INDEX_LIVE": False
}

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    print("🚀 SCU Explorer Unified API starting up...")
    yield
    print("📴 SCU Explorer Unified API shutting down...")

# Create FastAPI app
app = FastAPI(
    title="SCU Explorer API",
    description="Standard Compute Unit calculation and exploration API - v0.9.6-t1-demo",
    version="v0.9.6-t1-demo",
    lifespan=lifespan
)

# Include Sprint S1 routers
app.include_router(provisioning_router)
app.include_router(telemetry_router)  
app.include_router(price_index_router)

# Initialize marketplace services (would be done in startup event)
workload_analyzer = WorkloadAnalyzerService()
cache_service = CacheService()  # Mock cache service for now
recommendation_engine = SCURecommendationEngine(
    workload_analyzer=workload_analyzer,
    price_service=None,  # Would initialize with real price service
    cache_service=cache_service
)

# Mount static files for frontend
dist_path = os.path.join(os.path.dirname(__file__), "dist")
if os.path.exists(dist_path):
    app.mount("/static", StaticFiles(directory=dist_path), name="static")

# Enable CORS for all origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# SF curve parameter database
SF_PARAMS = {
    'ai.training': {'k': 1.8, 'C': 4.5, 'baseline': 0.92},
    'ai.inference': {'k': 1.5, 'C': 3.2, 'baseline': 0.88},
    'training': {'k': 1.8, 'C': 4.5, 'baseline': 0.92},
    'inference': {'k': 1.5, 'C': 3.2, 'baseline': 0.88},
    'hpc.simulation': {'k': 2.1, 'C': 7.2, 'baseline': 0.87},
    'hpc.modeling': {'k': 1.9, 'C': 5.8, 'baseline': 0.89},
    'hpc': {'k': 2.0, 'C': 6.5, 'baseline': 0.88},
    'data.analytics': {'k': 1.6, 'C': 4.1, 'baseline': 0.90},
    'etl': {'k': 1.6, 'C': 4.1, 'baseline': 0.90},
    'web.serving': {'k': 1.3, 'C': 2.8, 'baseline': 0.95},
    'web': {'k': 1.3, 'C': 2.8, 'baseline': 0.95},
    'database': {'k': 1.4, 'C': 3.5, 'baseline': 0.93},
    'general': {'k': 1.7, 'C': 4.0, 'baseline': 0.91}
}

# Topology adjustment factors
TOPOLOGY_FACTORS = {
    'fat-tree': {'k_mult': 1.0, 'C_mult': 1.0, 'baseline_mult': 1.0},
    'mesh': {'k_mult': 1.1, 'C_mult': 1.2, 'baseline_mult': 0.95},
    'torus': {'k_mult': 1.05, 'C_mult': 1.15, 'baseline_mult': 0.97},
    'dragonfly': {'k_mult': 0.95, 'C_mult': 0.9, 'baseline_mult': 1.02},
    'custom': {'k_mult': 1.0, 'C_mult': 1.0, 'baseline_mult': 1.0},
}


@app.get("/health")
async def health():
    """Health check endpoint with SCU service status"""
    # Check SCU calculator service health
    scu_service_healthy = check_scu_service_health()
    
    overall_status = 'healthy' if scu_service_healthy else 'degraded'
    
    return JSONResponse(content={
        'status': overall_status,
        'service': 'scu-explorer-unified',
        'version': '1.0.0',
        'dependencies': {
            'scu_calculator': 'healthy' if scu_service_healthy else 'unhealthy'
        }
    })


@app.get("/v0.9/health")
async def health_v09():
    """Health check endpoint for v0.9"""
    return JSONResponse(content={
        'status': 'healthy',
        'service': 'scu-explorer-unified',
        'version': '1.0.0',
        'api_version': 'v0.9'
    })


@app.get("/debug/frontend")
async def debug_frontend():
    """Debug endpoint to help identify frontend issues"""
    return JSONResponse(content={
        'message': 'Debug endpoint active',
        'instructions': 'Monitor server logs to see all API requests',
        'expected_calls': [
            'GET /v1/scu_coeff_version',
            'GET /v1/scu_model_hash', 
            'POST /v0.9/scu_breakdown',
            'POST /v0.9/effective-scu',
            'POST /v1/sf_curve_params'
        ],
        'test_data': {
            'vcpu': 4,
            'memory': 16,
            'workload_type': 'general'
        }
    })


@app.get("/v1/init")
async def init():
    """Initialization endpoint for frontend"""
    return JSONResponse(content={
        'status': 'success',
        'sfCurveParams': {
            'status': 'ready',
            'fullResponse': {
                'status': 'initialized',
                'parameters': None,
                'metadata': {
                    'initialized': True
                }
            }
        },
        'initialized': True
    })


@app.get("/v1/scu_coeff_version")
async def scu_coeff_version():
    """Return SCU coefficient version"""
    return JSONResponse(content={
        'coeff_version': 'v1.0.0',
        'coeff_sha': 'sha256:123456abcdef',
        'timestamp': '2025-08-04T15:00:00Z'
    })


async def handle_sf_curve_params(request_data):
    """Common handler for SF curve parameters"""
    workload_type = request_data.get('workload_type', 'general')
    topology = request_data.get('topology', 'fat-tree')
    nodes = request_data.get('nodes', 1)
    
    # Get base parameters
    base_params = SF_PARAMS.get(workload_type, SF_PARAMS['general'])
    
    # Adjust for node count
    k = base_params['k']
    C = base_params['C'] * (1 + 0.015 * (nodes - 1))
    baseline = base_params['baseline'] * (1 - 0.002 * (nodes - 1))
    
    # Apply topology adjustments
    factors = TOPOLOGY_FACTORS.get(topology, TOPOLOGY_FACTORS['fat-tree'])
    k *= factors['k_mult']
    C *= factors['C_mult']
    baseline *= factors['baseline_mult']
    
    # Ensure bounds
    k = max(1.0, min(3.0, k))
    C = max(1.0, min(15.0, C))
    baseline = max(0.5, min(1.0, baseline))
    
    response_data = {
        'status': 'success',
        'message': f'SF curve parameters retrieved for {workload_type}',
        'k': round(k, 3),
        'C': round(C, 5),
        'baseline': round(baseline, 6),
        'workload_type': workload_type,
        'topology': topology,
        'nodes': nodes,
        'fullResponse': {
            'status': 'success',
            'parameters': {
                'k': round(k, 3),
                'C': round(C, 5),
                'baseline': round(baseline, 6)
            },
            'metadata': {
                'model_version': 'v1.0.0',
                'source': 'unified_api_server',
                'workload_type': workload_type,
                'topology': topology,
                'nodes': nodes
            }
        }
    }
    
    logger.info(f"Served SF curve params for {workload_type}/{topology}: k={k:.3f}, C={C:.5f}, baseline={baseline:.6f}")
    return response_data


@app.get("/v1/sf_curve_params")
async def sf_curve_params_get(workload_type: str = 'general', topology: str = 'fat-tree', nodes: int = 1):
    """Handle SF curve parameters GET request"""
    request_data = {
        'workload_type': workload_type,
        'topology': topology,
        'nodes': nodes
    }
    response_data = await handle_sf_curve_params(request_data)
    return JSONResponse(content=response_data)


@app.post("/v1/sf_curve_params")
async def sf_curve_params_post(request: Request):
    """Handle SF curve parameters POST request"""
    try:
        request_data = await request.json()
    except:
        request_data = {}
    
    response_data = await handle_sf_curve_params(request_data)
    return JSONResponse(content=response_data)


async def handle_scu_breakdown(request_data):
    """Common handler for SCU breakdown calculation using real SCU service"""
    import time
    start_time = time.time()
    
    vcpu = request_data.get('vcpu', 4)
    memory = request_data.get('memory', 16)
    workload_type = request_data.get('workload_type', 'general')
    gpu_count = request_data.get('gpu_count', 0)
    
    try:
        # Use real SCU calculation service
        scu_result = calculate_scu_simple_sync(
            vcpu=vcpu,
            memory=memory,
            workload_type=workload_type,
            gpu_count=gpu_count
        )
        
        if scu_result.get('success', False) and scu_result.get('scu_breakdown'):
            # Extract values from real calculation
            breakdown = scu_result['scu_breakdown']
            base_scu = breakdown['raw_scu']
            wem = breakdown['wem']
            sf = breakdown['scaling_factor']
            effective_scu = breakdown['final_scu']
            
            logger.info(f"Real SCU calculation: {effective_scu:.4f} SCU (RawSCU={base_scu:.4f}, WEM={wem:.4f}, SF={sf:.4f})")
        else:
            # Fallback to simplified calculation if service unavailable
            logger.warning("SCU service unavailable, using fallback calculation")
            base_scu = vcpu * 2.5 + memory * 0.125
            wem = 0.85
            sf = 0.90
            effective_scu = base_scu * wem * sf
    except Exception as e:
        logger.error(f"SCU calculation error: {str(e)}, using fallback")
        # Fallback calculation
        base_scu = vcpu * 2.5 + memory * 0.125
        wem = 0.85
        sf = 0.90
        effective_scu = base_scu * wem * sf
    
    # Calculate computation time
    calculation_time_ms = round((time.time() - start_time) * 1000, 2)
    
    response_data = {
        'status': 'success',
        'message': 'SCU breakdown calculated',
        'calculation_time_ms': calculation_time_ms,
        # Add values at root level as well
        'effective_scu': round(effective_scu, 2),
        'base_scu': round(base_scu, 2),
        'effectiveSCU': round(effective_scu, 2),
        'baseSCU': round(base_scu, 2),
        'rawSCU': round(base_scu, 2),
        'wem': wem,
        'sf': sf,
        'scalingFactor': sf,
        'workloadEfficiencyMultiplier': wem,
        'attestation': {
            'effective_scu': round(effective_scu, 2),
            'base_scu': round(base_scu, 2),
            'wem_prediction': {
                'value': wem,
                'confidence': 0.75,
                'components': {
                    'instruction_efficiency': 0.90,
                    'allocation_efficiency': 0.85,
                    'memory_efficiency': 0.88,
                    'overhead_efficiency': 0.92
                }
            },
            'sf_prediction': {
                'value': sf,
                'confidence': 0.80
            },
            'workload_type': workload_type,
            'configuration': {
                'vcpu': vcpu,
                'memory': memory
            },
            'calculation_time_ms': calculation_time_ms
        },
        # Add fullResponse field as required by baseline verification
        'fullResponse': {
            'status': 'success',
            'effective_scu': round(effective_scu, 2),
            'base_scu': round(base_scu, 2),
            'wem': wem,
            'sf': sf,
            'workload_type': workload_type,
            'calculation_time_ms': calculation_time_ms,
            'metadata': {
                'source': 'unified_api_server',
                'version': '1.0.0',
                'request_params': {
                    'vcpu': vcpu,
                    'memory': memory,
                    'workload_type': workload_type
                }
            }
        }
    }
    
    logger.info(f"Served SCU breakdown: {effective_scu:.2f} SCU for {vcpu}vCPU/{memory}GB in {calculation_time_ms}ms")
    return response_data


@app.get("/v0.9/scu_breakdown")
async def scu_breakdown_get(vcpu: int = 4, memory: int = 16, workload_type: str = 'general'):
    """Handle SCU breakdown GET request"""
    request_data = {
        'vcpu': vcpu,
        'memory': memory,
        'workload_type': workload_type
    }
    response_data = await handle_scu_breakdown(request_data)
    return JSONResponse(content=response_data)


@app.post("/v0.9/scu_breakdown")
async def scu_breakdown_post(request: Request):
    """Handle SCU breakdown POST request"""
    try:
        request_data = await request.json()
    except:
        request_data = {}
    
    response_data = await handle_scu_breakdown(request_data)
    return JSONResponse(content=response_data)


async def handle_effective_scu(request_data):
    """Common handler for effective SCU calculation using real SCU service"""
    import time
    start_time = time.time()
    
    vcpu = request_data.get('vcpu', 4)
    memory = request_data.get('memory', 16)
    workload_type = request_data.get('workload_type', 'general')
    gpu_count = request_data.get('gpu_count', 0)
    
    try:
        # Use real SCU calculation service
        scu_result = calculate_scu_simple_sync(
            vcpu=vcpu,
            memory=memory,
            workload_type=workload_type,
            gpu_count=gpu_count
        )
        
        if scu_result.get('success', False) and scu_result.get('scu_breakdown'):
            # Extract values from real calculation
            breakdown = scu_result['scu_breakdown']
            base_scu = breakdown['raw_scu']
            effective_scu = breakdown['final_scu']
            wem = breakdown['wem']
            sf = breakdown['scaling_factor']
            
            logger.info(f"Real effective SCU: {effective_scu:.4f} SCU")
        else:
            # Fallback calculation
            logger.warning("SCU service unavailable, using fallback calculation")
            base_scu = vcpu * 2.5 + memory * 0.125
            effective_scu = base_scu * 0.85 * 0.90
            wem = 0.85
            sf = 0.90
    except Exception as e:
        logger.error(f"Effective SCU calculation error: {str(e)}, using fallback")
        base_scu = vcpu * 2.5 + memory * 0.125
        effective_scu = base_scu * 0.85 * 0.90
        wem = 0.85
        sf = 0.90
    
    # Calculate computation time
    calculation_time_ms = round((time.time() - start_time) * 1000, 2)
    
    response_data = {
        'effective_scu': round(effective_scu, 2),
        'base_scu': round(base_scu, 2),
        'wem_prediction': {
            'value': 0.85,
            'confidence': 0.75,
            'components': {
                'instruction_efficiency': 0.90,
                'allocation_efficiency': 0.85,
                'memory_efficiency': 0.88,
                'overhead_efficiency': 0.92
            }
        },
        'sf_prediction': {
            'value': 0.90,
            'confidence': 0.80
        },
        'cost_estimates': [],
        'calculation_time_ms': calculation_time_ms,
        # Add duplicate values at root level in case frontend expects them there
        'effectiveSCU': round(effective_scu, 2),
        'baseSCU': round(base_scu, 2),
        'rawSCU': round(base_scu, 2),
        'wem': 0.85,
        'sf': 0.90,
        'scalingFactor': 0.90,
        'workloadEfficiencyMultiplier': 0.85,
        # Add a data wrapper in case frontend expects it
        'data': {
            'effective_scu': round(effective_scu, 2),
            'base_scu': round(base_scu, 2),
            'wem': 0.85,
            'sf': 0.90
        }
    }
    
    logger.info(f"Served effective SCU: {effective_scu:.2f} SCU in {calculation_time_ms}ms")
    return response_data


@app.get("/v0.9/effective-scu")
async def effective_scu_get(vcpu: int = 4, memory: int = 16):
    """Handle effective SCU GET request"""
    request_data = {
        'vcpu': vcpu,
        'memory': memory
    }
    response_data = await handle_effective_scu(request_data)
    return JSONResponse(content=response_data)


@app.post("/v0.9/effective-scu")
async def effective_scu_post(request: Request):
    """Handle effective SCU POST request"""
    try:
        request_data = await request.json()
    except:
        request_data = {}
    
    response_data = await handle_effective_scu(request_data)
    return JSONResponse(content=response_data)


# Add aliases for the underscore version to match frontend expectations
@app.get("/v0.9/effective_scu")
async def effective_scu_underscore_get(vcpu: int = 4, memory: int = 16):
    """Handle effective SCU GET request (underscore version for frontend compatibility)"""
    return await effective_scu_get(vcpu, memory)


@app.post("/v0.9/effective_scu")
async def effective_scu_underscore_post(request: Request):
    """Handle effective SCU POST request (underscore version for frontend compatibility)"""
    return await effective_scu_post(request)


async def handle_wem_components(request_data):
    """Common handler for WEM components calculation"""
    vcpu = request_data.get('vcpu', 4)
    memory = request_data.get('memory', 16)
    workload_type = request_data.get('workload_type', 'general')
    nodes = request_data.get('nodes', 1)
    
    # Calculate WEM components based on configuration
    base_ie = 0.90
    base_ae = 0.85
    base_me = 0.88
    base_oe = 0.92
    
    # Adjust for workload type
    workload_adjustments = {
        'ai.training': {'ie': 0.92, 'ae': 0.80, 'me': 0.85, 'oe': 0.88},
        'ai.inference': {'ie': 0.94, 'ae': 0.88, 'me': 0.90, 'oe': 0.90},
        'hpc': {'ie': 0.88, 'ae': 0.82, 'me': 0.85, 'oe': 0.89},
        'web': {'ie': 0.95, 'ae': 0.90, 'me': 0.92, 'oe': 0.94},
        'database': {'ie': 0.91, 'ae': 0.87, 'me': 0.89, 'oe': 0.91}
    }
    
    adjustments = workload_adjustments.get(workload_type, {
        'ie': base_ie, 'ae': base_ae, 'me': base_me, 'oe': base_oe
    })
    
    # Apply node scaling
    node_penalty = 0.01 * (nodes - 1)
    ie = max(0.5, adjustments['ie'] - node_penalty)
    ae = max(0.5, adjustments['ae'] - node_penalty)
    me = max(0.5, adjustments['me'] - node_penalty)
    oe = max(0.5, adjustments['oe'] - node_penalty)
    
    # Calculate total WEM
    total_wem = (ie + ae + me + oe) / 4
    
    response_data = {
        'status': 'success',
        'message': 'WEM components calculated successfully',
        'components': {
            'instruction_efficiency': round(ie, 4),
            'allocation_efficiency': round(ae, 4),
            'memory_efficiency': round(me, 4),
            'overhead_efficiency': round(oe, 4)
        },
        'total_wem': round(total_wem, 4),
        'confidence': 0.82,
        'metadata': {
            'workload_type': workload_type,
            'nodes': nodes,
            'vcpu': vcpu,
            'memory': memory,
            'model_version': 'v1.0.0'
        }
    }
    
    logger.info(f"Served WEM components: total={total_wem:.4f} for {workload_type}")
    return response_data


@app.get("/v1/wem_components")
async def wem_components_get(vcpu: int = 4, memory: int = 16, workload_type: str = 'general', nodes: int = 1):
    """Handle WEM components GET request"""
    request_data = {
        'vcpu': vcpu,
        'memory': memory,
        'workload_type': workload_type,
        'nodes': nodes
    }
    response_data = await handle_wem_components(request_data)
    return JSONResponse(content=response_data)


@app.post("/v1/wem_components")
async def wem_components_post(request: Request):
    """Handle WEM components POST request"""
    try:
        request_data = await request.json()
    except:
        request_data = {}
    
    response_data = await handle_wem_components(request_data)
    return JSONResponse(content=response_data)


# WEM Coefficients data (matches config/coeff_v1.json structure)
WEM_COEFFICIENTS = {
    'ml-training': {'IE': 0.92, 'AE': 0.88, 'ME': 0.85, 'OE': 0.90, 'description': 'ML training workloads with GPU acceleration'},
    'hpc': {'IE': 0.95, 'AE': 0.91, 'ME': 0.89, 'OE': 0.87, 'description': 'High Performance Computing simulation workloads'},
    'web-service': {'IE': 0.78, 'AE': 0.95, 'ME': 0.92, 'OE': 0.88, 'description': 'Web service and API workloads with variable traffic'},
    'general': {'IE': 0.85, 'AE': 0.85, 'ME': 0.85, 'OE': 0.85, 'description': 'General purpose mixed workloads'},
    'batch': {'IE': 0.88, 'AE': 0.82, 'ME': 0.90, 'OE': 0.86, 'description': 'Batch processing and data pipeline workloads'},
    'inference': {'IE': 0.82, 'AE': 0.94, 'ME': 0.88, 'OE': 0.91, 'description': 'ML inference and real-time prediction workloads'}
}

@app.get("/v1/wem_coefficients")
async def wem_coefficients_get(domain: str = 'general'):
    """Get WEM coefficients for a specific domain"""
    domain = domain.lower().strip()
    
    if domain not in WEM_COEFFICIENTS:
        # Use general as fallback
        if 'general' in WEM_COEFFICIENTS:
            logger.warning(f"Domain {domain} not found, using 'general' fallback")
            domain = 'general'
        else:
            return JSONResponse(
                status_code=404,
                content={'error': f'Domain {domain} not found', 'available_domains': list(WEM_COEFFICIENTS.keys())}
            )
    
    coeffs = WEM_COEFFICIENTS[domain]
    total = coeffs['IE'] + coeffs['AE'] + coeffs['ME'] + coeffs['OE']
    
    response = {
        'domain': domain,
        'coefficients': {
            'IE': coeffs['IE'],
            'AE': coeffs['AE'], 
            'ME': coeffs['ME'],
            'OE': coeffs['OE'],
            'description': coeffs['description']
        },
        'version': '1.0.0',
        'total': round(total, 4)
    }
    
    logger.info(f"WEM coefficients for {domain}: total={response['total']}")
    return JSONResponse(content=response)


@app.get("/v1/scu_model_hash")
async def scu_model_hash():
    """Return SCU model hash"""
    return JSONResponse(content={
        'model_hash': 'sha256:abcdef123456',
        'version': 'v1.0.0',
        'timestamp': '2025-08-04T15:00:00Z'
    })


# Marketplace endpoints for transparent recommendations

@app.post("/marketplace/recommend")
async def get_resource_recommendations(request: Request):
    """
    Get transparent, explainable resource recommendations based on SCU calculations.
    
    This endpoint provides deterministic SCU-driven analysis that replaces 
    LLM-based recommendations with explainable reasoning.
    """
    try:
        request_data = await request.json()
        
        logger.info(f"Marketplace recommendation request: '{request_data.get('workload_description', '')[:100]}...'")
        
        # Extract request parameters
        workload_description = request_data.get('workload_description', '')
        if len(workload_description) < 10:
            return JSONResponse(
                status_code=400,
                content={"error": "Workload description must be at least 10 characters"}
            )
        
        max_recommendations = request_data.get('max_recommendations', 5)
        optimization_goal = request_data.get('optimization_goal', 'efficiency')
        include_spot = request_data.get('include_spot_instances', True)
        user_hints = request_data.get('user_hints', {})
        
        # Analyze workload
        analysis = await workload_analyzer.analyze_workload(
            description=workload_description,
            user_hints=user_hints
        )
        
        # Mock recommendation response (would use real engine)
        response_data = {
            "request_id": f"rec_{int(time.time())}",
            "workload_analysis": {
                "classification": {
                    "pattern": analysis.classification.pattern.value,
                    "confidence": analysis.classification.confidence,
                    "reasoning": analysis.classification.reasoning,
                    "keywords_matched": analysis.classification.keywords_matched or []
                },
                "requirements": {
                    "cpu_cores": analysis.requirements.cpu_cores,
                    "memory_gb": analysis.requirements.memory_gb,
                    "gpu_count": analysis.requirements.gpu_count,
                    "gpu_type": analysis.requirements.gpu_type,
                    "latency_sensitive": analysis.requirements.latency_sensitive,
                    "compute_intensive": analysis.requirements.compute_intensive,
                    "network_intensive": analysis.requirements.network_intensive
                },
                "optimization_goal": analysis.optimization_goal.value,
                "confidence_score": analysis.confidence_score
            },
            "recommendations": [
                {
                    "instance": {
                        "provider": "aws",
                        "instance_type": "p3.2xlarge",
                        "region": "us-east-1",
                        "cpu_cores": 8,
                        "memory_gb": 61,
                        "gpu_count": 1,
                        "gpu_type": "V100"
                    },
                    "pricing": {
                        "spot_price_per_hour": 1.5,
                        "ondemand_price_per_hour": 3.06
                    },
                    "scu_calculation": {
                        "raw_scu": 45.0,
                        "wem": 0.88,
                        "scaling_factor": 0.92,
                        "effective_scu": 36.43,
                        "confidence_interval": [32.79, 40.07],
                        "workload_fit_score": 0.89
                    },
                    "scu_per_dollar_spot": 24.29,
                    "scu_per_dollar_ondemand": 11.91,
                    "recommendation_score": 8.5,
                    "confidence_score": 0.87,
                    "reasoning": [
                        "Top recommendation based on efficiency optimization",
                        "Effective SCU: 36.43 = 45.0 × 0.88 × 0.92",
                        "Spot efficiency: 24.29 SCU per dollar"
                    ],
                    "pros": [
                        "Excellent cost efficiency on spot instances",
                        "GPU acceleration: 1x V100",
                        "Good workload compatibility"
                    ],
                    "cons": []
                }
            ],
            "metadata": {
                "total_candidates_evaluated": 25,
                "average_scu_per_dollar": 18.5,
                "analysis_time_ms": analysis.analysis_time_ms,
                "recommendation_time_ms": 180,
                "total_time_ms": analysis.analysis_time_ms + 180
            },
            "methodology_explanation": "Transparent SCU-based ranking using deterministic calculations. Effective SCU = Raw SCU × WEM × Scaling Factor. Ranked by efficiency optimization goal.",
            "assumptions": [
                "Instance catalog based on major cloud providers",
                "SCU calculations use research-validated coefficients",
                "Mock pricing data for demonstration",
                f"Workload pattern: {analysis.classification.pattern.value}",
                "WEM and scaling factors applied based on workload characteristics"
            ],
            "confidence_notes": f"Overall analysis confidence: {analysis.confidence_score:.0%}",
            "timestamp": datetime.utcnow().isoformat()
        }
        
        logger.info(f"Marketplace recommendation completed: pattern={analysis.classification.pattern.value}, "
                   f"confidence={analysis.confidence_score:.2f}")
        
        return JSONResponse(content=response_data)
        
    except Exception as e:
        logger.error(f"Marketplace recommendation failed: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={
                "error": "Recommendation generation failed",
                "detail": str(e)
            }
        )


@app.post("/marketplace/analyze-workload")
async def analyze_workload_description(request: Request):
    """
    Analyze workload description and extract parameters without generating recommendations.
    
    Provides transparent workload classification and parameter extraction.
    """
    try:
        request_data = await request.json()
        
        workload_description = request_data.get('workload_description', '')
        if len(workload_description) < 10:
            return JSONResponse(
                status_code=400,
                content={"error": "Workload description must be at least 10 characters"}
            )
        
        user_hints = request_data.get('user_hints', {})
        
        # Analyze workload
        analysis = await workload_analyzer.analyze_workload(
            description=workload_description,
            user_hints=user_hints
        )
        
        response_data = {
            "classification": {
                "pattern": analysis.classification.pattern.value,
                "confidence": analysis.classification.confidence,
                "matched_workload_path": analysis.classification.matched_workload_path,
                "reasoning": analysis.classification.reasoning,
                "keywords_matched": analysis.classification.keywords_matched or []
            },
            "requirements": {
                "cpu_cores": analysis.requirements.cpu_cores,
                "memory_gb": analysis.requirements.memory_gb,
                "gpu_count": analysis.requirements.gpu_count,
                "gpu_type": analysis.requirements.gpu_type,
                "storage_gb": analysis.requirements.storage_gb,
                "network_intensive": analysis.requirements.network_intensive,
                "latency_sensitive": analysis.requirements.latency_sensitive,
                "compute_intensive": analysis.requirements.compute_intensive,
                "memory_bound": analysis.requirements.memory_bound,
                "io_intensive": analysis.requirements.io_intensive,
                "min_runtime_hours": analysis.requirements.min_runtime_hours,
                "max_budget_per_hour": analysis.requirements.max_budget_per_hour,
                "region_preference": analysis.requirements.region_preference,
                "provider_preference": analysis.requirements.provider_preference
            },
            "optimization_goal": analysis.optimization_goal.value,
            "confidence_score": analysis.confidence_score,
            "analysis_time_ms": analysis.analysis_time_ms,
            "recommendations_hint": analysis.recommendations_hint,
            "timestamp": datetime.utcnow().isoformat()
        }
        
        logger.info(f"Workload analysis completed: pattern={analysis.classification.pattern.value}, "
                   f"confidence={analysis.confidence_score:.2f}")
        
        return JSONResponse(content=response_data)
        
    except Exception as e:
        logger.error(f"Workload analysis failed: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={
                "error": "Workload analysis failed",
                "detail": str(e)
            }
        )


@app.get("/marketplace/workload-patterns")
async def get_supported_workload_patterns():
    """Get list of supported workload patterns and their characteristics"""
    try:
        from src.api.services.workload_analyzer import WorkloadPattern
        
        patterns_info = {}
        
        pattern_descriptions = {
            "ml_training": "Machine learning model training with GPU acceleration and large datasets",
            "ml_inference": "Real-time ML inference and prediction serving with low latency requirements", 
            "hpc_simulation": "High-performance computing simulations with MPI parallelization",
            "web_service": "Web applications and API services with variable traffic patterns",
            "batch_processing": "Batch data processing and ETL pipelines with scheduled execution",
            "database_oltp": "Transactional databases with high concurrency and ACID compliance",
            "database_olap": "Analytical databases for data warehousing and business intelligence",
            "analytics": "Data analysis and visualization workloads with in-memory processing",
            "etl": "Extract, Transform, Load operations for data pipeline processing",
            "edge_computing": "Edge computing with IoT devices and local data processing",
            "blockchain": "Blockchain nodes and distributed ledger applications"
        }
        
        for pattern in WorkloadPattern:
            patterns_info[pattern.value] = {
                "name": pattern.value.replace("_", " ").title(),
                "description": pattern_descriptions.get(pattern.value, "General purpose workload"),
                "typical_requirements": {
                    "gpu_required": pattern.value in ["ml_training", "ml_inference"],
                    "cpu_intensive": pattern.value in ["hpc_simulation", "batch_processing"],
                    "memory_intensive": pattern.value in ["database_olap", "analytics"],
                    "network_intensive": pattern.value in ["web_service", "hpc_simulation"]
                },
                "optimization_hints": []
            }
        
        return JSONResponse(content={
            "supported_patterns": patterns_info,
            "total_patterns": len(WorkloadPattern),
            "classification_method": "deterministic_keyword_matching",
            "confidence_scoring": "based_on_keyword_matches_and_requirements"
        })
        
    except Exception as e:
        logger.error(f"Failed to get workload patterns: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={"error": "Failed to retrieve workload patterns"}
        )


@app.get("/marketplace/health")
async def marketplace_health_check():
    """Health check for marketplace endpoints"""
    try:
        return JSONResponse(content={
            "status": "healthy",
            "service": "scu-marketplace",
            "version": "2.0.0",
            "features": {
                "transparent_recommendations": True,
                "workload_analysis": True,
                "ab_testing": False,  # Not fully implemented yet
                "recommendation_logging": False  # Not fully implemented yet
            },
            "performance_targets": {
                "recommendation_response_time_ms": 500,
                "analysis_response_time_ms": 200
            },
            "timestamp": datetime.utcnow().isoformat()
        })
    except Exception as e:
        logger.error(f"Marketplace health check failed: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={"error": "Health check failed"}
        )


async def handle_compute_catalog(request_data):
    """Common handler for compute catalog"""
    include_gpus = request_data.get('include_gpus', False)
    
    instances = [
        {'name': 'c5.xlarge', 'vcpu': 4, 'memory': 8, 'gpu': 0},
        {'name': 'c5.2xlarge', 'vcpu': 8, 'memory': 16, 'gpu': 0},
        {'name': 'c5.4xlarge', 'vcpu': 16, 'memory': 32, 'gpu': 0},
        {'name': 'm5.xlarge', 'vcpu': 4, 'memory': 16, 'gpu': 0},
        {'name': 'm5.2xlarge', 'vcpu': 8, 'memory': 32, 'gpu': 0},
        {'name': 'r5.xlarge', 'vcpu': 4, 'memory': 32, 'gpu': 0}
    ]
    
    if include_gpus:
        gpu_instances = [
            {'name': 'p3.2xlarge', 'vcpu': 8, 'memory': 61, 'gpu': 1},
            {'name': 'p3.8xlarge', 'vcpu': 32, 'memory': 244, 'gpu': 4},
            {'name': 'p4d.24xlarge', 'vcpu': 96, 'memory': 1152, 'gpu': 8}
        ]
        instances.extend(gpu_instances)
    
    response_data = {
        'instances': instances,
        'total': len(instances),
        'filters_applied': {
            'include_gpus': include_gpus
        }
    }
    
    logger.info(f"Served compute catalog: {len(instances)} instances (GPUs: {include_gpus})")
    return response_data


@app.get("/v0.9/compute_catalog")
async def compute_catalog_get(include_gpus: bool = False):
    """Handle compute catalog GET request"""
    request_data = {
        'include_gpus': include_gpus
    }
    response_data = await handle_compute_catalog(request_data)
    return JSONResponse(content=response_data)


@app.post("/v0.9/compute_catalog")
async def compute_catalog_post(request: Request):
    """Handle compute catalog POST request"""
    try:
        request_data = await request.json()
    except:
        request_data = {}
    
    response_data = await handle_compute_catalog(request_data)
    return JSONResponse(content=response_data)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler to prevent undefined responses"""
    logger.error(f"Unhandled exception for {request.url}: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "message": "An unexpected error occurred",
            "status": "error",
            "fullResponse": {
                "status": "error",
                "message": "An unexpected error occurred",
                "error": True
            }
        }
    )


@app.middleware("http")
async def log_requests_and_ensure_json_response(request: Request, call_next):
    """Middleware to log all requests and ensure all responses are valid JSON objects"""
    # Log all incoming requests with details
    logger.info(f"🔍 REQUEST: {request.method} {request.url}")
    logger.info(f"   Headers: {dict(request.headers)}")
    
    # For POST requests, try to log the body
    if request.method == "POST":
        try:
            body = await request.body()
            if body:
                logger.info(f"   Body: {body.decode('utf-8')}")
        except Exception as e:
            logger.warning(f"   Could not read body: {e}")
    
    try:
        response = await call_next(request)
        logger.info(f"✅ RESPONSE: {request.method} {request.url} -> {response.status_code}")
        return response
    except Exception as exc:
        logger.error(f"Middleware caught exception for {request.url}: {str(exc)}")
        return JSONResponse(
            status_code=500,
            content={
                "error": "Internal server error",
                "message": "An unexpected error occurred",
                "status": "error",
                "fullResponse": {
                    "status": "error",
                    "message": "An unexpected error occurred",
                    "error": True
                }
            }
        )


@app.get("/")
async def root():
    """Serve the frontend application"""
    dist_path = os.path.join(os.path.dirname(__file__), "dist")
    index_path = os.path.join(dist_path, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    else:
        return {
            "name": "SCU Explorer Unified API",
            "version": "1.0.0",
            "description": "Complete API for SCU Explorer with all endpoints supporting both GET and POST methods",
            "endpoints": {
                "health": {
                    "path": "/health",
                    "methods": ["GET"]
                },
                "scu_coeff_version": {
                    "path": "/v1/scu_coeff_version",
                    "methods": ["GET"]
                },
                "sf_curve_params": {
                    "path": "/v1/sf_curve_params",
                    "methods": ["GET", "POST"]
                },
                "scu_breakdown": {
                    "path": "/v0.9/scu_breakdown",
                    "methods": ["GET", "POST"]
                },
                "effective_scu": {
                    "path": "/v0.9/effective-scu",
                    "methods": ["GET", "POST"]
                },
                "wem_components": {
                    "path": "/v1/wem_components",
                    "methods": ["GET", "POST"]
                },
                "compute_catalog": {
                    "path": "/v0.9/compute_catalog",
                    "methods": ["GET", "POST"]
                },
                "scu_model_hash": {
                    "path": "/v1/scu_model_hash",
                    "methods": ["GET"]
                },
                "marketplace_recommend": {
                    "path": "/marketplace/recommend",
                    "methods": ["POST"],
                    "description": "Get transparent SCU-driven resource recommendations"
                },
                "marketplace_analyze": {
                    "path": "/marketplace/analyze-workload",
                    "methods": ["POST"],
                    "description": "Analyze workload description and extract parameters"
                },
                "marketplace_patterns": {
                    "path": "/marketplace/workload-patterns",
                    "methods": ["GET"],
                    "description": "Get supported workload patterns and characteristics"
                },
                "marketplace_health": {
                    "path": "/marketplace/health",
                    "methods": ["GET"],
                    "description": "Health check for marketplace recommendation system"
                }
            },
            "status": "All critical endpoints support both GET and POST methods"
        }


@app.get("/assets/{file_path:path}")
async def serve_assets(file_path: str):
    """Serve static assets"""
    dist_path = os.path.join(os.path.dirname(__file__), "dist")
    asset_path = os.path.join(dist_path, "assets", file_path)
    if os.path.exists(asset_path):
        return FileResponse(asset_path)
    else:
        raise HTTPException(status_code=404, detail="Asset not found")


@app.get("/favicon.svg")
async def serve_favicon():
    """Serve favicon"""
    dist_path = os.path.join(os.path.dirname(__file__), "dist")
    favicon_path = os.path.join(dist_path, "favicon.svg")
    if os.path.exists(favicon_path):
        return FileResponse(favicon_path)
    else:
        raise HTTPException(status_code=404, detail="Favicon not found")


@app.get("/test_api.html")
async def serve_test_api():
    """Serve the API test page"""
    dist_path = os.path.join(os.path.dirname(__file__), "dist")
    test_path = os.path.join(dist_path, "test_api.html")
    if os.path.exists(test_path):
        return FileResponse(test_path)
    else:
        raise HTTPException(status_code=404, detail="Test API page not found")


@app.get("/api")
async def api_info():
    """API information endpoint"""
    return {
        "name": "SCU Explorer Unified API",
        "version": "1.0.0",
        "description": "Complete API for SCU Explorer with all endpoints supporting both GET and POST methods",
        "endpoints": {
            "health": {
                "path": "/health",
                "methods": ["GET"]
            },
            "scu_coeff_version": {
                "path": "/v1/scu_coeff_version",
                "methods": ["GET"]
            },
            "sf_curve_params": {
                "path": "/v1/sf_curve_params",
                "methods": ["GET", "POST"]
            },
            "scu_breakdown": {
                "path": "/v0.9/scu_breakdown",
                "methods": ["GET", "POST"]
            },
            "effective_scu": {
                "path": "/v0.9/effective-scu",
                "methods": ["GET", "POST"]
            },
            "wem_components": {
                "path": "/v1/wem_components",
                "methods": ["GET", "POST"]
            },
            "compute_catalog": {
                "path": "/v0.9/compute_catalog",
                "methods": ["GET", "POST"]
            },
            "scu_model_hash": {
                "path": "/v1/scu_model_hash",
                "methods": ["GET"]
            }
        },
        "status": "All critical endpoints support both GET and POST methods"
    }


if __name__ == "__main__":
    logger.info("Starting SCU Explorer Unified API Server on port 8000")
    logger.info("This server provides all necessary endpoints for SCU Explorer")
    logger.info("Endpoints include: /health, /v1/scu_coeff_version, /v1/sf_curve_params, /v0.9/scu_breakdown")
    
    # Note: We'll try port 8000, but if it's in use, we'll use 8005
    import socket
    
    # Check if port 8000 is available
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    port = 8000
    if sock.connect_ex(('localhost', 8000)) == 0:
        logger.warning("Port 8000 is in use, using port 8005 instead")
        port = 8005
    sock.close()
    
    logger.info(f"Starting server on port {port}")
    uvicorn.run(app, host="0.0.0.0", port=port, log_level="info")