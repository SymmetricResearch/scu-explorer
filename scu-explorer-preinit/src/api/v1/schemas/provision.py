"""
Pydantic schemas for provision context API
"""
from typing import Dict, List, Any, Optional
from pydantic import BaseModel, Field


class InstanceContext(BaseModel):
    """Individual instance context data"""
    
    sku: str = Field(
        description="Instance SKU identifier",
        example="m5.large"
    )
    
    cpuMultiplier: float = Field(
        description="CPU provisioning multiplier (0.5-4.0)",
        ge=0.5,
        le=4.0,
        example=1.0
    )
    
    netBwMultiplier: float = Field(
        description="Network bandwidth multiplier (0.5-4.0)", 
        ge=0.5,
        le=4.0,
        example=1.0
    )
    
    price_fresh: bool = Field(
        description="Whether pricing data is considered fresh",
        example=True
    )
    
    price_age_hours: int = Field(
        description="Age of pricing data in hours",
        ge=0,
        example=2
    )
    
    price_tier: str = Field(
        description="User pricing tier",
        example="PRO"
    )


class ProvisionRequest(BaseModel):
    """Request schema for provision context"""
    
    skus: Optional[List[str]] = Field(
        default=None,
        description="List of instance SKUs to get context for",
        example=["m5.large", "c5.xlarge"]
    )
    
    auth: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Authentication context for tier determination",
        example={"user_tier": "PRO"}
    )


class ProvisionContextResponse(BaseModel):
    """Response schema for provision context endpoint"""
    
    instances: List[InstanceContext] = Field(
        description="List of instance contexts with multipliers and pricing info",
        example=[{
            "sku": "m5.large",
            "cpuMultiplier": 1.0,
            "netBwMultiplier": 1.0,
            "price_fresh": True,
            "price_age_hours": 2,
            "price_tier": "PRO"
        }]
    )
    
    # Backward compatibility fields
    cpu_multiplier: float = Field(
        description="Default CPU provisioning multiplier",
        example=1.0
    )
    
    net_bw_multiplier: float = Field(
        description="Default network bandwidth multiplier", 
        example=1.0
    )
    
    memory_multiplier: float = Field(
        description="Default memory provisioning multiplier",
        example=1.0
    )
    
    price_fresh: bool = Field(
        description="Overall pricing freshness status",
        example=True
    )
    
    price_age_minutes: int = Field(
        description="Average age of pricing data in minutes",
        example=15
    )
    
    slider_config: Dict[str, Any] = Field(
        description="Configuration for provision sliders UI",
        example={
            "cpu_range": [0.5, 4.0],
            "net_bw_range": [0.5, 4.0],
            "memory_range": [0.1, 10.0],
            "step_size": 0.1,
            "default_values": {
                "cpu": 1.0,
                "net_bw": 1.0,
                "memory": 1.0
            }
        }
    )
    
    providers_available: List[str] = Field(
        description="List of cloud providers with current pricing",
        example=["aws", "gcp", "azure"]
    )
    
    class Config:
        """Pydantic configuration"""
        schema_extra = {
            "example": {
                "instances": [{
                    "sku": "m5.large",
                    "cpuMultiplier": 1.0,
                    "netBwMultiplier": 1.0,
                    "price_fresh": True,
                    "price_age_hours": 2,
                    "price_tier": "PRO"
                }],
                "cpu_multiplier": 1.0,
                "net_bw_multiplier": 1.0,
                "memory_multiplier": 1.0,
                "price_fresh": True,
                "price_age_minutes": 120,
                "slider_config": {
                    "cpu_range": [0.5, 4.0],
                    "net_bw_range": [0.5, 4.0],
                    "memory_range": [0.1, 10.0],
                    "step_size": 0.1,
                    "default_values": {
                        "cpu": 1.0,
                        "net_bw": 1.0,
                        "memory": 1.0
                    }
                },
                "providers_available": ["aws", "gcp", "azure"]
            }
        }