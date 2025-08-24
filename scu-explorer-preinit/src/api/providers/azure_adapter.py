"""
Azure provider adapter for VM pricing data
"""
import asyncio
import json
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
import aiohttp
import logging

from .base import ProviderAdapter, PricePoint, InstanceSpec, ProviderConnectionError, ProviderAuthenticationError

logger = logging.getLogger(__name__)


class AzureAdapter(ProviderAdapter):
    """Azure VM pricing adapter"""
    
    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        self.pricing_api_url = "https://prices.azure.com/api/retail/prices"
        self.spot_history_days = 30  # Azure provides limited spot history
        
        # Azure credential configuration
        self.subscription_id = config.get("azure_subscription_id")
        self.client_id = config.get("azure_client_id")
        self.client_secret = config.get("azure_client_secret")
        self.tenant_id = config.get("azure_tenant_id")
        
        # VM series mappings for common families
        self.vm_families = {
            "general": ["D", "Dv2", "Dv3", "Dv4", "Dv5"],
            "compute": ["F", "Fv2", "Fx"],
            "memory": ["E", "Ev3", "Ev4", "Ev5", "M"],
            "storage": ["L", "Lv2", "Lv3"],
            "gpu": ["NC", "ND", "NV"]
        }
        
    def get_provider_name(self) -> str:
        return "azure"
        
    async def get_current_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None,
        include_spot: bool = True,
        include_ondemand: bool = True
    ) -> List[PricePoint]:
        """Get current Azure VM pricing data"""
        try:
            price_points = []
            
            # Get regular (pay-as-you-go) pricing
            if include_ondemand:
                payg_prices = await self._get_payg_pricing(regions, instance_types)
                price_points.extend(payg_prices)
            
            # Get spot pricing
            if include_spot:
                spot_prices = await self._get_spot_pricing(regions, instance_types)
                price_points.extend(spot_prices)
            
            self.logger.info(f"Retrieved {len(price_points)} current price points from Azure")
            return price_points
            
        except Exception as e:
            self.logger.error(f"Error getting current Azure pricing: {e}")
            raise ProviderConnectionError(f"Failed to get Azure pricing: {e}", "azure")
    
    async def _get_payg_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[PricePoint]:
        """Get pay-as-you-go pricing from Azure Retail Prices API"""
        price_points = []
        
        try:
            # For this implementation, we'll use mock data based on real Azure pricing
            # In production, this would call the actual Azure Retail Prices API
            mock_payg_prices = self._get_mock_payg_prices(regions, instance_types)
            
            for price_data in mock_payg_prices:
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
            self.logger.error(f"Error getting pay-as-you-go pricing: {e}")
            raise
    
    async def _get_spot_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[PricePoint]:
        """Get spot pricing from Azure API"""
        price_points = []
        
        try:
            # Mock spot pricing data based on real Azure patterns
            # In production, this would use Azure SDK to get actual spot prices
            mock_spot_prices = self._get_mock_spot_prices(regions, instance_types)
            
            for price_data in mock_spot_prices:
                instance_spec = await self._get_instance_spec(price_data["instance_type"])
                
                price_point = PricePoint(
                    instance_type=price_data["instance_type"],
                    region=price_data["region"],
                    pricing_type="spot",
                    price_usd_per_hour=price_data["price"],
                    timestamp=datetime.utcnow(),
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
        """Get historical Azure pricing data"""
        price_points = []
        
        try:
            # Validate time range
            max_history = datetime.utcnow() - timedelta(days=self.spot_history_days)
            if start_time < max_history:
                start_time = max_history
                self.logger.warning(f"Start time adjusted to {start_time} (Azure limit)")
            
            # Generate mock historical data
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
            
            self.logger.info(f"Retrieved {len(price_points)} historical price points from Azure")
            return price_points
            
        except Exception as e:
            self.logger.error(f"Error getting historical Azure pricing: {e}")
            raise
    
    async def get_supported_regions(self) -> List[str]:
        """Get list of Azure regions"""
        return [
            "eastus", "eastus2", "westus", "westus2", "westus3", "centralus",
            "northcentralus", "southcentralus", "westcentralus",
            "canadacentral", "canadaeast",
            "brazilsouth",
            "northeurope", "westeurope", "ukwest", "uksouth",
            "francecentral", "germanywestcentral", "norwayeast", "switzerlandnorth",
            "eastasia", "southeastasia", "japaneast", "japanwest",
            "australiaeast", "australiasoutheast",
            "centralindia", "southindia", "koreacentral"
        ]
    
    async def get_supported_instance_types(self, region: Optional[str] = None) -> List[str]:
        """Get list of Azure VM sizes"""
        vm_sizes = []
        
        # Standard D-series (General purpose)
        d_sizes = ["D2s_v3", "D4s_v3", "D8s_v3", "D16s_v3", "D32s_v3", "D48s_v3", "D64s_v3"]
        vm_sizes.extend(d_sizes)
        
        # Standard F-series (Compute optimized)
        f_sizes = ["F2s_v2", "F4s_v2", "F8s_v2", "F16s_v2", "F32s_v2", "F48s_v2", "F64s_v2", "F72s_v2"]
        vm_sizes.extend(f_sizes)
        
        # Standard E-series (Memory optimized)
        e_sizes = ["E2s_v3", "E4s_v3", "E8s_v3", "E16s_v3", "E32s_v3", "E48s_v3", "E64s_v3"]
        vm_sizes.extend(e_sizes)
        
        # GPU instances
        gpu_sizes = ["NC6s_v3", "NC12s_v3", "NC24s_v3", "ND6s", "ND12s", "ND24s"]
        vm_sizes.extend(gpu_sizes)
        
        return sorted(vm_sizes)
    
    async def get_instance_specifications(
        self,
        instance_types: Optional[List[str]] = None
    ) -> Dict[str, InstanceSpec]:
        """Get Azure VM specifications"""
        specs = {}
        
        if instance_types is None:
            instance_types = [
                "D2s_v3", "D4s_v3", "D8s_v3",
                "F2s_v2", "F4s_v2", "F8s_v2",
                "E2s_v3", "E4s_v3", "E8s_v3",
                "NC6s_v3", "ND6s"
            ]
        
        for instance_type in instance_types:
            specs[instance_type] = await self._get_instance_spec(instance_type)
        
        return specs
    
    async def _get_instance_spec(self, instance_type: str) -> InstanceSpec:
        """Get specification for a single Azure VM size"""
        
        # Azure VM specification database (subset of real Azure specs)
        specs_db = {
            # D-series v3 (General Purpose)
            "D2s_v3": {"vcpu": 2, "memory": 8, "network": "moderate"},
            "D4s_v3": {"vcpu": 4, "memory": 16, "network": "moderate"},
            "D8s_v3": {"vcpu": 8, "memory": 32, "network": "high"},
            "D16s_v3": {"vcpu": 16, "memory": 64, "network": "high"},
            "D32s_v3": {"vcpu": 32, "memory": 128, "network": "very_high"},
            "D48s_v3": {"vcpu": 48, "memory": 192, "network": "extremely_high"},
            "D64s_v3": {"vcpu": 64, "memory": 256, "network": "extremely_high"},
            
            # F-series v2 (Compute Optimized)
            "F2s_v2": {"vcpu": 2, "memory": 4, "network": "moderate"},
            "F4s_v2": {"vcpu": 4, "memory": 8, "network": "moderate"},
            "F8s_v2": {"vcpu": 8, "memory": 16, "network": "high"},
            "F16s_v2": {"vcpu": 16, "memory": 32, "network": "high"},
            "F32s_v2": {"vcpu": 32, "memory": 64, "network": "very_high"},
            "F48s_v2": {"vcpu": 48, "memory": 96, "network": "extremely_high"},
            "F64s_v2": {"vcpu": 64, "memory": 128, "network": "extremely_high"},
            "F72s_v2": {"vcpu": 72, "memory": 144, "network": "extremely_high"},
            
            # E-series v3 (Memory Optimized)
            "E2s_v3": {"vcpu": 2, "memory": 16, "network": "moderate"},
            "E4s_v3": {"vcpu": 4, "memory": 32, "network": "moderate"},
            "E8s_v3": {"vcpu": 8, "memory": 64, "network": "high"},
            "E16s_v3": {"vcpu": 16, "memory": 128, "network": "high"},
            "E32s_v3": {"vcpu": 32, "memory": 256, "network": "very_high"},
            "E48s_v3": {"vcpu": 48, "memory": 384, "network": "extremely_high"},
            "E64s_v3": {"vcpu": 64, "memory": 432, "network": "extremely_high"},
            
            # NC-series v3 (GPU)
            "NC6s_v3": {"vcpu": 6, "memory": 112, "gpu_count": 1, "gpu_type": "V100", "network": "moderate"},
            "NC12s_v3": {"vcpu": 12, "memory": 224, "gpu_count": 2, "gpu_type": "V100", "network": "high"},
            "NC24s_v3": {"vcpu": 24, "memory": 448, "gpu_count": 4, "gpu_type": "V100", "network": "very_high"},
            
            # ND-series (GPU)
            "ND6s": {"vcpu": 6, "memory": 112, "gpu_count": 1, "gpu_type": "P40", "network": "moderate"},
            "ND12s": {"vcpu": 12, "memory": 224, "gpu_count": 2, "gpu_type": "P40", "network": "high"},
            "ND24s": {"vcpu": 24, "memory": 448, "gpu_count": 4, "gpu_type": "P40", "network": "very_high"}
        }
        
        spec = specs_db.get(instance_type)
        if not spec:
            # Default spec for unknown instance types
            return InstanceSpec(
                vcpu=2, memory_gb=8, gpu_count=0,
                network_performance="standard",
                instance_family="unknown"
            )
        
        return InstanceSpec(
            vcpu=spec["vcpu"],
            memory_gb=spec["memory"],
            gpu_count=spec.get("gpu_count", 0),
            gpu_type=spec.get("gpu_type"),
            network_performance=spec.get("network", "standard"),
            instance_family=instance_type.split("_")[0] if "_" in instance_type else "unknown"
        )
    
    def _get_mock_payg_prices(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """Generate mock pay-as-you-go pricing data"""
        if regions is None:
            regions = ["eastus", "westus2", "westeurope"]
        
        if instance_types is None:
            instance_types = ["D2s_v3", "D4s_v3", "F2s_v2", "F4s_v2", "E2s_v3"]
        
        # Base pricing (USD/hour) - realistic Azure pricing
        base_prices = {
            "D2s_v3": 0.096,
            "D4s_v3": 0.192,
            "D8s_v3": 0.384,
            "F2s_v2": 0.085,
            "F4s_v2": 0.169,
            "F8s_v2": 0.338,
            "E2s_v3": 0.146,
            "E4s_v3": 0.292,
            "E8s_v3": 0.584,
            "NC6s_v3": 3.168,
            "ND6s": 2.07
        }
        
        # Regional multipliers
        region_multipliers = {
            "eastus": 1.0,
            "eastus2": 1.0,
            "westus": 1.02,
            "westus2": 1.02,
            "westeurope": 1.08,
            "northeurope": 1.08,
            "eastasia": 1.12,
            "southeastasia": 1.12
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
            regions = ["eastus", "westus2", "westeurope"]
        
        if instance_types is None:
            instance_types = ["D2s_v3", "D4s_v3", "F2s_v2", "F4s_v2", "E2s_v3"]
        
        # Spot prices are typically 20-80% of pay-as-you-go
        payg_prices = self._get_mock_payg_prices(regions, instance_types)
        spot_prices = []
        
        for payg in payg_prices:
            # Spot discount varies by instance type and region
            spot_discount = 0.3 + (hash(payg["instance_type"] + payg["region"]) % 40) / 100.0
            spot_price = payg["price"] * (1 - spot_discount)
            
            spot_prices.append({
                "instance_type": payg["instance_type"],
                "region": payg["region"],
                "price": round(spot_price, 4)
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
            regions = ["eastus"]
        
        if instance_types is None:
            instance_types = ["D4s_v3", "F4s_v2"]
            
        if pricing_types is None:
            pricing_types = ["spot", "ondemand"]
        
        historical_data = []
        
        # Generate data points every 5 minutes
        current_time = start_time
        interval = timedelta(minutes=5)
        
        base_payg = self._get_mock_payg_prices(regions, instance_types)
        base_spot = self._get_mock_spot_prices(regions, instance_types)
        
        while current_time <= end_time:
            # Add some random variation to simulate real price movements
            time_factor = (current_time.timestamp() % 3600) / 3600
            
            for pricing_type in pricing_types:
                base_data = base_payg if pricing_type == "ondemand" else base_spot
                
                for price_data in base_data:
                    # Add time-based price variation
                    variation = 1.0 + 0.08 * (time_factor - 0.5)  # ±4% variation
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