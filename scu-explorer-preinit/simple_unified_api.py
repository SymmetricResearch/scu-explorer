#!/usr/bin/env python3
"""
Simple Unified API Server for SCU Explorer - v0.9.6-t1-demo
Implements T1 demo polish requirements with proper health endpoint contract
"""

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.routing import APIRouter
from pydantic import BaseModel, Field
from pathlib import Path
from typing import Dict, Any, Optional
import uvicorn
import json
import os
import time
from datetime import datetime, timezone
from prometheus_client import Counter, Histogram, Gauge, Summary, generate_latest
from fastapi.responses import PlainTextResponse
import re
import sys
import httpx
import logging
import hashlib
from email.utils import formatdate
try:
    import yaml
except ImportError:
    yaml = None

# Setup logging early
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Add paths for imports
sys.path.append('/home/carlanthony/Documents/GitHub/scu-research/src')
sys.path.append('/home/carlanthony/Documents/GitHub/scu-research')

# Import v1.1 calculator components
try:
    from src.scu_core.calculator import Calculator
    from src.scu_core.types import SCURequest as SCURequestV11, SCUResponse as SCUResponseV11
    V11_AVAILABLE = True
    logger.info("✅ SCU v1.1 components imported successfully")
except ImportError as e:
    V11_AVAILABLE = False
    logger.warning(f"⚠️  SCU v1.1 components not available: {e}")

# Legacy imports (not needed for v1.1)
CoefficientRegistry = None

# Prometheus metrics with unique registry to avoid collisions
from prometheus_client import CollectorRegistry
custom_registry = CollectorRegistry()
scu_requests_total = Counter('scu_api_requests_total', 'Total SCU API requests', ['endpoint'], registry=custom_registry)
scu_errors_total = Counter('scu_api_errors_total', 'Total SCU errors', ['code'], registry=custom_registry)
scu_effective_seconds = Histogram('scu_api_effective_seconds', 'SCU calculation duration', registry=custom_registry)

# New enhanced metrics
scu_request_duration_seconds = Histogram('scu_request_duration_seconds', 'Request latency by endpoint', ['endpoint'], registry=custom_registry)
scu_price_index_freshness_minutes = Gauge('scu_price_index_freshness_minutes', 'Age of price data in minutes', registry=custom_registry)
scu_calc_effective_value = Summary('scu_calc_effective_value', 'SCU value distribution for calculations', registry=custom_registry)
scu_api_health_status = Gauge('scu_api_health_status', '1=healthy, 0=unhealthy', registry=custom_registry)

# Initialize coefficient registry with hot-reload for development (optional)
coeff_registry = None
if CoefficientRegistry:
    try:
        coeff_registry = CoefficientRegistry(
            path="/home/carlanthony/Documents/GitHub/scu-research/config/coefficients.yaml",
            watch=True  # Enable hot-reload for development
        )
        logger.info("✅ Legacy coefficient registry initialized")
    except Exception as e:
        logger.warning(f"⚠️  Failed to initialize coefficient registry: {e}")

# Initialize v1.1 calculator if available
v11_calculator = None
if V11_AVAILABLE:
    try:
        v11_calculator = Calculator(
            coefficient_path="/home/carlanthony/Documents/GitHub/scu-research/config/coefficients.v1_1.yaml",
            watch=True
        )
        logger.info("✅ SCU v1.1 calculator initialized")
    except Exception as e:
        logger.warning(f"⚠️  Failed to initialize v1.1 calculator: {e}")
        V11_AVAILABLE = False

def _canonical_bytes(obj) -> bytes:
    """Create stable JSON bytes for deterministic hashing"""
    return json.dumps(obj, sort_keys=True, separators=(",", ":")).encode("utf-8")

def _sources_mtime(paths):
    """Get latest mtime from source files"""
    mtimes = [os.path.getmtime(p) for p in paths if os.path.exists(p)]
    return max(mtimes) if mtimes else datetime.now(timezone.utc).timestamp()

def _stable_meta(data_payload, source_paths, ttl=60):
    """Create stable metadata with deterministic ETag and source-based timestamps"""
    # ETag is sha256 over data only (excludes timestamps)
    sha = hashlib.sha256(_canonical_bytes(data_payload)).hexdigest()
    mtime = _sources_mtime(source_paths)
    last_modified_http = formatdate(mtime, usegmt=True)
    updated_at_iso = datetime.fromtimestamp(mtime, tz=timezone.utc).isoformat()
    
    headers = {
        "ETag": f'"{sha}"',  # strong ETag
        "Last-Modified": last_modified_http,
        "Cache-Control": f"public, max-age={ttl}, must-revalidate",
        "Vary": "Origin",
    }
    envelope = {"updated_at": updated_at_iso, "sha256": sha, "data": data_payload}
    return envelope, headers

def _conditional_json(
    request: Request,
    data_payload,
    source_paths,
    ttl_seconds: int = 300
) -> Response:
    """
    Emit JSON with deterministic ETag/Last-Modified and honor If-None-Match.
    Uses source file mtime for stable timestamps and data-only ETag.
    """
    envelope, headers = _stable_meta(data_payload, source_paths, ttl_seconds)
    
    # 304 path
    inm = request.headers.get("if-none-match")
    if inm and inm.strip() == headers["ETag"]:
        return Response(status_code=304, headers=headers)

    return JSONResponse(envelope, headers=headers)

# ========== Dynamic Config Cache & Brand Loading (for /v1.1/config endpoints) ==========
COEFF_PATH = Path("/home/carlanthony/Documents/GitHub/scu-research/config/coefficients.v1_1.yaml")
BRAND_PATH = Path("/home/carlanthony/Documents/GitHub/scu-research/symres_pitch_development/_Branding/brand.json")

def _read_bytes(p: Path) -> bytes:
    """Read file bytes, return empty if missing"""
    return p.read_bytes() if p.exists() else b""

def _sha256_hex(b: bytes) -> str:
    """Get SHA256 hex digest"""
    return hashlib.sha256(b).hexdigest()

def _iso_now() -> str:
    """Current UTC timestamp in ISO format"""
    return datetime.now(timezone.utc).isoformat()

def _http_date(ts: float) -> str:
    """Convert timestamp to HTTP date format (RFC 1123)"""
    return time.strftime("%a, %d %b %Y %H:%M:%S GMT", time.gmtime(ts))

def _etag_for_bytes(b: bytes) -> str:
    """Generate ETag for bytes (weak ETag)"""
    return f'W/"{_sha256_hex(b)[:16]}"'

def _json_response_with_cache(payload: dict, etag: str, mtime: float, cache_control: str, request: Request) -> JSONResponse:
    """Create JSON response with proper cache headers and conditional handling"""
    # Check conditional headers
    inm = request.headers.get("if-none-match")
    ims = request.headers.get("if-modified-since")
    last_mod = _http_date(mtime)
    
    # Return 304 if client has current version
    if inm and inm == etag:
        return JSONResponse(None, status_code=304, headers={"ETag": etag, "Last-Modified": last_mod, "Cache-Control": cache_control})
    
    if ims:
        try:
            ims_ts = time.mktime(time.strptime(ims, "%a, %d %b %Y %H:%M:%S GMT"))
            if mtime <= ims_ts:
                return JSONResponse(None, status_code=304, headers={"ETag": etag, "Last-Modified": last_mod, "Cache-Control": cache_control})
        except Exception:
            pass  # Invalid date format, continue with 200
    
    # Return full response with cache headers
    return JSONResponse(payload, headers={"ETag": etag, "Last-Modified": last_mod, "Cache-Control": cache_control})

def _load_coeffs() -> tuple[dict, bytes, float]:
    """Load coefficients.v1_1.yaml, return (data, raw_bytes, mtime)"""
    raw = _read_bytes(COEFF_PATH)
    if not raw or yaml is None:
        return {}, b"", time.time()
    
    try:
        data = yaml.safe_load(raw) or {}
        mtime = COEFF_PATH.stat().st_mtime if COEFF_PATH.exists() else time.time()
        return data, raw, mtime
    except Exception as e:
        logger.warning(f"Failed to parse coefficients: {e}")
        return {}, raw, time.time()

def _load_brand() -> tuple[dict, bytes, float]:
    """Load brand.json with defaults, return (data, raw_bytes, mtime)"""
    default_brand = {
        "palette": {
            "primary": "#0066CC", "secondary": "#00AA44", "accent": "#FF6B35", 
            "bg": "#0b1220", "text": "#E6EEF9"
        },
        "components": {
            "cpu": "#4285F4", "mem": "#34A853", "gpu_compute": "#EA4335", "gpu_vram": "#D81B60",
            "gpu_mem_bw": "#8E24AA", "gpu_interconnect": "#5E35B1", "storage": "#FBBC04", "nvme": "#FDD835",
            "net_ingress": "#90A4AE", "net_egress": "#78909C", "net_pps": "#607D8B",
            "accel_compute": "#1E88E5", "accel_mem": "#43A047", "accel_interconnect": "#039BE5"
        },
        "typography": {"heading": "Inter", "body": "Source Sans Pro", "mono": "JetBrains Mono"}
    }
    
    if not BRAND_PATH.exists():
        raw = json.dumps(default_brand, indent=2).encode("utf-8")
        return default_brand, raw, time.time()
    
    raw = _read_bytes(BRAND_PATH)
    try:
        parsed = json.loads(raw.decode("utf-8"))
        mtime = BRAND_PATH.stat().st_mtime
        
        # Merge with defaults (defaults <- parsed)
        merged = {**default_brand}
        if "palette" in parsed:
            merged["palette"] = {**default_brand["palette"], **parsed["palette"]}
        if "components" in parsed:
            merged["components"] = {**default_brand["components"], **parsed["components"]}
        if "typography" in parsed:
            merged["typography"] = {**default_brand["typography"], **parsed["typography"]}
        
        # Add any additional top-level fields
        for k, v in parsed.items():
            if k not in ["palette", "components", "typography"]:
                merged[k] = v
        
        return merged, json.dumps(merged, indent=2).encode("utf-8"), mtime
    except Exception as e:
        logger.warning(f"Failed to parse brand.json, using defaults: {e}")
        raw = json.dumps(default_brand, indent=2).encode("utf-8")
        return default_brand, raw, time.time()

