from fastapi import APIRouter
from pydantic import BaseModel
import time
import os
import json
from typing import Dict, Any

router = APIRouter()
START_TIME = time.time()

class PriceFreshness(BaseModel):
    tier: str
    age_seconds: int
    fresh: bool

class Health(BaseModel):
    ok: bool
    service: str
    version: str
    build_sha: str
    coeff_sha: str
    dataset_sha: str
    flags: Dict[str, Any]
    price_freshness: PriceFreshness
    uptime_s: int

def _sha_or_unknown(env_key: str, default: str = "unknown") -> str:
    """Get SHA from environment or return default"""
    return os.getenv(env_key, default)

def load_feature_flags() -> Dict[str, Any]:
    """Load feature flags from config file or environment"""
    try:
        flags_file = os.getenv("FEATURE_FLAGS", "flags/dev.json")
        if os.path.exists(flags_file):
            with open(flags_file, 'r') as f:
                return json.load(f)
        else:
            # Return default flags if file doesn't exist
            return {
                "SCU_RANKING_V1": False,
                "TELEMETRY_ENABLED": False,
                "AUTO_CALIBRATION": False,
                "PRICE_INDEX_LIVE": False,
                "REDIS_CACHING": True,
                "JWT_AUTHENTICATION": True,
                "PII_SCRUBBING": True
            }
    except Exception:
        # Fallback to environment variables
        return {
            "SCU_RANKING_V1": os.getenv("SCU_RANKING_V1", "false").lower() == "true",
            "TELEMETRY_ENABLED": os.getenv("TELEMETRY_ENABLED", "false").lower() == "true",
            "AUTO_CALIBRATION": os.getenv("AUTO_CALIBRATION", "false").lower() == "true",
            "PRICE_INDEX_LIVE": os.getenv("PRICE_INDEX_LIVE", "false").lower() == "true",
            "REDIS_CACHING": True,
            "JWT_AUTHENTICATION": True,
            "PII_SCRUBBING": True
        }

def compute_price_freshness() -> tuple[str, int, bool]:
    """Compute price freshness status"""
    # For now, return mock data - in production this would check actual price cache
    tier = os.getenv("PRICE_TIER", "STARTER")
    age_seconds = int(os.getenv("PRICE_AGE_SECONDS", "120"))  # 2 minutes
    fresh = age_seconds < 300  # Fresh if less than 5 minutes old
    return tier, age_seconds, fresh

@router.get("/health", response_model=Health)
def health_check():
    """Health check endpoint with comprehensive system status"""
    flags = load_feature_flags()
    tier, age_s, fresh = compute_price_freshness()
    
    return Health(
        ok=True,
        service="scu-explorer-api",
        version=os.getenv("APP_VERSION", "2.1.0-skeptic"),
        build_sha=_sha_or_unknown("BUILD_SHA", "dev-build"),
        coeff_sha=_sha_or_unknown("COEFF_SHA", "coeff-v1-hash"),
        dataset_sha=_sha_or_unknown("DATASET_SHA", "dataset-v1-hash"),
        flags=flags,
        price_freshness=PriceFreshness(
            tier=tier,
            age_seconds=int(age_s),
            fresh=bool(fresh)
        ),
        uptime_s=int(time.time() - START_TIME)
    )