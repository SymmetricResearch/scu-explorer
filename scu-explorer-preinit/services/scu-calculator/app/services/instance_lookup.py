"""
Instance lookup service for precomputed SCU values
Provides fast lookup of SCU values for common cloud instances
"""

import json
import logging
from typing import Dict, List, Optional, Any
from pathlib import Path
from datetime import datetime

from ..models.scu_models import (
    InstanceSCULookup, HardwareSpecs, WorkloadType, Provider, GPUType
)
from ..core.config import get_config


logger = logging.getLogger(__name__)


class InstanceLookupService:
    """Service for looking up precomputed SCU values for cloud instances"""
    
    def __init__(self):
        self.config = get_config()
        self.catalog: Dict[str, Any] = {}
        self.load_instance_catalog()
        
        # Performance tracking
        self.lookup_count = 0
        self.cache_hits = 0
    
    def load_instance_catalog(self):
        """Load instance catalog from JSON file"""
        catalog_path = self.config.data_dir / "instance_catalog.json"
        
        try:
            if catalog_path.exists():
                with open(catalog_path, 'r') as f:
                    self.catalog = json.load(f)
                logger.info(f"Loaded instance catalog with {len(self.get_all_instances())} instances")
            else:
                logger.warning(f"Instance catalog not found at {catalog_path}")
                self.catalog = {"providers": {}}
                
        except Exception as e:
            logger.error(f"Failed to load instance catalog: {str(e)}")
            self.catalog = {"providers": {}}
    
    def get_instance_scu(
        self, 
        provider: str, 
        instance_type: str, 
        region: Optional[str] = None,
        workload_type: WorkloadType = WorkloadType.GENERAL
    ) -> Optional[InstanceSCULookup]:
        """
        Get precomputed SCU values for a specific instance
        
        Args:
            provider: Cloud provider (aws, azure, gcp)
            instance_type: Instance type (e.g., 'c5.xlarge')
            region: Cloud region (optional)
            workload_type: Workload type for SCU lookup
            
        Returns:
            InstanceSCULookup object or None if not found
        """
        self.lookup_count += 1
        
        try:
            provider_data = self.catalog.get("providers", {}).get(provider.lower())
            if not provider_data:
                logger.warning(f"Provider {provider} not found in catalog")
                return None
            
            instance_data = provider_data.get("instances", {}).get(instance_type)
            if not instance_data:
                logger.warning(f"Instance type {instance_type} not found for provider {provider}")
                return None
            
            # Build hardware specs
            hardware = HardwareSpecs(
                cpu_cores=instance_data["cpu_cores"],
                memory_gb=instance_data["memory_gb"],
                gpu_count=instance_data["gpu_count"],
                gpu_type=GPUType(instance_data["gpu_type"]) if instance_data["gpu_type"] else None,
                gpu_memory_gb=instance_data["gpu_memory_gb"]
            )
            
            # Get SCU values
            scu_values_data = instance_data.get("scu_values", {})
            scu_values = {}
            
            for workload_str, scu_value in scu_values_data.items():
                try:
                    workload_enum = WorkloadType(workload_str)
                    scu_values[workload_enum] = float(scu_value)
                except ValueError:
                    # Skip unknown workload types
                    continue
            
            # Use first available region if not specified
            available_regions = provider_data.get("regions", [])
            selected_region = region if region in available_regions else (
                available_regions[0] if available_regions else "unknown"
            )
            
            # Get metadata
            metadata = self.catalog.get("calculation_metadata", {})
            last_updated_str = metadata.get("last_recalculated", "2025-08-07T00:00:00Z")
            last_updated = datetime.fromisoformat(last_updated_str.replace('Z', '+00:00'))
            
            self.cache_hits += 1
            
            return InstanceSCULookup(
                provider=Provider(provider.lower()),
                instance_type=instance_type,
                region=selected_region,
                hardware=hardware,
                scu_values=scu_values,
                last_updated=last_updated,
                data_source="precomputed_catalog"
            )
            
        except Exception as e:
            logger.error(f"Failed to lookup instance {provider}/{instance_type}: {str(e)}")
            return None
    
    def get_instances_by_provider(self, provider: str) -> List[str]:
        """Get list of available instance types for a provider"""
        provider_data = self.catalog.get("providers", {}).get(provider.lower())
        if not provider_data:
            return []
        
        return list(provider_data.get("instances", {}).keys())
    
    def get_all_instances(self) -> List[Dict[str, str]]:
        """Get list of all available instances across providers"""
        instances = []
        
        for provider_name, provider_data in self.catalog.get("providers", {}).items():
            for instance_type in provider_data.get("instances", {}):
                instances.append({
                    "provider": provider_name,
                    "instance_type": instance_type
                })
        
        return instances
    
    def get_instances_with_gpu(self, gpu_type: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get instances that have GPUs, optionally filtered by GPU type"""
        gpu_instances = []
        
        for provider_name, provider_data in self.catalog.get("providers", {}).items():
            for instance_type, instance_data in provider_data.get("instances", {}).items():
                if instance_data.get("gpu_count", 0) > 0:
                    if gpu_type is None or instance_data.get("gpu_type") == gpu_type:
                        gpu_instances.append({
                            "provider": provider_name,
                            "instance_type": instance_type,
                            "gpu_type": instance_data.get("gpu_type"),
                            "gpu_count": instance_data.get("gpu_count"),
                            "gpu_memory_gb": instance_data.get("gpu_memory_gb")
                        })
        
        return gpu_instances
    
    def get_similar_instances(
        self, 
        cpu_cores: int, 
        memory_gb: float, 
        gpu_count: int = 0,
        tolerance: float = 0.2
    ) -> List[Dict[str, Any]]:
        """
        Find instances with similar specifications
        
        Args:
            cpu_cores: Target CPU cores
            memory_gb: Target memory in GB
            gpu_count: Target GPU count
            tolerance: Tolerance for matching (20% by default)
        """
        similar_instances = []
        
        for provider_name, provider_data in self.catalog.get("providers", {}).items():
            for instance_type, instance_data in provider_data.get("instances", {}).items():
                # Check CPU cores match
                cpu_diff = abs(instance_data["cpu_cores"] - cpu_cores) / cpu_cores
                if cpu_diff > tolerance:
                    continue
                
                # Check memory match
                memory_diff = abs(instance_data["memory_gb"] - memory_gb) / memory_gb
                if memory_diff > tolerance:
                    continue
                
                # Check GPU count match
                if instance_data.get("gpu_count", 0) != gpu_count:
                    continue
                
                # Calculate similarity score
                similarity_score = 1.0 - (cpu_diff + memory_diff) / 2
                
                similar_instances.append({
                    "provider": provider_name,
                    "instance_type": instance_type,
                    "similarity_score": round(similarity_score, 3),
                    "specs": {
                        "cpu_cores": instance_data["cpu_cores"],
                        "memory_gb": instance_data["memory_gb"],
                        "gpu_count": instance_data.get("gpu_count", 0),
                        "gpu_type": instance_data.get("gpu_type")
                    }
                })
        
        # Sort by similarity score (highest first)
        similar_instances.sort(key=lambda x: x["similarity_score"], reverse=True)
        
        return similar_instances[:10]  # Return top 10 matches
    
    def get_scu_range_for_workload(self, workload_type: WorkloadType) -> Dict[str, float]:
        """Get SCU value range (min/max/avg) for a specific workload type"""
        scu_values = []
        
        for provider_name, provider_data in self.catalog.get("providers", {}).items():
            for instance_type, instance_data in provider_data.get("instances", {}).items():
                scu_data = instance_data.get("scu_values", {})
                if workload_type.value in scu_data:
                    scu_values.append(scu_data[workload_type.value])
        
        if not scu_values:
            return {"min": 0.0, "max": 0.0, "avg": 0.0, "count": 0}
        
        return {
            "min": round(min(scu_values), 2),
            "max": round(max(scu_values), 2), 
            "avg": round(sum(scu_values) / len(scu_values), 2),
            "count": len(scu_values)
        }
    
    def get_catalog_metadata(self) -> Dict[str, Any]:
        """Get catalog metadata and statistics"""
        total_instances = len(self.get_all_instances())
        gpu_instances = len(self.get_instances_with_gpu())
        cpu_instances = total_instances - gpu_instances
        
        providers = list(self.catalog.get("providers", {}).keys())
        
        metadata = self.catalog.get("calculation_metadata", {})
        
        return {
            "version": self.catalog.get("version", "unknown"),
            "last_updated": metadata.get("last_recalculated"),
            "model_version": metadata.get("model_version"),
            "baseline_reference": metadata.get("baseline_reference"),
            "statistics": {
                "total_instances": total_instances,
                "gpu_instances": gpu_instances,
                "cpu_instances": cpu_instances,
                "providers": providers,
                "lookup_count": self.lookup_count,
                "cache_hits": self.cache_hits,
                "cache_hit_rate": self.cache_hits / max(1, self.lookup_count)
            }
        }
    
    def refresh_catalog(self):
        """Refresh catalog from disk"""
        logger.info("Refreshing instance catalog from disk")
        self.load_instance_catalog()
    
    def validate_catalog(self) -> Dict[str, Any]:
        """Validate catalog data integrity"""
        validation_results = {
            "valid": True,
            "errors": [],
            "warnings": []
        }
        
        try:
            if not self.catalog.get("providers"):
                validation_results["errors"].append("No providers found in catalog")
                validation_results["valid"] = False
            
            for provider_name, provider_data in self.catalog.get("providers", {}).items():
                if not provider_data.get("instances"):
                    validation_results["warnings"].append(f"No instances found for provider {provider_name}")
                
                for instance_type, instance_data in provider_data.get("instances", {}).items():
                    # Validate required fields
                    required_fields = ["cpu_cores", "memory_gb", "gpu_count", "scu_values"]
                    for field in required_fields:
                        if field not in instance_data:
                            validation_results["errors"].append(
                                f"Missing {field} for {provider_name}/{instance_type}"
                            )
                            validation_results["valid"] = False
                    
                    # Validate SCU values
                    scu_values = instance_data.get("scu_values", {})
                    if not scu_values:
                        validation_results["warnings"].append(
                            f"No SCU values for {provider_name}/{instance_type}"
                        )
                    
                    for workload, scu_value in scu_values.items():
                        try:
                            float(scu_value)
                        except (ValueError, TypeError):
                            validation_results["errors"].append(
                                f"Invalid SCU value for {provider_name}/{instance_type}/{workload}: {scu_value}"
                            )
                            validation_results["valid"] = False
        
        except Exception as e:
            validation_results["errors"].append(f"Catalog validation failed: {str(e)}")
            validation_results["valid"] = False
        
        return validation_results