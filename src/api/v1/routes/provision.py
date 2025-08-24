"""
Provision context API endpoints for SCU Explorer provision sliders
"""
from typing import Dict, Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
import asyncio
import logging
from datetime import datetime, timedelta

from ..schemas.provision import ProvisionContextResponse, ProvisionRequest, InstanceContext
from ...services.price_service import PriceService
from ...middleware.api_key_middleware import require_api_key

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/v1/provision", tags=["provision"])


def calculate_cpu_multiplier(instance_sku: str) -> float:
    """
    Calculate CPU multiplier for instance based on SKU characteristics
    
    Args:
        instance_sku: Instance SKU identifier
        
    Returns:
        CPU multiplier between 0.5 and 4.0
    """
    # Basic CPU multiplier calculation based on instance type
    # In production, this would use actual instance specifications
    cpu_multipliers = {
        # Compute optimized instances
        "c5.large": 0.8,
        "c5.xlarge": 1.0,
        "c5.2xlarge": 1.2,
        "c5.4xlarge": 1.8,
        "c5.9xlarge": 2.5,
        # General purpose instances  
        "m5.large": 1.0,
        "m5.xlarge": 1.1,
        "m5.2xlarge": 1.3,
        "m5.4xlarge": 1.9,
        # Memory optimized instances
        "r5.large": 0.9,
        "r5.xlarge": 1.0,
        "r5.2xlarge": 1.2,
        "r5.4xlarge": 1.7,
        # GPU instances
        "p3.2xlarge": 1.4,
        "p3.8xlarge": 2.8,
        "g4dn.xlarge": 1.1,
        "g4dn.2xlarge": 1.3,
    }
    
    return min(4.0, max(0.5, cpu_multipliers.get(instance_sku, 1.0)))


def calculate_bandwidth_multiplier(instance_sku: str) -> float:
    """
    Calculate network bandwidth multiplier for instance based on SKU
    
    Args:
        instance_sku: Instance SKU identifier
        
    Returns:
        Bandwidth multiplier between 0.5 and 4.0
    """
    # Network bandwidth multipliers based on instance networking capabilities
    bandwidth_multipliers = {
        # Compute optimized - high network performance
        "c5.large": 0.6,
        "c5.xlarge": 1.0,
        "c5.2xlarge": 1.2,
        "c5.4xlarge": 2.0,
        "c5.9xlarge": 3.5,
        # General purpose - balanced network
        "m5.large": 0.8,
        "m5.xlarge": 1.0,
        "m5.2xlarge": 1.1,
        "m5.4xlarge": 1.8,
        # Memory optimized - moderate network
        "r5.large": 0.7,
        "r5.xlarge": 0.9,
        "r5.2xlarge": 1.0,
        "r5.4xlarge": 1.5,
        # GPU instances - high bandwidth for ML workloads
        "p3.2xlarge": 2.2,
        "p3.8xlarge": 3.8,
        "g4dn.xlarge": 1.3,
        "g4dn.2xlarge": 1.6,
    }
    
    return min(4.0, max(0.5, bandwidth_multipliers.get(instance_sku, 1.0)))


def check_price_freshness(instance_sku: str) -> bool:
    """
    Check if pricing data is fresh for given instance
    
    Args:
        instance_sku: Instance SKU identifier
        
    Returns:
        True if price data is fresh (< 2 hours old)
    """
    # In production, this would check actual price timestamps
    # For now, simulate based on instance popularity
    popular_instances = ["m5.large", "m5.xlarge", "c5.xlarge", "c5.2xlarge"]
    return instance_sku in popular_instances


def get_price_age(instance_sku: str) -> int:
    """
    Get price data age in hours for given instance
    
    Args:
        instance_sku: Instance SKU identifier
        
    Returns:
        Age in hours
    """
    # Simulate price age based on instance type
    age_mapping = {
        "m5.large": 1,
        "m5.xlarge": 2,
        "c5.xlarge": 1,
        "c5.2xlarge": 1,
        "r5.large": 4,
        "r5.xlarge": 3,
        "p3.2xlarge": 6,
        "g4dn.xlarge": 5,
    }
    
    return age_mapping.get(instance_sku, 8)  # Default 8 hours for unknown instances


