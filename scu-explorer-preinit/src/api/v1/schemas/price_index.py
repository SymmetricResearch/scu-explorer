"""
Pydantic schemas for Price-Quote Index API endpoints
"""
from typing import Dict, List, Optional, Union
from pydantic import BaseModel, Field
from datetime import datetime
from enum import Enum


class DomainType(str, Enum):
    """Supported SCU domain types"""
    ML_TRAINING = "ml-training"
    HPC = "hpc"
    WEB_SERVICE = "web-service"
    GENERAL = "general"


class Region(str, Enum):
    """Supported cloud regions"""
    US_EAST_1 = "us-east-1"
    US_WEST_2 = "us-west-2"
    EU_WEST_1 = "eu-west-1"
    EU_CENTRAL_1 = "eu-central-1"
    AP_SOUTHEAST_1 = "ap-southeast-1"
    AP_NORTHEAST_1 = "ap-northeast-1"


class CloudProvider(str, Enum):
    """Supported cloud providers"""
    AWS = "aws"
    AZURE = "azure"
    GCP = "gcp"


class ProviderPricing(BaseModel):
    """Pricing data for a single cloud provider"""
    spot: float = Field(
        description="Spot instance price in USD per SCU-hour",
        ge=0.0,
        example=0.1298
    )
    ondemand: float = Field(
        description="On-demand instance price in USD per SCU-hour", 
        ge=0.0,
        example=0.2012
    )


class PriceIndexRequest(BaseModel):
    """Request schema for price index endpoint"""
    domain: Optional[DomainType] = Field(
        default=DomainType.GENERAL,
        description="Domain for SCU normalization",
        example="ml-training"
    )
    region: Optional[Region] = Field(
        default=None,
        description="Cloud region filter",
        example="us-east-1"
    )
    providers: Optional[List[CloudProvider]] = Field(
        default=None,
        description="List of cloud providers to include",
        example=["aws", "azure", "gcp"]
    )
    include_historical: Optional[bool] = Field(
        default=False,
        description="Include historical trend data in response"
    )


class PriceIndexResponse(BaseModel):
    """Response schema for price index endpoint"""
    domain: str = Field(
        description="Domain used for SCU normalization",
        example="ml-training"
    )
    region: Optional[str] = Field(
        description="Region filter applied (if any)",
        example="us-east-1"
    )
    timestamp: datetime = Field(
        description="Timestamp of price data",
        example="2025-08-05T14:25:00Z"
    )
    spotIndexUsdPerScuH: float = Field(
        description="Spot price index in USD per SCU-hour",
        ge=0.0,
        example=0.1342
    )
    ondemandIndexUsdPerScuH: float = Field(
        description="On-demand price index in USD per SCU-hour",
        ge=0.0,
        example=0.2087
    )
    providers: Dict[str, ProviderPricing] = Field(
        description="Per-provider pricing breakdown",
        example={
            "aws": {"spot": 0.1298, "ondemand": 0.2012},
            "azure": {"spot": 0.1387, "ondemand": 0.2152},
            "gcp": {"spot": 0.1341, "ondemand": 0.2098}
        }
    )
    coeff_sha: str = Field(
        description="SHA-256 hash of normalization coefficients",
        min_length=4,
        max_length=64,
        example="b79e1a2c3d4e5f6789abcdef0123456789abcdef0123456789abcdef01234567"
    )
    dataset_sha: str = Field(
        description="SHA-256 hash of source price dataset",
        min_length=4,
        max_length=64,
        example="8a4e5b2c9d1f6e3780bcadef4567890123456789abcdef0123456789abcdef01"
    )
    cache_ttl_seconds: int = Field(
        description="TTL for cached data in seconds",
        example=900
    )
    data_freshness_minutes: int = Field(
        description="Age of source data in minutes",
        ge=0,
        example=3
    )

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class QuoteHistoryRequest(BaseModel):
    """Request schema for quote history endpoint"""
    domain: Optional[DomainType] = Field(
        default=DomainType.GENERAL,
        description="Domain for SCU normalization"
    )
    region: Optional[Region] = Field(
        default=None,
        description="Cloud region filter"
    )
    provider: Optional[CloudProvider] = Field(
        default=None,
        description="Cloud provider filter"
    )
    pricing_type: Optional[str] = Field(
        default=None,
        description="Pricing type filter (spot/ondemand)",
        pattern="^(spot|ondemand)$"
    )
    hours_back: int = Field(
        default=24,
        ge=1,
        le=168,  # Max 7 days
        description="Number of hours of history to retrieve"
    )
    granularity: str = Field(
        default="5min",
        description="Data granularity",
        pattern="^(5min|15min|1hour|1day)$"
    )


class QuoteDataPoint(BaseModel):
    """Single quote data point in history"""
    timestamp: datetime = Field(
        description="Timestamp of the quote"
    )
    spotIndexUsdPerScuH: float = Field(
        description="Spot price index at this timestamp",
        ge=0.0
    )
    ondemandIndexUsdPerScuH: float = Field(
        description="On-demand price index at this timestamp",
        ge=0.0
    )
    providers: Dict[str, ProviderPricing] = Field(
        description="Provider-specific pricing at this timestamp"
    )

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class QuoteHistoryResponse(BaseModel):
    """Response schema for quote history endpoint"""
    domain: str = Field(description="Domain used for query")
    region: Optional[str] = Field(description="Region filter applied")
    provider: Optional[str] = Field(description="Provider filter applied")
    pricing_type: Optional[str] = Field(description="Pricing type filter applied")
    granularity: str = Field(description="Data granularity")
    data_points: List[QuoteDataPoint] = Field(
        description="Historical quote data points"
    )
    total_points: int = Field(
        description="Total number of data points returned",
        ge=0
    )
    query_timestamp: datetime = Field(
        description="Timestamp when query was executed"
    )
    oldest_point: Optional[datetime] = Field(
        description="Timestamp of oldest data point"
    )
    newest_point: Optional[datetime] = Field(
        description="Timestamp of newest data point"
    )

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class HealthCheckResponse(BaseModel):
    """Health check response schema"""
    status: str = Field(
        description="Service health status",
        example="healthy"
    )
    timestamp: datetime = Field(
        description="Health check timestamp"
    )
    version: str = Field(
        description="API version",
        example="1.0.0"
    )
    services: Dict[str, str] = Field(
        description="Status of dependent services",
        example={
            "redis": "healthy",
            "database": "healthy",
            "providers": "healthy"
        }
    )

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class MetricsResponse(BaseModel):
    """Metrics response schema"""
    api_requests_total: int = Field(description="Total API requests")
    api_requests_per_second: float = Field(description="Current RPS")
    cache_hit_rate: float = Field(description="Redis cache hit rate")
    avg_response_time_ms: float = Field(description="Average response time")
    p95_response_time_ms: float = Field(description="95th percentile response time")
    provider_update_lag_minutes: Dict[str, int] = Field(
        description="Provider data update lag in minutes"
    )
    active_connections: int = Field(description="Active connections count")
    redis_memory_usage_mb: float = Field(description="Redis memory usage")