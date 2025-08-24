"""Prometheus metrics for SCU Explorer API"""

from prometheus_client import Counter, generate_latest, CONTENT_TYPE_LATEST
from fastapi import Response
from fastapi.routing import APIRouter

# Define metrics
wem_requests_total = Counter(
    "wem_coefficient_requests_total",
    "Total WEM coefficient API requests",
    ["domain", "status"]
)

stale_price_served_total = Counter(
    "stale_price_served_total", 
    "Total stale price responses served",
    ["tier", "age_category"]
)

model_hash_lookups_total = Counter(
    "model_hash_lookups_total",
    "Total model hash lookup requests",
    ["hash_type", "found"]
)

price_cache_hits_total = Counter(
    "price_cache_hits_total",
    "Total price cache hits",
    ["provider", "hit_miss"]
)

scu_calculations_total = Counter(
    "scu_calculations_total",
    "Total SCU calculation requests",
    ["endpoint", "status"]
)

api_requests_total = Counter(
    "api_requests_total",
    "Total API requests",
    ["method", "endpoint", "status_code"]
)

# Router for metrics endpoint
metrics_router = APIRouter()

@metrics_router.get("/metrics")
def get_metrics():
    """Prometheus metrics endpoint"""
    metrics_data = generate_latest()
    return Response(
        content=metrics_data,
        media_type=CONTENT_TYPE_LATEST
    )

# Helper functions for incrementing metrics
def increment_wem_request(domain: str, status: str = "success"):
    """Increment WEM coefficient request counter"""
    wem_requests_total.labels(domain=domain, status=status).inc()

def increment_stale_price(tier: str, age_seconds: int):
    """Increment stale price served counter"""
    if age_seconds < 300:
        age_category = "fresh"
    elif age_seconds < 1800:
        age_category = "stale"
    else:
        age_category = "very_stale"
    stale_price_served_total.labels(tier=tier, age_category=age_category).inc()

def increment_model_hash_lookup(hash_type: str, found: bool):
    """Increment model hash lookup counter"""
    model_hash_lookups_total.labels(hash_type=hash_type, found=str(found).lower()).inc()

def increment_price_cache(provider: str, hit: bool):
    """Increment price cache hit counter"""
    hit_miss = "hit" if hit else "miss"
    price_cache_hits_total.labels(provider=provider, hit_miss=hit_miss).inc()

def increment_scu_calculation(endpoint: str, status: str = "success"):
    """Increment SCU calculation counter"""
    scu_calculations_total.labels(endpoint=endpoint, status=status).inc()

def increment_api_request(method: str, endpoint: str, status_code: int):
    """Increment general API request counter"""
    api_requests_total.labels(method=method, endpoint=endpoint, status_code=str(status_code)).inc()