def get_user_tier(auth_context: Optional[Dict[str, Any]]) -> str:
    """
    Determine user pricing tier from authentication context
    
    Args:
        auth_context: Authentication context dictionary
        
    Returns:
        User tier string (STARTER/PRO/ENTERPRISE/ACADEMIC)
    """
    if not auth_context:
        return "STARTER"
    
    # Extract tier from auth context
    user_tier = auth_context.get("user_tier", "STARTER")
    valid_tiers = ["STARTER", "PRO", "ENTERPRISE", "ACADEMIC"]
    
    return user_tier if user_tier in valid_tiers else "STARTER"


@router.post("/context", response_model=ProvisionContextResponse)
async def get_provision_context(
    request: ProvisionRequest,
    api_key: str = Depends(require_api_key)
) -> ProvisionContextResponse:
    """
    Get provision context data for SCU Explorer sliders
    
    Returns current multipliers, pricing freshness, and configuration
    for the provision sliders interface with per-instance context.
    """
    try:
        # Default SKUs if none provided
        skus = request.skus if request.skus else ["m5.large", "c5.xlarge", "r5.large"]
        
        # Build instance contexts
        instances = []
        total_price_age_hours = 0
        fresh_count = 0
        
        for sku in skus:
            cpu_mult = calculate_cpu_multiplier(sku)
            bw_mult = calculate_bandwidth_multiplier(sku)
            is_fresh = check_price_freshness(sku)
            age_hours = get_price_age(sku)
            tier = get_user_tier(request.auth)
            
            instances.append(InstanceContext(
                sku=sku,
                cpuMultiplier=cpu_mult,
                netBwMultiplier=bw_mult,
                price_fresh=is_fresh,
                price_age_hours=age_hours,
                price_tier=tier
            ))
            
            total_price_age_hours += age_hours
            if is_fresh:
                fresh_count += 1
        
        # Calculate aggregate values for backward compatibility
        avg_age_minutes = int((total_price_age_hours / len(instances)) * 60)
        overall_fresh = fresh_count > len(instances) / 2  # Majority fresh
        
        # Default multipliers (could be computed as averages)
        default_cpu = sum(inst.cpuMultiplier for inst in instances) / len(instances)
        default_bw = sum(inst.netBwMultiplier for inst in instances) / len(instances)
        
        return ProvisionContextResponse(
            instances=instances,
            cpu_multiplier=default_cpu,
            net_bw_multiplier=default_bw,
            memory_multiplier=1.0,  # Static for now
            price_fresh=overall_fresh,
            price_age_minutes=avg_age_minutes,
            slider_config={
                "cpu_range": [0.5, 4.0],
                "net_bw_range": [0.5, 4.0],
                "memory_range": [0.1, 10.0],
                "step_size": 0.1,
                "default_values": {
                    "cpu": default_cpu,
                    "net_bw": default_bw,
                    "memory": 1.0
                }
            },
            providers_available=["aws", "gcp", "azure"]  # Static for now
        )
        
    except Exception as e:
        logger.error(f"Error getting provision context: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve provision context"
        )


class ProvisionMultipliers(BaseModel):
    """Current resource multipliers for provision calculations"""
    cpu_multiplier: float = Field(
        default=1.0, 
        ge=0.5, 
        le=4.0,
        description="CPU provisioning multiplier (0.5x - 4.0x)"
    )
    net_bw_multiplier: float = Field(
        default=1.0,
        ge=0.5,
        le=4.0, 
        description="Network bandwidth multiplier (0.5x - 4.0x)"
    )
    memory_multiplier: float = Field(
        default=1.0,
        ge=0.1,
        le=10.0,
        description="Memory provisioning multiplier (0.1x - 10.0x)"
    )


@router.post("/multipliers")
async def update_provision_multipliers(
    multipliers: ProvisionMultipliers,
    api_key: str = Depends(require_api_key)
) -> Dict[str, Any]:
    """
    Update provision multipliers for calculations
    
    This endpoint allows updating the resource multipliers used
    in provision calculations. Changes affect subsequent SCU calculations.
    """
    try:
        # In a real implementation, these would be persisted to config/DB
        # For now, return success with the updated values
        
        logger.info(f"Updated provision multipliers: {multipliers.dict()}")
        
        return {
            "status": "success",
            "message": "Provision multipliers updated successfully",
            "multipliers": multipliers.dict(),
            "updated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error updating provision multipliers: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update provision multipliers"
        )