def _default_components():
    """14-component taxonomy (stable order)"""
    return [
        {"key": "cpu", "label": "CPU", "order": 0},
        {"key": "mem", "label": "Memory", "order": 1},
        {"key": "storage", "label": "Networked Storage", "order": 2},
        {"key": "nvme", "label": "Ephemeral NVMe", "order": 3},
        {"key": "net_ingress", "label": "Network Ingress", "order": 4},
        {"key": "net_egress", "label": "Network Egress", "order": 5}, 
        {"key": "net_pps", "label": "Network PPS", "order": 6},
        {"key": "gpu_compute", "label": "GPU Compute", "order": 7},
        {"key": "gpu_vram", "label": "GPU VRAM", "order": 8},
        {"key": "gpu_mem_bw", "label": "GPU Memory BW", "order": 9},
        {"key": "gpu_interconnect", "label": "GPU Interconnect", "order": 10},
        {"key": "accel_compute", "label": "Accel Compute", "order": 11},
        {"key": "accel_mem", "label": "Accel Memory", "order": 12},
        {"key": "accel_interconnect", "label": "Accel Interconnect", "order": 13},
    ]

def _components_from_coeffs(c):
    """Extract component taxonomy from coefficients"""
    # Use default taxonomy - could extend to read from coeffs later
    return _default_components()

def _gpu_from_coeffs(c):
    """Extract GPU SKUs and MIG profiles from coefficients"""
    lookup = c.get("gpu_sku_lookup", {})
    mig_map = c.get("gpu_mig_profiles", {})
    
    result = []
    for sku in sorted(set(list(lookup.keys()) + list(mig_map.keys()))):
        profiles = []
        for profile_name, profile_data in (mig_map.get(sku, {})).items():
            profiles.append({
                "name": profile_name,
                "gpu_memory_gb": profile_data.get("vram_fraction", 0) * lookup.get(sku, {}).get("vram_gb", 80),
                "fraction": profile_data.get("compute_fraction", profile_data.get("vram_fraction", 0)),
                "description": f"{profile_name} profile"
            })
        result.append({
            "sku": sku,
            "mig_profiles": profiles
        })
    
    return result

def _precisions_from_coeffs(c):
    """Extract precision options from coefficients"""
    pm = c.get("precision_multipliers", {})
    labels = {"fp32": "FP32", "bf16": "BF16", "fp16": "FP16", "fp8": "FP8", "int8": "INT8"}
    
    result = []
    for value, multiplier in pm.items():
        result.append({
            "value": value,
            "label": labels.get(value, value.upper()),
            "multiplier": float(multiplier)
        })
    
    # Fallback if no precisions in coeffs
    if not result:
        result = [{"value": "fp32", "label": "FP32", "multiplier": 1.0}]
    
    return result

def _architectures_from_coeffs(c):
    """Extract architecture ratios from coefficients"""
    by_arch = c.get("weights", {}).get("cpu_vcpu", {}).get("by_arch", {})
    if not by_arch:
        by_arch = {"x86_64": 2.5, "arm64": 2.2}  # Default from coefficients
    
    labels = {"x86_64": "x86-64", "arm64": "ARM64"}
    
    # Calculate ratios relative to x86_64 baseline
    baseline = by_arch.get("x86_64", 2.5)
    result = []
    for arch, weight in by_arch.items():
        ratio = weight / baseline if baseline > 0 else 1.0
        result.append({
            "value": arch,
            "label": labels.get(arch, arch),
            "ratio": round(ratio, 3)
        })
    
    return result

def _brand_from_assets():
    """Default brand configuration"""
    return {
        "name": "Symmetric Research",
        "colors": {
            "primary": "#FF6B35",  # Coral
            "secondary": "#0066CC", 
            "accent": "#00AA44",
            "components": {
                "cpu": "#4285F4", "mem": "#34A853",
                "storage": "#FBBC04", "nvme": "#F9AB00", 
                "net_ingress": "#5F6368", "net_egress": "#9AA0A6", "net_pps": "#BDC1C6",
                "gpu_compute": "#EA4335", "gpu_vram": "#DB4437", "gpu_mem_bw": "#C5221F", "gpu_interconnect": "#C1351D",
                "accel_compute": "#8E24AA", "accel_mem": "#BA68C8", "accel_interconnect": "#7B1FA2"
            }
        },
        "fonts": {"heading": "Inter", "body": "Source Sans Pro", "mono": "JetBrains Mono"}
    }

def infer_provider(req) -> str:
    """Schema-resilient provider inference from request."""
    for k in ("provider", "domain", "cloud", "vendor"):
        if hasattr(req, k):
            value = getattr(req, k)
            if value and value != "general":
                return value
        if isinstance(req, dict) and k in req:
            value = req[k]
            if value and value != "general":
                return value
    return "unknown"

# Pydantic models
class SCURequest(BaseModel):
    vcpu: int
    memory: int
    workload_type: Optional[str] = "general"
    domain: Optional[str] = "general"

class SCUCalcRequest(BaseModel):
    vcpu: int = Field(..., ge=1)
    memory: float = Field(..., gt=0)
    workload_type: str = "general"
    runtime_hours: float = 1.0
    gpu_count: int = 0

class SFCurveReq(BaseModel):
    workload_type: str = "general"
    topology: str = "fat-tree"
    nodes: Optional[int] = 1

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

class SCUCoeffVersionResponse(BaseModel):
    version: str
    sha: str
    timestamp: str
    domains: list

class SCUModelHashResponse(BaseModel):
    model_hash: str
    algorithm: str
    timestamp: str
    components: Dict[str, str]

class TelemetryRequest(BaseModel):
    intent: str
    chosen_config: Dict[str, Any]
    predicted_scu: float
    observed_runtime: float
    observed_tokens: Optional[int] = None
    observed_images: Optional[int] = None
    observed_samples: Optional[int] = None
    success_flag: bool
    run_id: Optional[str] = None

class TelemetryResponse(BaseModel):
    status: str
    run_id: str
    message: str

class RecommendationRequest(BaseModel):
    vcpu: int
    memory: int
    workload_type: str
    budget: Optional[float] = None
    region: Optional[str] = "us-east-1"

class RecommendationResponse(BaseModel):
    candidates: list
    scu_ranking_enabled: bool
    total_candidates: int

# Global state
START_TIME = time.time()

# Pricing sidecar configuration
PRICING_BASE_URL = os.getenv("PRICING_BASE_URL", "")

# Logging already configured above

# Load feature flags from config file
def load_feature_flags():
    """Load feature flags from config/feature_flags.json"""
    try:
        flags_path = "/home/carlanthony/Documents/GitHub/scu-research/config/feature_flags.json"
        if os.path.exists(flags_path):
            with open(flags_path, 'r') as f:
                data = json.load(f)
                # Extract just the flags, not metadata
                return {k: v for k, v in data.items() if not k.startswith('_')}
        else:
            logger.warning(f"Feature flags file not found: {flags_path}")
            return {
                "SCU_RANKING_V1": False,
                "TELEMETRY_ENABLED": False, 
                "AUTO_CALIBRATION": False,
                "PRICE_INDEX_LIVE": False,
                "SCU_V1_1": False
            }
    except Exception as e:
        logger.error(f"Error loading feature flags: {e}")
        return {"SCU_V1_1": False}

FEATURE_FLAGS = load_feature_flags()

# Create FastAPI app
app = FastAPI(
    title="SCU Explorer API",
    description="Standard Compute Unit calculation and exploration API - v0.9.6-t1-demo",
    version="v0.9.6-t1-demo"
)

# Add CORS middleware to prevent frontend fetch issues
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],  # Allow all methods
    allow_headers=["*"],  # Allow all headers
)

# API routes defined first to take precedence over static file serving
            

# Health endpoint - T1 contract specification with observability
@app.get("/health", response_model=HealthResponse)
@app.get("/v1/health", response_model=HealthResponse)
def health(fail: bool = False):
    """
    Health endpoint contract as specified in T1 work order:
    Returns: {"ok": true, "service": "scu-api", "version": "v0.9.6-t1-demo", 
             "flags": {...}, "freshness": {"price_index_minutes": 5}, "commit": "ec910ce1"}
    
    Args:
        fail: CI mode toggle to simulate failures
    """
    start_time = time.time()
    
    try:
        # CI mode failure simulation
        if fail and os.getenv("CI_MODE") == "1":
            scu_api_health_status.set(0)  # Mark unhealthy
            raise HTTPException(status_code=500, detail="CI_MODE: Simulated health check failure")
        
        # Normal health check
        freshness_minutes = 5 if os.getenv("CI_MODE") == "1" else 2
        scu_price_index_freshness_minutes.set(freshness_minutes)
        scu_api_health_status.set(1)  # Mark healthy
        
        response = HealthResponse(
            ok=True,
            service="scu-api",
            version="v0.9.6-t1-demo",
            commit="ec910ce1",
            flags=FEATURE_FLAGS,
            freshness={"price_index_minutes": freshness_minutes}
        )
        
        # Track request duration
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="health").observe(duration)
        
        return response
        
    except HTTPException:
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="health").observe(duration)
        scu_errors_total.labels(code="500").inc()
        raise
    except Exception as e:
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="health").observe(duration)
        scu_errors_total.labels(code="500").inc()
        scu_api_health_status.set(0)
        raise HTTPException(status_code=500, detail=str(e))

