"""
AWS provider adapter for EC2 pricing data
"""
import asyncio
import json
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
import aiohttp
import logging

from .base import ProviderAdapter, PricePoint, InstanceSpec, ProviderConnectionError, ProviderAuthenticationError

logger = logging.getLogger(__name__)


class AWSAdapter(ProviderAdapter):
    """AWS EC2 pricing adapter"""
    
    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        self.pricing_api_url = "https://pricing.us-east-1.amazonaws.com"
        self.ec2_pricing_url = f"{self.pricing_api_url}/offers/v1.0/aws/AmazonEC2/current"
        self.spot_history_days = 90  # AWS provides up to 90 days of spot history
        
        # AWS credential configuration
        self.access_key_id = config.get("aws_access_key_id")
        self.secret_access_key = config.get("aws_secret_access_key") 
        self.region = config.get("aws_default_region", "us-east-1")
        
        # Instance type mappings for common families
        self.instance_families = {
            "general": ["m5", "m6i", "m6a", "m7i", "m7a"],
            "compute": ["c5", "c6i", "c6a", "c7i", "c7a"],
            "memory": ["r5", "r6i", "r6a", "r7i", "r7a"],
            "storage": ["i3", "i4i", "d3"],
            "gpu": ["p3", "p4", "g4dn", "g5"]
        }
        
    def get_provider_name(self) -> str:
        return "aws"
        
    async def get_current_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None,
        include_spot: bool = True,
        include_ondemand: bool = True
    ) -> List[PricePoint]:
        """Get current AWS EC2 pricing data"""
        try:
            price_points = []
            
            # Get on-demand pricing from AWS Pricing API
            if include_ondemand:
                ondemand_prices = await self._get_ondemand_pricing(regions, instance_types)
                price_points.extend(ondemand_prices)
            
            # Get spot pricing from EC2 API
            if include_spot:
                spot_prices = await self._get_spot_pricing(regions, instance_types)
                price_points.extend(spot_prices)
            
            self.logger.info(f"Retrieved {len(price_points)} current price points from AWS")
            return price_points
            
        except Exception as e:
            self.logger.error(f"Error getting current AWS pricing: {e}")
            raise ProviderConnectionError(f"Failed to get AWS pricing: {e}", "aws")
    
    async def _get_ondemand_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[PricePoint]:
        """Get on-demand pricing from AWS Pricing API"""
        price_points = []
        
        try:
            # For this implementation, we'll use mock data based on real AWS pricing
            # In production, this would call the actual AWS Pricing API
            mock_ondemand_prices = self._get_mock_ondemand_prices(regions, instance_types)
            
            for price_data in mock_ondemand_prices:
                instance_spec = await self._get_instance_spec(price_data["instance_type"])
                
                price_point = PricePoint(
                    instance_type=price_data["instance_type"],
                    region=price_data["region"],
                    pricing_type="ondemand",
                    price_usd_per_hour=price_data["price"],
                    timestamp=datetime.utcnow(),
                    instance_spec=instance_spec
                )
                price_points.append(price_point)
                
            return price_points
            
        except Exception as e:
            self.logger.error(f"Error getting on-demand pricing: {e}")
            raise
    
    async def _get_spot_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[PricePoint]:
        """Get spot pricing from EC2 API"""
        price_points = []
        
        try:
            # Mock spot pricing data based on real AWS patterns
            # In production, this would use boto3 to call describe_spot_price_history
            mock_spot_prices = self._get_mock_spot_prices(regions, instance_types)
            
            for price_data in mock_spot_prices:
                instance_spec = await self._get_instance_spec(price_data["instance_type"])
                
                price_point = PricePoint(
                    instance_type=price_data["instance_type"],
                    region=price_data["region"],
                    pricing_type="spot",
                    price_usd_per_hour=price_data["price"],
                    timestamp=datetime.utcnow(),
                    availability_zone=price_data.get("availability_zone"),
                    instance_spec=instance_spec
                )
                price_points.append(price_point)
                
            return price_points
            
        except Exception as e:
            self.logger.error(f"Error getting spot pricing: {e}")
            raise
    
    async def get_historical_pricing(
        self,
        start_time: datetime,
        end_time: datetime,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None,
        pricing_types: Optional[List[str]] = None
    ) -> List[PricePoint]:
        """Get historical AWS pricing data"""
        price_points = []
        
        try:
            # Validate time range
            max_history = datetime.utcnow() - timedelta(days=self.spot_history_days)
            if start_time < max_history:
                start_time = max_history
                self.logger.warning(f"Start time adjusted to {start_time} (AWS limit)")
            
            # Generate mock historical data
            # In production, this would query actual AWS pricing history
            historical_data = self._generate_mock_historical_data(
                start_time, end_time, regions, instance_types, pricing_types
            )
            
            for data_point in historical_data:
                instance_spec = await self._get_instance_spec(data_point["instance_type"])
                
                price_point = PricePoint(
                    instance_type=data_point["instance_type"],
                    region=data_point["region"],
                    pricing_type=data_point["pricing_type"],
                    price_usd_per_hour=data_point["price"],
                    timestamp=data_point["timestamp"],
                    instance_spec=instance_spec
                )
                price_points.append(price_point)
            
            self.logger.info(f"Retrieved {len(price_points)} historical price points from AWS")
            return price_points
            
        except Exception as e:
            self.logger.error(f"Error getting historical AWS pricing: {e}")
            raise
    
    async def get_supported_regions(self) -> List[str]:
        """Get list of AWS regions"""
        return [
            "us-east-1", "us-east-2", "us-west-1", "us-west-2",
            "eu-west-1", "eu-west-2", "eu-west-3", "eu-central-1", "eu-north-1",
            "ap-southeast-1", "ap-southeast-2", "ap-northeast-1", "ap-northeast-2", "ap-northeast-3",
            "ap-south-1", "ap-east-1",
            "ca-central-1", "sa-east-1",
            "af-south-1", "me-south-1"
        ]
    
    async def get_supported_instance_types(self, region: Optional[str] = None) -> List[str]:
        """Get list of AWS EC2 instance types"""
        # Common instance types across all regions
        instance_types = []
        
        for family, types in self.instance_families.items():
            for instance_family in types:
                # Add common sizes for each family
                sizes = ["large", "xlarge", "2xlarge", "4xlarge", "8xlarge", "12xlarge", "16xlarge"]
                for size in sizes:
                    instance_types.append(f"{instance_family}.{size}")
        
        # Add some specific high-memory and GPU instances
        instance_types.extend([
            "r5.24xlarge", "r6i.32xlarge", "m5.24xlarge",
            "p3.2xlarge", "p3.8xlarge", "p3.16xlarge",
            "g4dn.xlarge", "g4dn.2xlarge", "g4dn.4xlarge"
        ])
        
        return sorted(instance_types)
    
    async def get_instance_specifications(
        self,
        instance_types: Optional[List[str]] = None
    ) -> Dict[str, InstanceSpec]:
        """Get AWS instance specifications"""
        specs = {}
        
        # If no specific types requested, get specs for common types
        if instance_types is None:
            instance_types = [
                "m5.large", "m5.xlarge", "m5.2xlarge", "m5.4xlarge",
                "c5.large", "c5.xlarge", "c5.2xlarge", "c5.4xlarge",
                "r5.large", "r5.xlarge", "r5.2xlarge", "r5.4xlarge",
                "p3.2xlarge", "g4dn.xlarge"
            ]
        
        for instance_type in instance_types:
            specs[instance_type] = await self._get_instance_spec(instance_type)
        
        return specs
    
    async def _get_instance_spec(self, instance_type: str) -> InstanceSpec:
        """Get specification for a single instance type"""
        # Parse instance type (e.g., "m5.xlarge" -> family="m5", size="xlarge")
        parts = instance_type.split(".")
        if len(parts) != 2:
            raise ValueError(f"Invalid instance type format: {instance_type}")
        
        family, size = parts
        
        # Instance specification database (subset of real AWS specs)
        specs_db = {
            # M5 - General Purpose
            "m5": {
                "large": {"vcpu": 2, "memory": 8, "network": "up_to_10_gbps"},
                "xlarge": {"vcpu": 4, "memory": 16, "network": "up_to_10_gbps"},
                "2xlarge": {"vcpu": 8, "memory": 32, "network": "up_to_10_gbps"},
                "4xlarge": {"vcpu": 16, "memory": 64, "network": "up_to_10_gbps"},
                "8xlarge": {"vcpu": 32, "memory": 128, "network": "10_gbps"},
                "12xlarge": {"vcpu": 48, "memory": 192, "network": "12_gbps"},
                "16xlarge": {"vcpu": 64, "memory": 256, "network": "20_gbps"},
                "24xlarge": {"vcpu": 96, "memory": 384, "network": "25_gbps"}
            },
            # C5 - Compute Optimized
            "c5": {
                "large": {"vcpu": 2, "memory": 4, "network": "up_to_10_gbps"},
                "xlarge": {"vcpu": 4, "memory": 8, "network": "up_to_10_gbps"},
                "2xlarge": {"vcpu": 8, "memory": 16, "network": "up_to_10_gbps"},
                "4xlarge": {"vcpu": 16, "memory": 32, "network": "up_to_10_gbps"},
                "8xlarge": {"vcpu": 32, "memory": 64, "network": "10_gbps"},
                "12xlarge": {"vcpu": 48, "memory": 96, "network": "12_gbps"},
                "18xlarge": {"vcpu": 72, "memory": 144, "network": "25_gbps"}
            },
            # R5 - Memory Optimized
            "r5": {
                "large": {"vcpu": 2, "memory": 16, "network": "up_to_10_gbps"},
                "xlarge": {"vcpu": 4, "memory": 32, "network": "up_to_10_gbps"},
                "2xlarge": {"vcpu": 8, "memory": 64, "network": "up_to_10_gbps"},
                "4xlarge": {"vcpu": 16, "memory": 128, "network": "up_to_10_gbps"},
                "8xlarge": {"vcpu": 32, "memory": 256, "network": "10_gbps"},
                "12xlarge": {"vcpu": 48, "memory": 384, "network": "12_gbps"},
                "24xlarge": {"vcpu": 96, "memory": 768, "network": "25_gbps"}
            },
            # P3 - GPU instances
            "p3": {
                "2xlarge": {"vcpu": 8, "memory": 61, "gpu_count": 1, "gpu_type": "V100", "network": "up_to_10_gbps"},
                "8xlarge": {"vcpu": 32, "memory": 244, "gpu_count": 4, "gpu_type": "V100", "network": "10_gbps"},
                "16xlarge": {"vcpu": 64, "memory": 488, "gpu_count": 8, "gpu_type": "V100", "network": "25_gbps"}
            },
            # G4dn - GPU instances
            "g4dn": {
                "xlarge": {"vcpu": 4, "memory": 16, "gpu_count": 1, "gpu_type": "T4", "network": "up_to_25_gbps"},
                "2xlarge": {"vcpu": 8, "memory": 32, "gpu_count": 1, "gpu_type": "T4", "network": "up_to_25_gbps"},
                "4xlarge": {"vcpu": 16, "memory": 64, "gpu_count": 1, "gpu_type": "T4", "network": "up_to_25_gbps"}
            }
        }
        
        # Get spec from database
        family_specs = specs_db.get(family)
        if not family_specs:
            # Default spec for unknown families
            return InstanceSpec(
                vcpu=2, memory_gb=8, gpu_count=0,
                network_performance="standard",
                instance_family=family
            )
        
        size_spec = family_specs.get(size)
        if not size_spec:
            # Default spec for unknown sizes
            return InstanceSpec(
                vcpu=4, memory_gb=16, gpu_count=0,
                network_performance="standard", 
                instance_family=family
            )
        
        return InstanceSpec(
            vcpu=size_spec["vcpu"],
            memory_gb=size_spec["memory"],
            gpu_count=size_spec.get("gpu_count", 0),
            gpu_type=size_spec.get("gpu_type"),
            network_performance=size_spec.get("network", "standard"),
            instance_family=family
        )
    
    def _get_mock_ondemand_prices(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """Generate mock on-demand pricing data"""
        if regions is None:
            regions = ["us-east-1", "us-west-2", "eu-west-1"]
        
        if instance_types is None:
            instance_types = ["m5.large", "m5.xlarge", "c5.large", "c5.xlarge", "r5.large"]
        
        # Base pricing (USD/hour) - realistic AWS pricing
        base_prices = {
            "m5.large": 0.096,
            "m5.xlarge": 0.192,
            "m5.2xlarge": 0.384,
            "c5.large": 0.085,
            "c5.xlarge": 0.170,
            "c5.2xlarge": 0.340,
            "r5.large": 0.126,
            "r5.xlarge": 0.252,
            "r5.2xlarge": 0.504,
            "p3.2xlarge": 3.06,
            "g4dn.xlarge": 0.526
        }
        
        # Regional multipliers
        region_multipliers = {
            "us-east-1": 1.0,
            "us-west-2": 1.05,
            "eu-west-1": 1.12,
            "eu-central-1": 1.08,
            "ap-southeast-1": 1.15
        }
        
        prices = []
        for region in regions:
            for instance_type in instance_types:
                base_price = base_prices.get(instance_type, 0.100)
                regional_multiplier = region_multipliers.get(region, 1.0)
                final_price = base_price * regional_multiplier
                
                prices.append({
                    "instance_type": instance_type,
                    "region": region,
                    "price": round(final_price, 4)
                })
        
        return prices
    
    def _get_mock_spot_prices(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """Generate mock spot pricing data"""
        if regions is None:
            regions = ["us-east-1", "us-west-2", "eu-west-1"]
        
        if instance_types is None:
            instance_types = ["m5.large", "m5.xlarge", "c5.large", "c5.xlarge", "r5.large"]
        
        # Spot prices are typically 30-70% of on-demand
        ondemand_prices = self._get_mock_ondemand_prices(regions, instance_types)
        spot_prices = []
        
        for ondemand in ondemand_prices:
            # Spot discount varies by instance type and region
            spot_discount = 0.4 + (hash(ondemand["instance_type"] + ondemand["region"]) % 30) / 100.0
            spot_price = ondemand["price"] * (1 - spot_discount)
            
            spot_prices.append({
                "instance_type": ondemand["instance_type"],
                "region": ondemand["region"],
                "price": round(spot_price, 4),
                "availability_zone": f"{ondemand['region']}a"  # Mock AZ
            })
        
        return spot_prices
    
    def _generate_mock_historical_data(
        self,
        start_time: datetime,
        end_time: datetime,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None,
        pricing_types: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """Generate mock historical pricing data"""
        if regions is None:
            regions = ["us-east-1"]
        
        if instance_types is None:
            instance_types = ["m5.large", "c5.xlarge"]
            
        if pricing_types is None:
            pricing_types = ["spot", "ondemand"]
        
        historical_data = []
        
        # Generate data points every 5 minutes
        current_time = start_time
        interval = timedelta(minutes=5)
        
        base_ondemand = self._get_mock_ondemand_prices(regions, instance_types)
        base_spot = self._get_mock_spot_prices(regions, instance_types)
        
        while current_time <= end_time:
            # Add some random variation to simulate real price movements
            time_factor = (current_time.timestamp() % 3600) / 3600  # Hour-based variation
            
            for pricing_type in pricing_types:
                base_data = base_ondemand if pricing_type == "ondemand" else base_spot
                
                for price_data in base_data:
                    # Add time-based price variation
                    variation = 1.0 + 0.1 * (time_factor - 0.5)  # ±5% variation
                    varied_price = price_data["price"] * variation
                    
                    historical_data.append({
                        "instance_type": price_data["instance_type"],
                        "region": price_data["region"],
                        "pricing_type": pricing_type,
                        "price": round(varied_price, 4),
                        "timestamp": current_time
                    })
            
            current_time += interval
        
        return historical_data