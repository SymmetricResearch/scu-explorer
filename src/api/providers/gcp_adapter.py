"""
GCP provider adapter for Compute Engine pricing data
"""
import asyncio
import json
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
import aiohttp
import logging

from .base import ProviderAdapter, PricePoint, InstanceSpec, ProviderConnectionError, ProviderAuthenticationError

logger = logging.getLogger(__name__)


class GCPAdapter(ProviderAdapter):
    """GCP Compute Engine pricing adapter"""
    
    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        self.pricing_api_url = "https://cloudbilling.googleapis.com/v1/services/6F81-5844-456A/skus"
        self.compute_api_url = "https://compute.googleapis.com/compute/v1"
        self.spot_history_days = 30  # GCP provides limited preemptible history
        
        # GCP credential configuration
        self.project_id = config.get("gcp_project_id")
        self.service_account_key = config.get("gcp_service_account_key")
        self.credentials_path = config.get("gcp_credentials_path")
        
        # Machine type mappings for common families
        self.machine_families = {
            "general": ["n1", "n2", "n2d", "e2"],
            "compute": ["c2", "c2d", "c3"],
            "memory": ["m1", "m2", "m3"],
            "accelerator": ["a2", "g2"],
            "shared": ["f1", "g1"]
        }
        
    def get_provider_name(self) -> str:
        return "gcp"
        
    async def get_current_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None,
        include_spot: bool = True,
        include_ondemand: bool = True
    ) -> List[PricePoint]:
        """Get current GCP Compute Engine pricing data"""
        try:
            price_points = []
            
            # Get standard (on-demand) pricing
            if include_ondemand:
                standard_prices = await self._get_standard_pricing(regions, instance_types)
                price_points.extend(standard_prices)
            
            # Get preemptible (spot) pricing
            if include_spot:
                preemptible_prices = await self._get_preemptible_pricing(regions, instance_types)
                price_points.extend(preemptible_prices)
            
            self.logger.info(f"Retrieved {len(price_points)} current price points from GCP")
            return price_points
            
        except Exception as e:
            self.logger.error(f"Error getting current GCP pricing: {e}")
            raise ProviderConnectionError(f"Failed to get GCP pricing: {e}", "gcp")
    
    async def _get_standard_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[PricePoint]:
        """Get standard pricing from GCP Cloud Billing API"""
        price_points = []
        
        try:
            # For this implementation, we'll use mock data based on real GCP pricing
            # In production, this would call the actual GCP Cloud Billing API
            mock_standard_prices = self._get_mock_standard_prices(regions, instance_types)
            
            for price_data in mock_standard_prices:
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
            self.logger.error(f"Error getting standard pricing: {e}")
            raise
    
    async def _get_preemptible_pricing(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[PricePoint]:
        """Get preemptible pricing from GCP API"""
        price_points = []
        
        try:
            # Mock preemptible pricing data based on real GCP patterns
            # In production, this would use GCP Client Library to get actual preemptible prices
            mock_preemptible_prices = self._get_mock_preemptible_prices(regions, instance_types)
            
            for price_data in mock_preemptible_prices:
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
            self.logger.error(f"Error getting preemptible pricing: {e}")
            raise
    
    async def get_historical_pricing(
        self,
        start_time: datetime,
        end_time: datetime,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None,
        pricing_types: Optional[List[str]] = None
    ) -> List[PricePoint]:
        """Get historical GCP pricing data"""
        price_points = []
        
        try:
            # Validate time range
            max_history = datetime.utcnow() - timedelta(days=self.spot_history_days)
            if start_time < max_history:
                start_time = max_history
                self.logger.warning(f"Start time adjusted to {start_time} (GCP limit)")
            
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
            
            self.logger.info(f"Retrieved {len(price_points)} historical price points from GCP")
            return price_points
            
        except Exception as e:
            self.logger.error(f"Error getting historical GCP pricing: {e}")
            raise
    
    async def get_supported_regions(self) -> List[str]:
        """Get list of GCP regions"""
        return [
            "us-central1", "us-east1", "us-east4", "us-west1", "us-west2", "us-west3", "us-west4",
            "northamerica-northeast1", "northamerica-northeast2",
            "southamerica-east1", "southamerica-west1",
            "europe-central2", "europe-north1", "europe-west1", "europe-west2", 
            "europe-west3", "europe-west4", "europe-west6", "europe-west8", "europe-west9",
            "asia-east1", "asia-east2", "asia-northeast1", "asia-northeast2", "asia-northeast3",
            "asia-south1", "asia-south2", "asia-southeast1", "asia-southeast2",
            "australia-southeast1", "australia-southeast2"
        ]
    
    async def get_supported_instance_types(self, region: Optional[str] = None) -> List[str]:
        """Get list of GCP machine types"""
        machine_types = []
        
        # N1 series (First generation)
        n1_types = [
            "n1-standard-1", "n1-standard-2", "n1-standard-4", "n1-standard-8",
            "n1-standard-16", "n1-standard-32", "n1-standard-64", "n1-standard-96",
            "n1-highmem-2", "n1-highmem-4", "n1-highmem-8", "n1-highmem-16",
            "n1-highcpu-2", "n1-highcpu-4", "n1-highcpu-8", "n1-highcpu-16"
        ]
        machine_types.extend(n1_types)
        
        # N2 series (Second generation)
        n2_types = [
            "n2-standard-2", "n2-standard-4", "n2-standard-8", "n2-standard-16",
            "n2-standard-32", "n2-standard-48", "n2-standard-64", "n2-standard-80",
            "n2-highmem-2", "n2-highmem-4", "n2-highmem-8", "n2-highmem-16",
            "n2-highcpu-2", "n2-highcpu-4", "n2-highcpu-8", "n2-highcpu-16"
        ]
        machine_types.extend(n2_types)
        
        # C2 series (Compute-optimized)
        c2_types = [
            "c2-standard-4", "c2-standard-8", "c2-standard-16", "c2-standard-30", "c2-standard-60"
        ]
        machine_types.extend(c2_types)
        
        # E2 series (Cost-optimized)
        e2_types = [
            "e2-micro", "e2-small", "e2-medium",
            "e2-standard-2", "e2-standard-4", "e2-standard-8", "e2-standard-16", "e2-standard-32",
            "e2-highmem-2", "e2-highmem-4", "e2-highmem-8", "e2-highmem-16",
            "e2-highcpu-2", "e2-highcpu-4", "e2-highcpu-8", "e2-highcpu-16"
        ]
        machine_types.extend(e2_types)
        
        # A2 series (GPU instances)
        a2_types = [
            "a2-highgpu-1g", "a2-highgpu-2g", "a2-highgpu-4g", "a2-highgpu-8g",
            "a2-megagpu-16g", "a2-ultragpu-1g", "a2-ultragpu-2g", "a2-ultragpu-4g", "a2-ultragpu-8g"
        ]
        machine_types.extend(a2_types)
        
        return sorted(machine_types)
    
    async def get_instance_specifications(
        self,
        instance_types: Optional[List[str]] = None
    ) -> Dict[str, InstanceSpec]:
        """Get GCP machine type specifications"""
        specs = {}
        
        if instance_types is None:
            instance_types = [
                "n1-standard-1", "n1-standard-2", "n1-standard-4",
                "n2-standard-2", "n2-standard-4", "n2-standard-8",
                "c2-standard-4", "c2-standard-8",
                "e2-standard-2", "e2-standard-4",
                "a2-highgpu-1g"
            ]
        
        for instance_type in instance_types:
            specs[instance_type] = await self._get_instance_spec(instance_type)
        
        return specs
    
    async def _get_instance_spec(self, instance_type: str) -> InstanceSpec:
        """Get specification for a single GCP machine type"""
        
        # GCP machine type specification database
        specs_db = {
            # N1 Standard
            "n1-standard-1": {"vcpu": 1, "memory": 3.75, "network": "standard"},
            "n1-standard-2": {"vcpu": 2, "memory": 7.5, "network": "standard"},
            "n1-standard-4": {"vcpu": 4, "memory": 15, "network": "standard"},
            "n1-standard-8": {"vcpu": 8, "memory": 30, "network": "standard"},
            "n1-standard-16": {"vcpu": 16, "memory": 60, "network": "high"},
            "n1-standard-32": {"vcpu": 32, "memory": 120, "network": "high"},
            "n1-standard-64": {"vcpu": 64, "memory": 240, "network": "very_high"},
            "n1-standard-96": {"vcpu": 96, "memory": 360, "network": "very_high"},
            
            # N1 High-memory
            "n1-highmem-2": {"vcpu": 2, "memory": 13, "network": "standard"},
            "n1-highmem-4": {"vcpu": 4, "memory": 26, "network": "standard"},
            "n1-highmem-8": {"vcpu": 8, "memory": 52, "network": "standard"},
            "n1-highmem-16": {"vcpu": 16, "memory": 104, "network": "high"},
            
            # N1 High-CPU
            "n1-highcpu-2": {"vcpu": 2, "memory": 1.8, "network": "standard"},
            "n1-highcpu-4": {"vcpu": 4, "memory": 3.6, "network": "standard"},
            "n1-highcpu-8": {"vcpu": 8, "memory": 7.2, "network": "standard"},
            "n1-highcpu-16": {"vcpu": 16, "memory": 14.4, "network": "high"},
            
            # N2 Standard
            "n2-standard-2": {"vcpu": 2, "memory": 8, "network": "standard"},
            "n2-standard-4": {"vcpu": 4, "memory": 16, "network": "standard"},
            "n2-standard-8": {"vcpu": 8, "memory": 32, "network": "standard"},
            "n2-standard-16": {"vcpu": 16, "memory": 64, "network": "high"},
            "n2-standard-32": {"vcpu": 32, "memory": 128, "network": "high"},
            "n2-standard-48": {"vcpu": 48, "memory": 192, "network": "very_high"},
            "n2-standard-64": {"vcpu": 64, "memory": 256, "network": "very_high"},
            "n2-standard-80": {"vcpu": 80, "memory": 320, "network": "very_high"},
            
            # N2 High-memory
            "n2-highmem-2": {"vcpu": 2, "memory": 16, "network": "standard"},
            "n2-highmem-4": {"vcpu": 4, "memory": 32, "network": "standard"},
            "n2-highmem-8": {"vcpu": 8, "memory": 64, "network": "standard"},
            "n2-highmem-16": {"vcpu": 16, "memory": 128, "network": "high"},
            
            # C2 (Compute-optimized)
            "c2-standard-4": {"vcpu": 4, "memory": 16, "network": "high"},
            "c2-standard-8": {"vcpu": 8, "memory": 32, "network": "high"},
            "c2-standard-16": {"vcpu": 16, "memory": 64, "network": "high"},
            "c2-standard-30": {"vcpu": 30, "memory": 120, "network": "very_high"},
            "c2-standard-60": {"vcpu": 60, "memory": 240, "network": "very_high"},
            
            # E2 (Cost-optimized)
            "e2-micro": {"vcpu": 0.25, "memory": 1, "network": "low"},
            "e2-small": {"vcpu": 0.5, "memory": 2, "network": "low"},
            "e2-medium": {"vcpu": 1, "memory": 4, "network": "standard"},
            "e2-standard-2": {"vcpu": 2, "memory": 8, "network": "standard"},
            "e2-standard-4": {"vcpu": 4, "memory": 16, "network": "standard"},
            "e2-standard-8": {"vcpu": 8, "memory": 32, "network": "standard"},
            "e2-standard-16": {"vcpu": 16, "memory": 64, "network": "high"},
            "e2-standard-32": {"vcpu": 32, "memory": 128, "network": "high"},
            
            # A2 (GPU instances)
            "a2-highgpu-1g": {"vcpu": 12, "memory": 85, "gpu_count": 1, "gpu_type": "A100", "network": "high"},
            "a2-highgpu-2g": {"vcpu": 24, "memory": 170, "gpu_count": 2, "gpu_type": "A100", "network": "high"},
            "a2-highgpu-4g": {"vcpu": 48, "memory": 340, "gpu_count": 4, "gpu_type": "A100", "network": "very_high"},
            "a2-highgpu-8g": {"vcpu": 96, "memory": 680, "gpu_count": 8, "gpu_type": "A100", "network": "very_high"},
            "a2-megagpu-16g": {"vcpu": 96, "memory": 1360, "gpu_count": 16, "gpu_type": "A100", "network": "very_high"},
            "a2-ultragpu-1g": {"vcpu": 12, "memory": 170, "gpu_count": 1, "gpu_type": "A100-80GB", "network": "high"},
            "a2-ultragpu-2g": {"vcpu": 24, "memory": 340, "gpu_count": 2, "gpu_type": "A100-80GB", "network": "high"},
            "a2-ultragpu-4g": {"vcpu": 48, "memory": 680, "gpu_count": 4, "gpu_type": "A100-80GB", "network": "very_high"},
            "a2-ultragpu-8g": {"vcpu": 96, "memory": 1360, "gpu_count": 8, "gpu_type": "A100-80GB", "network": "very_high"}
        }
        
        spec = specs_db.get(instance_type)
        if not spec:
            # Default spec for unknown machine types
            return InstanceSpec(
                vcpu=2, memory_gb=8, gpu_count=0,
                network_performance="standard",
                instance_family="unknown"
            )
        
        return InstanceSpec(
            vcpu=int(spec["vcpu"]) if spec["vcpu"] >= 1 else 1,
            memory_gb=spec["memory"],
            gpu_count=spec.get("gpu_count", 0),
            gpu_type=spec.get("gpu_type"),
            network_performance=spec.get("network", "standard"),
            instance_family=instance_type.split("-")[0] if "-" in instance_type else "unknown"
        )
    
    def _get_mock_standard_prices(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """Generate mock standard pricing data"""
        if regions is None:
            regions = ["us-central1", "us-east1", "europe-west1"]
        
        if instance_types is None:
            instance_types = ["n1-standard-1", "n1-standard-2", "n2-standard-2", "c2-standard-4", "e2-standard-2"]
        
        # Base pricing (USD/hour) - realistic GCP pricing
        base_prices = {
            "n1-standard-1": 0.0475,
            "n1-standard-2": 0.0950,
            "n1-standard-4": 0.1900,
            "n2-standard-2": 0.0971,
            "n2-standard-4": 0.1943,
            "n2-standard-8": 0.3885,
            "c2-standard-4": 0.2016,
            "c2-standard-8": 0.4032,
            "e2-standard-2": 0.0669,
            "e2-standard-4": 0.1338,
            "a2-highgpu-1g": 3.6751
        }
        
        # Regional multipliers
        region_multipliers = {
            "us-central1": 1.0,
            "us-east1": 1.0,
            "us-west1": 1.05,
            "europe-west1": 1.10,
            "europe-west4": 1.10,
            "asia-east1": 1.15,
            "asia-southeast1": 1.18
        }
        
        prices = []
        for region in regions:
            for instance_type in instance_types:
                base_price = base_prices.get(instance_type, 0.050)
                regional_multiplier = region_multipliers.get(region, 1.0)
                final_price = base_price * regional_multiplier
                
                prices.append({
                    "instance_type": instance_type,
                    "region": region,
                    "price": round(final_price, 4)
                })
        
        return prices
    
    def _get_mock_preemptible_prices(
        self,
        regions: Optional[List[str]] = None,
        instance_types: Optional[List[str]] = None
    ) -> List[Dict[str, Any]]:
        """Generate mock preemptible pricing data"""
        if regions is None:
            regions = ["us-central1", "us-east1", "europe-west1"]
        
        if instance_types is None:
            instance_types = ["n1-standard-1", "n1-standard-2", "n2-standard-2", "c2-standard-4", "e2-standard-2"]
        
        # Preemptible prices are typically 60-80% discount from standard
        standard_prices = self._get_mock_standard_prices(regions, instance_types)
        preemptible_prices = []
        
        for standard in standard_prices:
            # Preemptible discount varies by instance type and region
            preemptible_discount = 0.6 + (hash(standard["instance_type"] + standard["region"]) % 20) / 100.0
            preemptible_price = standard["price"] * (1 - preemptible_discount)
            
            preemptible_prices.append({
                "instance_type": standard["instance_type"],
                "region": standard["region"],
                "price": round(preemptible_price, 4)
            })
        
        return preemptible_prices
    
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
            regions = ["us-central1"]
        
        if instance_types is None:
            instance_types = ["n1-standard-2", "c2-standard-4"]
            
        if pricing_types is None:
            pricing_types = ["spot", "ondemand"]
        
        historical_data = []
        
        # Generate data points every 5 minutes
        current_time = start_time
        interval = timedelta(minutes=5)
        
        base_standard = self._get_mock_standard_prices(regions, instance_types)
        base_preemptible = self._get_mock_preemptible_prices(regions, instance_types)
        
        while current_time <= end_time:
            # Add some random variation to simulate real price movements
            time_factor = (current_time.timestamp() % 3600) / 3600
            
            for pricing_type in pricing_types:
                base_data = base_standard if pricing_type == "ondemand" else base_preemptible
                
                for price_data in base_data:
                    # Add time-based price variation
                    variation = 1.0 + 0.06 * (time_factor - 0.5)  # ±3% variation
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