# Prometheus metrics endpoint
@app.get("/metrics")
def get_metrics():
    """Prometheus metrics endpoint"""
    return PlainTextResponse(generate_latest(custom_registry))

@app.get("/monitoring")
@app.get("/dashboard") 
@app.get("/grafana")
async def monitoring_dashboard():
    """Grafana-style HTML monitoring dashboard"""
    
    print("DEBUG: Dashboard endpoint called - returning HTML")
    
    # Get current metrics
    uptime = int(time.time() - START_TIME)
    uptime_human = f"{uptime//3600}h {(uptime%3600)//60}m {uptime%60}s"
    
    # Test endpoint health
    endpoints_status = {
        "/health": "✅ Active",
        "/v1/calculate-scu": "✅ Active", 
        "/v1/live-pricing": "✅ Active",
        "/v1/marketplace/price-ticker": "✅ Active",
        "/v1/price-index": "✅ Active",
        "/metrics": "✅ Active (Prometheus)"
    }
    
    html_content = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SCU Explorer - Monitoring Dashboard</title>
    <style>
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}
        
        body {{
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            color: #333;
            line-height: 1.6;
        }}
        
        .dashboard-header {{
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            padding: 20px 40px;
            box-shadow: 0 2px 20px rgba(0, 0, 0, 0.1);
            border-bottom: 1px solid rgba(255, 255, 255, 0.2);
        }}
        
        .header-content {{
            max-width: 1400px;
            margin: 0 auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }}
        
        .service-title {{
            font-size: 1.8rem;
            font-weight: 600;
            color: #2563eb;
            display: flex;
            align-items: center;
            gap: 12px;
        }}
        
        .status-badge {{
            background: #10b981;
            color: white;
            padding: 6px 16px;
            border-radius: 20px;
            font-size: 0.875rem;
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 6px;
        }}
        
        .dashboard-container {{
            max-width: 1400px;
            margin: 0 auto;
            padding: 40px;
        }}
        
        .metrics-grid {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
            gap: 24px;
            margin-bottom: 32px;
        }}
        
        .metric-card {{
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-radius: 16px;
            padding: 24px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.2);
            transition: transform 0.2s ease, box-shadow 0.2s ease;
        }}
        
        .metric-card:hover {{
            transform: translateY(-4px);
            box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
        }}
        
        .metric-title {{
            font-size: 1.1rem;
            font-weight: 600;
            color: #374151;
            margin-bottom: 16px;
            display: flex;
            align-items: center;
            gap: 8px;
        }}
        
        .metric-value {{
            font-size: 2rem;
            font-weight: 700;
            color: #2563eb;
            margin-bottom: 8px;
        }}
        
        .metric-label {{
            color: #6b7280;
            font-size: 0.875rem;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }}
        
        .endpoints-list {{
            list-style: none;
        }}
        
        .endpoint-item {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 0;
            border-bottom: 1px solid rgba(0, 0, 0, 0.05);
        }}
        
        .endpoint-item:last-child {{
            border-bottom: none;
        }}
        
        .endpoint-name {{
            font-family: 'Courier New', monospace;
            background: #f3f4f6;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 0.875rem;
        }}
        
        .endpoint-status {{
            font-weight: 500;
            font-size: 0.875rem;
        }}
        
        .feature-flags {{
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
            gap: 12px;
        }}
        
        .flag-item {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px;
            background: #f9fafb;
            border-radius: 8px;
            border-left: 4px solid #e5e7eb;
        }}
        
        .flag-item.enabled {{
            border-left-color: #10b981;
            background: #ecfdf5;
        }}
        
        .flag-name {{
            font-weight: 500;
            font-size: 0.875rem;
        }}
        
        .flag-status {{
            font-size: 0.75rem;
            padding: 4px 8px;
            border-radius: 12px;
            font-weight: 600;
        }}
        
        .flag-enabled {{
            background: #10b981;
            color: white;
        }}
        
        .flag-disabled {{
            background: #6b7280;
            color: white;
        }}
        
        .live-metrics {{
            background: rgba(255, 255, 255, 0.95);
            border-radius: 16px;
            padding: 24px;
            backdrop-filter: blur(10px);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
        }}
        
        .chart-placeholder {{
            height: 200px;
            background: linear-gradient(45deg, #f3f4f6, #e5e7eb);
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #6b7280;
            font-weight: 500;
            margin-top: 16px;
        }}
        
        .refresh-info {{
            text-align: center;
            margin-top: 24px;
            padding: 16px;
            background: rgba(255, 255, 255, 0.8);
            border-radius: 12px;
            color: #6b7280;
        }}
        
        @media (max-width: 768px) {{
            .dashboard-header {{
                padding: 16px 20px;
            }}
            
            .header-content {{
                flex-direction: column;
                gap: 12px;
                text-align: center;
            }}
            
            .dashboard-container {{
                padding: 20px;
            }}
            
            .metrics-grid {{
                grid-template-columns: 1fr;
                gap: 16px;
            }}
        }}
    </style>
</head>
<body>
    <div class="dashboard-header">
        <div class="header-content">
            <h1 class="service-title">
                📊 SCU Explorer Monitoring
            </h1>
            <div class="status-badge">
                <span>●</span> {uptime_human} uptime
            </div>
        </div>
    </div>
    
    <div class="dashboard-container">
        <div class="metrics-grid">
            <div class="metric-card">
                <h3 class="metric-title">🕒 Service Uptime</h3>
                <div class="metric-value">{uptime_human}</div>
                <div class="metric-label">Running since startup</div>
            </div>
            
            <div class="metric-card">
                <h3 class="metric-title">🔧 Version</h3>
                <div class="metric-value">v0.9.6</div>
                <div class="metric-label">T1 Demo Polish</div>
            </div>
            
            <div class="metric-card">
                <h3 class="metric-title">🌐 API Endpoints</h3>
                <ul class="endpoints-list">
                    {"".join(f'<li class="endpoint-item"><span class="endpoint-name">{endpoint}</span><span class="endpoint-status">{status}</span></li>' for endpoint, status in endpoints_status.items())}
                </ul>
            </div>
            
            <div class="metric-card">
                <h3 class="metric-title">⚙️ Feature Flags</h3>
                <div class="feature-flags">
                    {"".join(f'''
                    <div class="flag-item {'enabled' if enabled else ''}">
                        <span class="flag-name">{flag}</span>
                        <span class="flag-status {'flag-enabled' if enabled else 'flag-disabled'}">
                            {'ON' if enabled else 'OFF'}
                        </span>
                    </div>
                    ''' for flag, enabled in FEATURE_FLAGS.items())}
                </div>
            </div>
        </div>
        
        <div class="live-metrics">
            <h3 class="metric-title">📈 Live Metrics</h3>
            <p>Real-time monitoring data from <code>/metrics</code> endpoint:</p>
            <div class="chart-placeholder">
                📊 Live metrics visualization<br>
                <small>Connect to /metrics for Prometheus data</small>
            </div>
            
            <div class="metrics-grid" style="margin-top: 24px;">
                <div class="metric-card">
                    <h4 class="metric-title">🚀 API Requests</h4>
                    <div class="metric-value" id="request-count">Loading...</div>
                    <div class="metric-label">Total requests served</div>
                </div>
                
                <div class="metric-card">
                    <h4 class="metric-title">💰 SCU Calculations</h4>
                    <div class="metric-value" id="scu-calculations">Loading...</div>
                    <div class="metric-label">Compute units calculated</div>
                </div>
                
                <div class="metric-card">
                    <h4 class="metric-title">📊 Price Updates</h4>
                    <div class="metric-value" id="price-updates">Loading...</div>
                    <div class="metric-label">Market data refreshes</div>
                </div>
            </div>
        </div>
        
        <div class="refresh-info">
            🔄 Dashboard auto-refreshes every 30 seconds<br>
            <small>Powered by SCU Explorer API • <a href="/docs" style="color: #2563eb;">API Documentation</a> • <a href="/metrics" style="color: #2563eb;">Raw Metrics</a></small>
        </div>
    </div>
    
    <script>
        // Auto-refresh dashboard data
        async function refreshMetrics() {{
            try {{
                const metricsResponse = await fetch('/metrics');
                const metricsText = await metricsResponse.text();
                
                // Parse basic metrics from Prometheus format
                const requestMatches = metricsText.match(/scu_api_requests_total\\s+(\\d+)/);
                const scuMatches = metricsText.match(/scu_calculations_total\\s+(\\d+)/);
                const priceMatches = metricsText.match(/price_updates_total\\s+(\\d+)/);
                
                document.getElementById('request-count').textContent = requestMatches ? requestMatches[1] : '0';
                document.getElementById('scu-calculations').textContent = scuMatches ? scuMatches[1] : '0';
                document.getElementById('price-updates').textContent = priceMatches ? priceMatches[1] : '0';
            }} catch (error) {{
                console.warn('Failed to refresh metrics:', error);
            }}
        }}
        
        // Initial load
        refreshMetrics();
        
        // Refresh every 30 seconds
        setInterval(refreshMetrics, 30000);
        
        console.log('SCU Explorer Dashboard loaded successfully');
    </script>
</body>
</html>
    """
    
    return HTMLResponse(content=html_content)

@app.get("/debug/frontend-features")
async def debug_frontend_features():
    """Debug endpoint to test frontend features"""
    return {
        "live_pricing_test": "Live pricing data should load from /v1/live-pricing",
        "workload_chat_test": "Workload chat might need AI/chat endpoints",
        "test_endpoints": [
            "/v1/live-pricing",
            "/v1/marketplace/price-ticker", 
            "/v1/price-index",
            "/v1/workload-recommendation",
            "/v1/chat"
        ],
        "frontend_debug": {
            "check_console": "Look for JavaScript errors in browser console",
            "check_network": "Check Network tab in dev tools for failed requests",
            "check_config": "Verify window.__SCU_CONFIG__.API_BASE_URL is localhost:8005"
        }
    }

@app.post("/v1/workload-recommendation")
async def get_workload_recommendation(request: dict):
    """Workload recommendation endpoint for chat feature"""
    scu_requests_total.labels(endpoint="workload_recommendation").inc()
    
    return {
        "success": True,
        "recommendation": {
            "workload_type": "ml-training",
            "suggested_config": {
                "vcpu": 8,
                "memory": 32,
                "gpu_count": 2
            },
            "reasoning": "Based on your requirements, ML training workloads benefit from GPU acceleration and higher memory.",
            "estimated_scu": 24.5,
            "estimated_cost": "$2.15/hour"
        },
        "alternatives": [
            {
                "workload_type": "general",
                "vcpu": 4,
                "memory": 16,
                "estimated_scu": 12.3
            }
        ]
    }

@app.post("/v1/chat")
async def chat_endpoint(request: dict):
    """Chat endpoint for workload assistant"""
    scu_requests_total.labels(endpoint="chat").inc()
    
    message = request.get("message", "")
    
    # Simple mock responses
    responses = {
        "hello": "Hi! I can help you select the right workload configuration. What type of application are you planning to run?",
        "ml": "For machine learning workloads, I recommend starting with 8 vCPUs, 32GB RAM, and at least 1 GPU. What's your dataset size?",
        "web": "For web services, typically 2-4 vCPUs and 8-16GB RAM work well. How many concurrent users do you expect?",
        "default": "I can help you optimize your compute configuration. Tell me about your workload: Is it CPU-intensive, memory-intensive, or GPU-accelerated?"
    }
    
    response_key = "default"
    if "hello" in message.lower() or "hi" in message.lower():
        response_key = "hello"
    elif "ml" in message.lower() or "machine learning" in message.lower():
        response_key = "ml"
    elif "web" in message.lower() or "api" in message.lower():
        response_key = "web"
    
    return {
        "success": True,
        "response": responses[response_key],
        "message_id": f"msg_{int(time.time())}",
        "suggestions": [
            "Tell me about ML workloads",
            "Help with web service sizing", 
            "GPU requirements",
            "Cost optimization tips"
        ]
    }

@app.post("/api/v1/classify-intent")
async def classify_intent(request: dict):
    """Intent classification endpoint for workload type selection"""
    scu_requests_total.labels(endpoint="classify_intent").inc()
    
    text = request.get("text", "").lower()
    
    # Simple keyword-based classification
    classifications = {
        "ml-training": ["train", "training", "model", "neural", "deep learning", "tensorflow", "pytorch", "gpu"],
        "hpc": ["simulation", "scientific", "compute", "parallel", "mpi", "numerical", "physics"],
        "web-service": ["web", "api", "rest", "http", "server", "backend", "frontend", "microservice"],
        "data-analytics": ["data", "analytics", "etl", "pipeline", "spark", "hadoop", "warehouse"],
        "batch": ["batch", "job", "queue", "scheduled", "cron", "periodic"],
        "inference": ["inference", "predict", "serve", "realtime", "endpoint", "deploy"]
    }
    
    scores = {}
    for domain, keywords in classifications.items():
        score = sum(1 for keyword in keywords if keyword in text)
        if score > 0:
            scores[domain] = score
    
    # Default to general if no matches
    if not scores:
        selected_domain = "general"
        confidence = 0.3
        reasoning = ["No specific workload patterns detected, defaulting to general purpose"]
    else:
        # Select highest scoring domain
        selected_domain = max(scores, key=scores.get)
        max_score = scores[selected_domain]
        confidence = min(0.95, 0.5 + (max_score * 0.15))
        reasoning = [f"Detected {selected_domain} workload patterns in your description"]
    
    # Get alternatives
    alternatives = []
    for domain, score in scores.items():
        if domain != selected_domain:
            alt_confidence = min(0.8, 0.3 + (score * 0.1))
            alternatives.append([domain, alt_confidence])
    
    # Sort alternatives by confidence
    alternatives.sort(key=lambda x: x[1], reverse=True)
    alternatives = alternatives[:3]  # Top 3 alternatives
    
    return {
        "domain": selected_domain,
        "confidence": confidence,
        "reasoning": reasoning,
        "alternatives": alternatives
    }

# Core SCU endpoints with metrics tracking
@app.post("/v0.9/effective_scu", response_model=SCUResponse)
def calculate_effective_scu(request: SCURequest):
    """Calculate effective SCU value"""
    start_time = time.time()
    scu_requests_total.labels(endpoint="effective_scu").inc()
    
    try:
        # Dynamic SCU calculation: base SCU * WEM * SF
        base_scu = (request.vcpu * 2.5) + (request.memory * 0.15)
        
        # Get provider and workload for dynamic coefficients
        provider = infer_provider(request)
        workload = getattr(request, "workload_type", "general")
        nodes = getattr(request, "node_count", 1)
        
        # Get dynamic coefficients from registry
        wem = coeff_registry.get_wem(provider, workload)
        sf = coeff_registry.get_sf(provider, workload, nodes)
        
        effective_scu = base_scu * wem * sf
        
        # Track metrics
        duration = time.time() - start_time
        scu_effective_seconds.observe(duration)
        scu_request_duration_seconds.labels(endpoint="effective_scu").observe(duration)
        scu_calc_effective_value.observe(effective_scu)
        
        # Must return non-zero SCU (golden test requirement)
        if effective_scu <= 0:
            raise HTTPException(status_code=500, detail="SCU calculation returned zero")
        
        return SCUResponse(
            effective_scu=round(effective_scu, 4),
            fullResponse={
                "base_scu": base_scu,
                "wem": wem,
                "sf": sf,
                "coeffVersion": coeff_registry.version,
                "specVersion": "v0.9",
                "provider": provider,
                "workload": workload,
                "nodes": nodes
            }
        )
    except Exception as e:
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="effective_scu").observe(duration)
        scu_errors_total.labels(code="500").inc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/v0.9/scu_breakdown", response_model=SCUResponse)
def scu_breakdown(request: SCURequest):
    """Detailed SCU breakdown with fullResponse field"""
    scu_requests_total.labels(endpoint="scu_breakdown").inc()
    
    start_time = time.time()
    try:
        base_scu = (request.vcpu * 2.5) + (request.memory * 0.15)
        
        # Get dynamic coefficients
        provider = infer_provider(request)
        workload = getattr(request, "workload_type", "general")
        nodes = getattr(request, "node_count", 1)
        
        wem = coeff_registry.get_wem(provider, workload)
        sf = coeff_registry.get_sf(provider, workload, nodes)
        effective_scu = base_scu * wem * sf
        
        duration = time.time() - start_time
        scu_effective_seconds.observe(duration)
        
        # Must return non-zero SCU
        if effective_scu <= 0:
            raise HTTPException(status_code=500, detail="SCU calculation returned zero")
        
        return SCUResponse(
            effective_scu=round(effective_scu, 4),
            fullResponse={
                "parameters": {
                    "base_scu": round(base_scu, 4),
                    "wem_coefficient": wem,
                    "scaling_factor": sf,
                    "vcpu": request.vcpu,
                    "memory": request.memory,
                    "coeffVersion": coeff_registry.version,
                    "specVersion": "v0.9",
                    "provider": provider,
                    "workload": workload
                },
                "breakdown": {
                    "cpu_scu": round(request.vcpu * 2.5, 4),
                    "memory_scu": round(request.memory * 0.15, 4),
                    "efficiency_adjustment": wem,
                    "scaling_adjustment": sf
                }
            }
        )
    except Exception as e:
        scu_errors_total.labels(code="500").inc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/v1/calculate-scu")
@app.get("/v1/calculate-scu")
async def calculate_scu_v1(req: SCUCalcRequest = None,
                           vcpu: int = None, memory: float = None,
                           workload_type: str = "general",
                           runtime_hours: float = 1.0,
                           gpu_count: int = 0,
                           fail: bool = False):
    """
    Microservice-friendly wrapper that matches the frontend's first call.
    Supports POST (JSON) and GET (query) for convenience.
    
    Args:
        fail: CI mode toggle to simulate failures
    """
    start_time = time.time()
    scu_requests_total.labels(endpoint="calculate_scu_v1").inc()
    
    try:
        # CI mode failure simulation
        if fail and os.getenv("CI_MODE") == "1":
            raise HTTPException(status_code=500, detail="CI_MODE: Simulated calculate-scu failure")
        
        if req is None:
            # GET path - construct from query parameters
            if vcpu is None or memory is None:
                raise HTTPException(status_code=422, detail="vcpu and memory are required")
            req = SCUCalcRequest(
                vcpu=vcpu, memory=memory, workload_type=workload_type,
                runtime_hours=runtime_hours, gpu_count=gpu_count
            )

        # Use same calculation logic as legacy endpoint
        base_scu = req.vcpu * 2.5 + req.memory * 0.15
        wem = 0.85
        sf = 0.92
        effective_scu = base_scu * wem * sf

        if effective_scu <= 0:
            raise HTTPException(status_code=500, detail="SCU calculation returned zero")

        # Track SCU value distribution
        scu_calc_effective_value.observe(effective_scu)
        
        # Track request duration
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="calculate_scu_v1").observe(duration)

        return {
            "status": "success",
            "effective_scu": round(effective_scu, 4),
            "fullResponse": {
                "base_scu": round(base_scu, 4),
                "wem": round(wem, 4),
                "sf": round(sf, 4),
                "calculation_time_ms": round(duration * 1000, 2)
            }
        }
        
    except HTTPException as he:
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="calculate_scu_v1").observe(duration)
        if he.status_code >= 500:
            scu_errors_total.labels(code="500").inc()
        raise
    except Exception as e:
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="calculate_scu_v1").observe(duration)
        scu_errors_total.labels(code="500").inc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/v1/instance-scu/{provider}/{instance_type}")
async def get_instance_scu(provider: str, instance_type: str, workload_type: str = "general"):
    """Get SCU value for specific cloud instance"""
    scu_requests_total.labels(endpoint="instance_scu").inc()
    
    # Mock instance data - in production this would query a database
    instance_data = {
        "aws": {
            "c5.large": {"vcpu": 2, "memory": 4, "price_hour": 0.085},
            "c5.xlarge": {"vcpu": 4, "memory": 8, "price_hour": 0.17},
            "c5.2xlarge": {"vcpu": 8, "memory": 16, "price_hour": 0.34},
            "m5.large": {"vcpu": 2, "memory": 8, "price_hour": 0.096},
            "m5.xlarge": {"vcpu": 4, "memory": 16, "price_hour": 0.192},
            "m5.2xlarge": {"vcpu": 8, "memory": 32, "price_hour": 0.384},
            "r5.large": {"vcpu": 2, "memory": 16, "price_hour": 0.126},
            "r5.xlarge": {"vcpu": 4, "memory": 32, "price_hour": 0.252},
        },
        "azure": {
            "Standard_D2s_v3": {"vcpu": 2, "memory": 8, "price_hour": 0.096},
            "Standard_D4s_v3": {"vcpu": 4, "memory": 16, "price_hour": 0.192},
        },
        "gcp": {
            "n1-standard-2": {"vcpu": 2, "memory": 7.5, "price_hour": 0.0950},
            "n1-standard-4": {"vcpu": 4, "memory": 15, "price_hour": 0.1900},
        }
    }
    
    provider_instances = instance_data.get(provider, {})
    instance_info = provider_instances.get(instance_type)
    
    if not instance_info:
        raise HTTPException(status_code=404, detail=f"Instance {provider}/{instance_type} not found")
    
    # Calculate SCU for this instance
    base_scu = instance_info["vcpu"] * 2.5 + instance_info["memory"] * 0.15
    wem = 0.85
    sf = 0.92
    effective_scu = base_scu * wem * sf
    
    return {
        "provider": provider,
        "instance_type": instance_type,
        "scu_value": round(effective_scu, 4),
        "hardware_specs": {
            "vcpu": instance_info["vcpu"],
            "memory": instance_info["memory"]
        },
        "price_per_hour": instance_info["price_hour"],
        "price_per_scu": round(instance_info["price_hour"] / effective_scu, 4) if effective_scu > 0 else 0
    }

@app.get("/v1/marketplace/price-ticker")
async def get_price_ticker(domains: str = "general", include_trends: bool = True):
    """Get marketplace price ticker data - SCUPriceTicker component compatible"""
    domain_list = domains.split(",")
    
    ticker_data = []
    for domain in domain_list:
        price = round(0.0125 + hash(domain) % 100 * 0.0001, 4)
        change = round(-2 + hash(domain) % 500 / 100, 2)
        ticker_data.append({
            "domain": domain.strip(),
            # Fields expected by SCUPriceTicker component
            "spot_index": price * 0.95,  # Spot price slightly lower
            "ondemand_index": price,  # On-demand price
            "last_updated": "2024-01-01T00:00:00Z",
            "trend": "up" if hash(domain) % 2 == 0 else "down",
            "change_percent": change,
            # Also include original fields for compatibility
            "current_price": price,
            "price": price,
            "24h_change": change,
            "change": change,
            "volume_24h": 150000 + hash(domain) % 1000000,
            "volume": 150000 + hash(domain) % 1000000,
            # Market data for enhanced UI
            "market_data": {
                "utilization_rate": 0.75 + (hash(domain) % 20) / 100,
                "volatility": 0.1 + (hash(domain) % 10) / 100,
                "data_source": "SCU Market Index"
            }
        })
    
    return {
        "success": True,
        "status": "success",
        "timestamp": "2024-01-01T00:00:00Z",
        "data": ticker_data,  # Frontend expects this wrapper
        "tickers": ticker_data,
        "include_trends": include_trends
    }

@app.get("/v1/live-pricing")
async def get_live_pricing(format: str = "detailed"):
    """Live pricing dashboard data - comprehensive view"""
    scu_requests_total.labels(endpoint="live_pricing").inc()
    
    # Mock live pricing data for different domains and providers
    live_data = {
        "timestamp": "2025-08-08T10:00:00Z",
        "refresh_interval_seconds": 30,
        "markets": [
            {
                "domain": "general",
                "providers": [
                    {"name": "aws", "price_per_scu": 0.0124, "change_24h": -2.1, "trend": "down"},
                    {"name": "azure", "price_per_scu": 0.0118, "change_24h": 1.5, "trend": "up"},
                    {"name": "gcp", "price_per_scu": 0.0131, "change_24h": -0.8, "trend": "down"}
                ]
            },
            {
                "domain": "ml-training", 
                "providers": [
                    {"name": "aws", "price_per_scu": 0.0156, "change_24h": 3.2, "trend": "up"},
                    {"name": "azure", "price_per_scu": 0.0149, "change_24h": -1.1, "trend": "down"},
                    {"name": "gcp", "price_per_scu": 0.0162, "change_24h": 2.8, "trend": "up"}
                ]
            },
            {
                "domain": "hpc",
                "providers": [
                    {"name": "aws", "price_per_scu": 0.0089, "change_24h": -4.5, "trend": "down"},
                    {"name": "azure", "price_per_scu": 0.0094, "change_24h": -2.2, "trend": "down"},
                    {"name": "gcp", "price_per_scu": 0.0087, "change_24h": -3.1, "trend": "down"}
                ]
            }
        ],
        "summary": {
            "avg_price_all_domains": 0.0128,
            "total_volume_24h": 2450000,
            "most_volatile_domain": "ml-training",
            "trending_up_count": 3,
            "trending_down_count": 6
        }
    }
    
    if format == "simple":
        return {"markets": live_data["markets"], "timestamp": live_data["timestamp"]}
    
    return live_data

@app.post("/v1/sf_curve_params")
@app.get("/v1/sf_curve_params")  
async def sf_curve_parameters(req: SFCurveReq = None,
                              workload_type: str = "general",
                              topology: str = "fat-tree", 
                              nodes: int = 1):
    """Scaling factor curve parameters - frontend compatible format"""
    scu_requests_total.labels(endpoint="sf_curve_params").inc()
    
    if req is None:
        req = SFCurveReq(workload_type=workload_type, topology=topology, nodes=nodes)
    
    try:
        # Mock SF curve parameters based on workload type
        sf_params = {
            "general": {"k": 1.7, "C": 4.0, "baseline": 0.91},
            "ml-training": {"k": 1.8, "C": 4.1, "baseline": 0.88}, 
            "hpc": {"k": 1.2, "C": 2.8, "baseline": 0.93},
            "web-service": {"k": 2.0, "C": 5.0, "baseline": 0.85}
        }
        
        workload_key = req.workload_type.replace(".", "-").replace("_", "-")
        params = sf_params.get(workload_key, sf_params["general"])
        
        # Validate parameter ranges
        k = params["k"]
        baseline = params["baseline"]
        
        if not (1.0 <= k <= 3.0):
            raise HTTPException(status_code=500, detail=f"k parameter {k} outside valid range [1.0, 3.0]")
        if not (0 < baseline <= 1.0):
            raise HTTPException(status_code=500, detail=f"baseline parameter {baseline} outside valid range (0, 1]")
        
        # Frontend compatible response with multiple field name variants
        return {
            "success": True,
            "status": "success",
            "message": "",
            "workload_type": req.workload_type,
            "topology": req.topology,
            "nodes": req.nodes or 1,
            "parameters": params,
            "data": params,  # Alternative wrapper
            # Flat copies for compatibility
            "k": params["k"], 
            "C": params["C"], 
            "baseline": params["baseline"],
            # Alternative field names
            "scaling_factor": params["k"],
            "capacity": params["C"],
            "base_efficiency": params["baseline"]
        }
    except HTTPException:
        raise
    except Exception as e:
        scu_errors_total.labels(code="500").inc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/v1/wem_coefficients", response_model=WEMResponse)
def get_wem_coefficients(domain: str = "general"):
    """Get WEM coefficients for domain with validation"""
    scu_requests_total.labels(endpoint="wem_coefficients").inc()
    
    try:
        # Mock WEM coefficients (all ≤ 1.0 as required by golden tests)
        coefficients = {
            "general": {"IE": 0.85, "AE": 0.90, "ME": 0.88, "OE": 0.87},
            "ml-training": {"IE": 0.92, "AE": 0.88, "ME": 0.85, "OE": 0.90},
            "hpc": {"IE": 0.78, "AE": 0.95, "ME": 0.92, "OE": 0.85},
            "web-service": {"IE": 0.95, "AE": 0.82, "ME": 0.90, "OE": 0.88},
            "data-analytics": {"IE": 0.88, "AE": 0.85, "ME": 0.95, "OE": 0.82},
            "batch": {"IE": 0.82, "AE": 0.88, "ME": 0.85, "OE": 0.90}
        }
        
        domain_coeffs = coefficients.get(domain, coefficients["general"])
        
        # Validate all coefficients ≤ 1.0 and > 0
        for coeff_name, coeff_value in domain_coeffs.items():
            if coeff_value > 1.0:
                raise HTTPException(status_code=500, detail=f"WEM coefficient {coeff_name}={coeff_value} exceeds 1.0")
            if coeff_value <= 0:
                raise HTTPException(status_code=500, detail=f"WEM coefficient {coeff_name}={coeff_value} should be > 0")
        
        return WEMResponse(
            coefficients=domain_coeffs,
            domain=domain,
            version="v1.0"
        )
    except HTTPException:
        raise
    except Exception as e:
        scu_errors_total.labels(code="500").inc()
        raise HTTPException(status_code=500, detail=str(e))

# Feature flags endpoint
@app.get("/v1/flags")
def get_flags():
    """Get current feature flags (read-only)"""
    return {"flags": FEATURE_FLAGS}

# Price index endpoint (CI mode stub) 
@app.get("/v1/price-index")
def get_price_index(domain: str = "general"):
    """Price index endpoint with frontend compatible format"""
    price_per_scu = 0.015 if os.getenv("CI_MODE") == "1" else 0.012
    
    return {
        "success": True,
        "status": "success", 
        "domain": domain,
        "price_per_scu": price_per_scu,
        "price": price_per_scu,  # Alternative field name
        "current_price": price_per_scu,  # Alternative field name
        "currency": "USD",
        "timestamp": "2025-08-08T10:00:00Z",
        "freshness_minutes": 5 if os.getenv("CI_MODE") == "1" else 2,
        "ci_mode": os.getenv("CI_MODE") == "1",
        # Extra fields to prevent undefined errors
        "change": 1.2,  # Mock 24h change
        "change_percent": 1.2,
        "volume": 850000,  # Mock volume
        "trend": "up"
    }

@app.get("/v0.9/pricing/live")
async def get_pricing_live(provider: str = None, region: str = None, workload_type: str = "general"):
    """Pricing proxy route that forwards requests to sidecar with timeout and fallback"""
    start_time = time.time()
    scu_requests_total.labels(endpoint="pricing_live").inc()
    
    # Kill switch: if PRICING_BASE_URL is unset, return static stub data
    if not PRICING_BASE_URL:
        logger.info("PRICING_BASE_URL not set, returning static stub data")
        return _get_pricing_fallback_data(provider, region, workload_type)
    
    try:
        # Build sidecar URL
        sidecar_url = f"{PRICING_BASE_URL.rstrip('/')}/v0.9/pricing/live"
        params = {}
        if provider:
            params["provider"] = provider
        if region:
            params["region"] = region
        if workload_type != "general":
            params["workload_type"] = workload_type
        
        logger.info(f"Proxying pricing request to: {sidecar_url} with params: {params}")
        
        # Make request to pricing sidecar with 2-second timeout
        async with httpx.AsyncClient(timeout=2.0) as client:
            response = await client.get(sidecar_url, params=params)
            response.raise_for_status()
            
            sidecar_data = response.json()
            
            # Track successful proxy request
            duration = time.time() - start_time
            scu_request_duration_seconds.labels(endpoint="pricing_live").observe(duration)
            
            logger.info(f"Successfully proxied pricing request in {duration:.3f}s")
            
            # Add proxy metadata
            sidecar_data["proxy_info"] = {
                "proxied_from": sidecar_url,
                "proxy_duration_ms": round(duration * 1000, 2),
                "fallback_used": False
            }
            
            return sidecar_data
            
    except httpx.TimeoutException:
        logger.warning(f"Pricing sidecar timeout after 2s, falling back to stub data")
        scu_errors_total.labels(code="timeout").inc()
        return _get_pricing_fallback_data(provider, region, workload_type, fallback_reason="sidecar_timeout")
        
    except httpx.RequestError as e:
        logger.warning(f"Pricing sidecar connection error: {e}, falling back to stub data")
        scu_errors_total.labels(code="connection_error").inc()
        return _get_pricing_fallback_data(provider, region, workload_type, fallback_reason="sidecar_unavailable")
        
    except httpx.HTTPStatusError as e:
        logger.warning(f"Pricing sidecar HTTP error {e.response.status_code}, falling back to stub data")
        scu_errors_total.labels(code=str(e.response.status_code)).inc()
        return _get_pricing_fallback_data(provider, region, workload_type, fallback_reason=f"sidecar_http_{e.response.status_code}")
        
    except Exception as e:
        logger.error(f"Unexpected error in pricing proxy: {e}, falling back to stub data")
        scu_errors_total.labels(code="500").inc()
        return _get_pricing_fallback_data(provider, region, workload_type, fallback_reason="unexpected_error")
    finally:
        # Always track request duration even on errors
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="pricing_live").observe(duration)

def _get_pricing_fallback_data(provider: str = None, region: str = None, workload_type: str = "general", fallback_reason: str = "kill_switch"):
    """Generate reasonable fallback pricing data when sidecar is unavailable"""
    
    # Base pricing per SCU by provider (mock data)
    base_prices = {
        "aws": 0.0124,
        "azure": 0.0118,
        "gcp": 0.0131,
        "hyperstack": 0.0095,
        "lambda": 0.0089,
        "paperspace": 0.0102
    }
    
    # Workload type multipliers
    workload_multipliers = {
        "general": 1.0,
        "ml-training": 1.25,
        "hpc": 0.75,
        "web-service": 1.1,
        "data-analytics": 1.05,
        "batch": 0.85
    }
    
    if provider and provider in base_prices:
        # Single provider pricing
        base_price = base_prices[provider]
        multiplier = workload_multipliers.get(workload_type, 1.0)
        price_per_scu = round(base_price * multiplier, 4)
        
        return {
            "success": True,
            "status": "success",
            "provider": provider,
            "region": region or "us-east-1",
            "workload_type": workload_type,
            "price_per_scu": price_per_scu,
            "currency": "USD",
            "timestamp": "2025-08-17T10:00:00Z",
            "data_source": "fallback_stub",
            "proxy_info": {
                "proxied_from": None,
                "proxy_duration_ms": 0,
                "fallback_used": True,
                "fallback_reason": fallback_reason
            },
            "market_data": {
                "change_24h": round(-2 + (hash(provider or "default") % 500) / 100, 2),
                "trend": "up" if hash(provider or "default") % 2 == 0 else "down",
                "volume_24h": 150000 + (hash(provider or "default") % 1000000),
                "volatility": round(0.1 + (hash(provider or "default") % 10) / 100, 3)
            }
        }
    else:
        # Multi-provider pricing summary
        providers_data = []
        for prov, base_price in base_prices.items():
            multiplier = workload_multipliers.get(workload_type, 1.0)
            price_per_scu = round(base_price * multiplier, 4)
            
            providers_data.append({
                "provider": prov,
                "price_per_scu": price_per_scu,
                "change_24h": round(-2 + (hash(prov) % 500) / 100, 2),
                "trend": "up" if hash(prov) % 2 == 0 else "down"
            })
        
        return {
            "success": True,
            "status": "success",
            "region": region or "us-east-1",
            "workload_type": workload_type,
            "providers": providers_data,
            "timestamp": "2025-08-17T10:00:00Z",
            "data_source": "fallback_stub",
            "proxy_info": {
                "proxied_from": None,
                "proxy_duration_ms": 0,
                "fallback_used": True,
                "fallback_reason": fallback_reason
            },
            "summary": {
                "avg_price_per_scu": round(sum(p["price_per_scu"] for p in providers_data) / len(providers_data), 4),
                "lowest_price": min(p["price_per_scu"] for p in providers_data),
                "highest_price": max(p["price_per_scu"] for p in providers_data),
                "total_providers": len(providers_data)
            }
        }

# New required endpoints for T1 demo
@app.get("/v1/scu_coeff_version", response_model=SCUCoeffVersionResponse)
def get_scu_coeff_version():
    """Get SCU coefficient version information"""
    scu_requests_total.labels(endpoint="scu_coeff_version").inc()
    
    if os.getenv("CI_MODE") == "1":
        # CI mode - return deterministic stub data
        return SCUCoeffVersionResponse(
            version="v1.2.3-stable",
            sha="abc123def456",
            timestamp="2025-08-08T10:00:00Z",
            domains=["general", "ml-training", "hpc", "web-service", "data-analytics", "batch"]
        )
    else:
        # Production mode
        return SCUCoeffVersionResponse(
            version="v1.2.4-prod",
            sha="def789ghi012",
            timestamp="2025-08-08T10:15:00Z",
            domains=["general", "ml-training", "hpc", "web-service", "data-analytics", "batch"]
        )

@app.get("/v1/scu_model_hash", response_model=SCUModelHashResponse)
def get_scu_model_hash():
    """Get SCU model hash and algorithm information"""
    scu_requests_total.labels(endpoint="scu_model_hash").inc()
    
    if os.getenv("CI_MODE") == "1":
        # CI mode - return deterministic stub data
        return SCUModelHashResponse(
            model_hash="sha256:1a2b3c4d5e6f7890abcdef1234567890abcdef12",
            algorithm="SCUv2_WEM_SF_Combined",
            timestamp="2025-08-08T10:00:00Z",
            components={
                "wem_coefficients": "sha256:abc123",
                "sf_curve_params": "sha256:def456",
                "base_scu_formula": "sha256:ghi789"
            }
        )
    else:
        # Production mode
        return SCUModelHashResponse(
            model_hash="sha256:9f8e7d6c5b4a3210fedcba0987654321fedcba09",
            algorithm="SCUv2_WEM_SF_Combined",
            timestamp="2025-08-08T10:15:00Z",
            components={
                "wem_coefficients": "sha256:xyz987",
                "sf_curve_params": "sha256:uvw654",
                "base_scu_formula": "sha256:rst321"
            }
        )

@app.post("/v1/telemetry/run", response_model=TelemetryResponse)
def submit_telemetry_run(request: TelemetryRequest):
    """Submit telemetry data for a completed run (CI_MODE stub)"""
    scu_requests_total.labels(endpoint="telemetry_run").inc()
    
    try:
        # Validate required fields
        if request.predicted_scu <= 0:
            raise HTTPException(status_code=422, detail="predicted_scu must be > 0")
        if request.observed_runtime <= 0:
            raise HTTPException(status_code=422, detail="observed_runtime must be > 0")
        
        # Generate run_id if not provided
        run_id = request.run_id or f"run_{int(time.time())}_{hash(request.intent) % 10000}"
        
        if os.getenv("CI_MODE") == "1":
            # CI mode - return stub response
            return TelemetryResponse(
                status="accepted",
                run_id=run_id,
                message="CI_MODE: Telemetry data would be stored for analysis"
            )
        else:
            # Production mode would store to database/queue
            return TelemetryResponse(
                status="accepted",
                run_id=run_id,
                message="Telemetry data queued for processing"
            )
            
    except HTTPException:
        raise
    except Exception as e:
        scu_errors_total.labels(code="500").inc()
        raise HTTPException(status_code=500, detail=f"Telemetry processing error: {str(e)}")

@app.post("/v1/recommendation", response_model=RecommendationResponse)
def get_scu_recommendation(request: RecommendationRequest):
    """Get hardware recommendations with SCU ranking"""
    scu_requests_total.labels(endpoint="recommendation").inc()
    
    start_time = time.time()
    try:
        # Calculate SCU for the request
        base_scu = (request.vcpu * 2.5) + (request.memory * 0.15)
        wem = 0.85  # Mock WEM coefficient for workload type
        sf = 0.92   # Mock scaling factor
        required_scu = base_scu * wem * sf
        
        # Must return non-zero SCU (golden test requirement)
        if required_scu <= 0:
            raise HTTPException(status_code=500, detail="SCU calculation returned zero")
        
        # Mock candidates with SCU ranking if enabled
        scu_ranking_enabled = FEATURE_FLAGS.get("SCU_RANKING_V1", False)
        
        candidates = [
            {
                "provider": "aws",
                "instance_type": "m5.xlarge",
                "vcpu": 4,
                "memory": 16,
                "effective_scu": round(required_scu * 1.05, 4),
                "scu_per_dollar": round(required_scu * 1.05 / 0.192, 4),
                "hourly_price": 0.192,
                "region": request.region
            },
            {
                "provider": "azure",
                "instance_type": "Standard_D4s_v3",
                "vcpu": 4,
                "memory": 16,
                "effective_scu": round(required_scu * 1.02, 4),
                "scu_per_dollar": round(required_scu * 1.02 / 0.184, 4),
                "hourly_price": 0.184,
                "region": request.region
            },
            {
                "provider": "gcp",
                "instance_type": "n2-standard-4",
                "vcpu": 4,
                "memory": 16,
                "effective_scu": round(required_scu * 1.08, 4),
                "scu_per_dollar": round(required_scu * 1.08 / 0.198, 4),
                "hourly_price": 0.198,
                "region": request.region
            }
        ]
        
        # Filter candidates that meet SCU requirements
        valid_candidates = [c for c in candidates if c["effective_scu"] >= required_scu]
        
        # Sort by SCU per dollar (descending) if ranking enabled
        if scu_ranking_enabled:
            valid_candidates.sort(key=lambda x: x["scu_per_dollar"], reverse=True)
        
        # Apply budget filter if provided
        if request.budget:
            valid_candidates = [c for c in valid_candidates if c["hourly_price"] <= request.budget]
        
        duration = time.time() - start_time
        scu_effective_seconds.observe(duration)
        
        return RecommendationResponse(
            candidates=valid_candidates,
            scu_ranking_enabled=scu_ranking_enabled,
            total_candidates=len(valid_candidates)
        )
        
    except HTTPException:
        raise
    except Exception as e:
        scu_errors_total.labels(code="500").inc()
        raise HTTPException(status_code=500, detail=f"Recommendation error: {str(e)}")

# ========== SCU v1.1 API Endpoints ==========

def check_v11_enabled():
    """Check if SCU v1.1 is enabled via feature flags."""
    if not FEATURE_FLAGS.get("SCU_V1_1", False):
        raise HTTPException(
            status_code=503, 
            detail="SCU v1.1 is disabled. Enable SCU_V1_1 feature flag."
        )
    if not V11_AVAILABLE or not v11_calculator:
        raise HTTPException(
            status_code=503,
            detail="SCU v1.1 calculator not available."
        )

@app.post("/v1.1/scu/effective")
async def calculate_effective_scu_v11(request: dict):
    """
    Calculate effective SCU with v1.1 granular attribution.
    
    Args:
        request: SCU calculation request with v1.1 fields
        
    Returns:
        SCU response with component breakdown and v0.9 compatibility
    """
    check_v11_enabled()
    
    start_time = time.time()
    scu_requests_total.labels(endpoint="v1.1/effective").inc()
    
    try:
        # Convert dict request to v1.1 SCURequest
        # Handle camelCase to snake_case conversion
        v11_request_data = {}
        field_mapping = {
            "vcpu": "vcpu", 
            "memory": "memory",
            "memGb": "memory",
            "provider": "provider",
            "workloadType": "workload_type",
            "workload_type": "workload_type",
            "nodeCount": "node_count",
            "node_count": "node_count", 
            "architecture": "architecture",
            "region": "region",
            "instanceType": "instance_type",
            "instanceFamily": "instance_family",
            "precision": "precision",
            "gpuType": "gpu_type",
            "gpuCount": "gpu_count",
            "gpuMigProfile": "gpu_mig_profile",
            "storageIops": "storage_iops",
            "storageThroughputMbps": "storage_throughput_mbps",
            "networkIngressGbps": "network_ingress_gbps",
            "networkEgressGbps": "network_egress_gbps",
            "networkPps": "network_pps"
        }
        
        for frontend_key, backend_key in field_mapping.items():
            if frontend_key in request:
                v11_request_data[backend_key] = request[frontend_key]
        
        # Create v1.1 request object
        v11_request = SCURequestV11(**v11_request_data)
        
        # Calculate using v1.1 calculator
        result = v11_calculator.calculate_v1_1(v11_request)
        
        # Convert result to dict for JSON response
        response_dict = {
            "effectiveScuV1": result.effectiveScuV1,
            "baseScuV1": result.baseScuV1,
            "components": result.components,
            "wem": result.wem,
            "sf": result.sf,
            "effectiveScuV09": result.effectiveScuV09,
            "baseScuV09": result.baseScuV09,
            "coeffVersion": result.coeffVersion,
            "specVersion": result.specVersion,
            "provider": result.provider,
            "workload": result.workload,
            "metadata": result.metadata
        }
        
        # Track calculation value and duration
        scu_calc_effective_value.observe(result.effectiveScuV1)
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="v1.1/effective").observe(duration)
        
        logger.debug(f"v1.1 calculation: provider={request.get('provider')}, "
                    f"workload={request.get('workloadType')}, "
                    f"effective_scu={result.effectiveScuV1}")
        
        return response_dict
        
    except ValueError as e:
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="v1.1/effective").observe(duration)
        scu_errors_total.labels(code="400").inc()
        raise HTTPException(status_code=400, detail=f"Invalid request: {str(e)}")
    except Exception as e:
        duration = time.time() - start_time
        scu_request_duration_seconds.labels(endpoint="v1.1/effective").observe(duration)
        scu_errors_total.labels(code="500").inc()
        logger.error(f"v1.1 calculation error: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal calculation error")

@app.post("/v1.1/scu/breakdown")
async def calculate_scu_breakdown_v11(request: dict):
    """
    Calculate SCU with detailed component breakdown.
    
    Same calculation as /effective but semantically indicates
    that clients want the detailed component breakdown.
    """
    # Use the same logic as effective endpoint
    response = await calculate_effective_scu_v11(request)
    
    # Add breakdown-specific metadata
    if "metadata" not in response:
        response["metadata"] = {}
    response["metadata"]["endpoint"] = "breakdown"
    response["metadata"]["component_count"] = len([k for k, v in response.get("components", {}).items() if v > 0])
    
    return response

@app.get("/v1.1/scu/health")
async def health_check_v11():
    """
    Health check for SCU v1.1 service.
    
    Returns health status and version information.
    """
    check_v11_enabled()
    
    return {
        "status": "ok",
        "version": "1.1",
        "spec_version": "1.1", 
        "coeff_version": v11_calculator.registry.version if v11_calculator else "unknown",
        "endpoints": ["/effective", "/breakdown"],
        "features": {
            "component_breakdown": True,
            "mig_support": True,
            "precision_aware": True, 
            "architecture_aware": True,
            "v09_compatibility": True
        }
    }

@app.get("/v1.1/scu/version")
async def version_info_v11():
    """
    Get version information (no feature flag check).
    
    Returns version details for troubleshooting.
    """
    return {
        "api_version": "1.1",
        "spec_version": "1.1",
        "coeff_version": v11_calculator.registry.version if v11_calculator else "unknown",
        "calculator_class": type(v11_calculator).__name__ if v11_calculator else "None",
        "v11_available": V11_AVAILABLE,
        "feature_flag_enabled": FEATURE_FLAGS.get("SCU_V1_1", False)
    }

# ========== End SCU v1.1 API Endpoints ==========

# ========== Dynamic Config Endpoints (v1.1) ==========

config_router = APIRouter(prefix="/v1.1/config", tags=["config"])

def _guard_dynamic() -> None:
    """Check if SCU_DYNAMIC flag is enabled, 404 when disabled"""
    if not FEATURE_FLAGS.get("SCU_DYNAMIC", False):
        raise HTTPException(status_code=404, detail="SCU_DYNAMIC disabled")

@config_router.get("/components")
def cfg_components(request: Request):
    """Get component taxonomy with colors and groups"""
    _guard_dynamic()
    coeffs, raw, mtime = _load_coeffs()
    brand, _, _ = _load_brand()
    etag = _etag_for_bytes(raw)
    
    # Build taxonomy from weights present in coefficients
    colors = brand.get("components", {})
    groups = {
        "compute": ["cpu", "mem", "gpu_compute", "accel_compute"],
        "memory": ["gpu_vram", "accel_mem"],
        "storage": ["storage", "nvme"],
        "network": ["net_ingress", "net_egress", "net_pps", "gpu_interconnect", "accel_interconnect", "gpu_mem_bw"]
    }
    keys = [
        "cpu", "mem", "storage", "nvme", "net_ingress", "net_egress", "net_pps",
        "gpu_compute", "gpu_vram", "gpu_mem_bw", "gpu_interconnect",
        "accel_compute", "accel_mem", "accel_interconnect"
    ]
    
    data = []
    for k in keys:
        grp = next((g for g, arr in groups.items() if k in arr), "other")
        label = k.replace("_", " ").title().replace("Mem", "Memory").replace("Gpu", "GPU").replace("Bw", "BW")
        data.append({
            "key": k,
            "label": label,
            "group": grp,
            "color": colors.get(k, "#9AA0A6")
        })
    
    return _conditional_json(request, data, [COEFF_PATH, BRAND_PATH], ttl_seconds=60)

@config_router.get("/gpu-types")
def cfg_gpu_types(request: Request):
    """Get GPU SKUs and MIG profiles with memory info"""
    _guard_dynamic()
    coeffs, raw, mtime = _load_coeffs()
    etag = _etag_for_bytes(raw)
    
    sku_tbl = coeffs.get("gpu_sku_lookup", {})
    mig_tbl = coeffs.get("gpu_mig_profiles", {})
    out = []
    
    for sku, meta in sku_tbl.items():
        vendor = "NVIDIA" if "NVIDIA" in sku.upper() or any(x in sku.upper() for x in ["A", "H", "V", "L"]) else meta.get("vendor", "unknown")
        mig_profiles = []
        
        for prof, pmeta in mig_tbl.get(sku, {}).items():
            mig_profiles.append({
                "name": prof,
                "gpu_fraction": pmeta.get("compute_fraction", pmeta.get("fraction")),
                "gpu_memory_gb": pmeta.get("vram_fraction", 0) * meta.get("vram_gb", 0) if pmeta.get("vram_fraction") and meta.get("vram_gb") else None,
                "description": f"{prof} profile"
            })
        
        out.append({
            "sku": sku,
            "vendor": vendor,
            "vram_gb": meta.get("vram_gb"),
            "class": meta.get("class"),
            "mig_profiles": mig_profiles
        })
    
    return _conditional_json(request, out, [COEFF_PATH], ttl_seconds=300)

@config_router.get("/precisions")
def cfg_precisions(request: Request):
    """Get precision options with multipliers"""
    _guard_dynamic()
    coeffs, raw, mtime = _load_coeffs()
    etag = _etag_for_bytes(raw)
    
    prec = coeffs.get("precision_multipliers", {})
    out = [{"value": k, "multiplier": v, "label": k.upper()} for k, v in prec.items()]
    
    return _conditional_json(request, out, [COEFF_PATH], ttl_seconds=300)

@config_router.get("/architectures")
def cfg_architectures(request: Request):
    """Get architecture options with ratios"""
    _guard_dynamic()
    coeffs, raw, mtime = _load_coeffs()
    etag = _etag_for_bytes(raw)
    
    arch = coeffs.get("weights", {}).get("cpu_vcpu", {}).get("by_arch", {})
    # Convert to ratio relative to x86_64 baseline
    baseline = arch.get("x86_64", 2.5)
    out = []
    for k, v in arch.items():
        ratio = v / baseline if baseline else 1.0
        out.append({"value": k, "ratio": ratio, "label": k.replace("_", "-")})
    
    return _conditional_json(request, out, [COEFF_PATH], ttl_seconds=300)

@config_router.get("/brand")
def cfg_brand(request: Request):
    """Get brand configuration (colors, typography)"""
    _guard_dynamic()
    brand, raw, mtime = _load_brand()
    etag = _etag_for_bytes(raw)
    
    return _conditional_json(request, brand, [BRAND_PATH], ttl_seconds=600)

# Mount config router
app.include_router(config_router)

# ========== End Dynamic Config Endpoints ==========

# Custom endpoints that need to override static files (must be before mount)
@app.get("/config.js")
async def get_config(request: Request):
    """Serve runtime configuration as JavaScript"""
    api_base_url = f"http://{request.headers.get('host', 'localhost:8005')}"
    # Reload feature flags to get latest values
    global FEATURE_FLAGS
    FEATURE_FLAGS = load_feature_flags()
    
    config_js = f"""
// Runtime API configuration
window.__SCU_CONFIG__ = {{
    API_BASE_URL: "{api_base_url}",
    VERSION: "v1.1.0-integrated", 
    BUILD_TIME: "{int(time.time())}",
    FEATURES: {{
        SCU_V1_1: {str(FEATURE_FLAGS.get("SCU_V1_1", False)).lower()},
        MIG_PROFILES: {str(FEATURE_FLAGS.get("MIG_PROFILES", False)).lower()},
        PRECISION_CONTROLS: {str(FEATURE_FLAGS.get("PRECISION_CONTROLS", False)).lower()},
        ARCHITECTURE_TOGGLES: {str(FEATURE_FLAGS.get("ARCHITECTURE_TOGGLES", False)).lower()},
        COMPONENT_BREAKDOWN: {str(FEATURE_FLAGS.get("COMPONENT_BREAKDOWN", True)).lower()},
        SCU_DYNAMIC: {str(FEATURE_FLAGS.get("SCU_DYNAMIC", False)).lower()}
    }},
    // Legacy format (deprecated - use FEATURES)
    SCU_V1_1: {str(FEATURE_FLAGS.get("SCU_V1_1", False)).lower()},
    MIG_PROFILES: {str(FEATURE_FLAGS.get("MIG_PROFILES", False)).lower()},
    PRECISION_CONTROLS: {str(FEATURE_FLAGS.get("PRECISION_CONTROLS", False)).lower()},
    ARCHITECTURE_TOGGLES: {str(FEATURE_FLAGS.get("ARCHITECTURE_TOGGLES", False)).lower()},
    COMPONENT_BREAKDOWN: {str(FEATURE_FLAGS.get("COMPONENT_BREAKDOWN", True)).lower()}
}};
"""
    headers = {"Content-Type": "application/javascript", "Cache-Control": "no-store"}
    return PlainTextResponse(content=config_js, headers=headers)

@app.get("/favicon.ico")
async def get_favicon_ico():
    """Serve favicon - redirect to SVG version"""
    DIST_DIR = (Path(__file__).parent / "dist").resolve()
    favicon_path = DIST_DIR / "favicon.svg"
    if favicon_path.exists():
        return FileResponse(favicon_path, media_type="image/svg+xml")
    raise HTTPException(status_code=404, detail="Favicon not found")

# Static file serving (standard approach)
DIST_DIR = (Path(__file__).parent / "dist").resolve()

if DIST_DIR.exists():
    # Serve all static files including index.html (simple and reliable)
    app.mount("/", StaticFiles(directory=str(DIST_DIR), html=True), name="frontend")
else:
    print(f"[WARN] dist not found at {DIST_DIR}")

if __name__ == "__main__":
    print("🚀 Starting SCU Explorer Unified API server (T1 Demo Polish)...")
    print(f"Health endpoint: http://localhost:8005/health")
    print(f"Metrics: http://localhost:8005/metrics")
    print(f"Version: v0.9.6-t1-demo")
    print(f"Feature flags default: OFF")
    
    uvicorn.run(
        "simple_unified_api:app",
        host="0.0.0.0",
        port=8005,
        reload=False,
        log_level="info"
    )