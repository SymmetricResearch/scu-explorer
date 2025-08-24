"""
Domain-specific SCU normalization service for Price-Quote Index API
"""
import hashlib
import json
import logging
from typing import Dict, Any, Optional, List
from datetime import datetime
from dataclasses import dataclass

from ..providers.base import PricePoint, InstanceSpec

logger = logging.getLogger(__name__)


@dataclass
class DomainCoefficients:
    """SCU normalization coefficients for specific domain"""
    domain: str
    cpu_weight: float
    memory_weight: float
    gpu_weight: float
    network_weight: float
    storage_weight: float
    efficiency_factor: float
    workload_multiplier: float
    version: str
    timestamp: datetime


class NormalizationService:
    """Service for normalizing cloud pricing to domain-specific SCU values"""
    
    def __init__(self):
        """Initialize normalization service with domain coefficients"""
        self.domain_coefficients = self._load_domain_coefficients()
        self.coefficient_version = "v1.0.0"
        
    def _load_domain_coefficients(self) -> Dict[str, DomainCoefficients]:
        """Load domain-specific SCU normalization coefficients"""
        
        # Domain-specific coefficient database
        # These coefficients are based on workload characteristics and performance requirements
        coefficients = {
            "ml-training": DomainCoefficients(
                domain="ml-training",
                cpu_weight=2.8,      # Higher CPU weight for training workloads
                memory_weight=0.15,   # Higher memory weight for large models
                gpu_weight=12.0,     # Very high GPU weight for ML training
                network_weight=0.8,   # Network for distributed training
                storage_weight=0.3,   # Storage for datasets
                efficiency_factor=0.82,  # ML training efficiency
                workload_multiplier=1.25,  # Premium for ML workloads
                version="v1.0.0",
                timestamp=datetime.utcnow()
            ),
            
            "hpc": DomainCoefficients(
                domain="hpc",
                cpu_weight=3.2,      # Very high CPU weight for compute-intensive
                memory_weight=0.18,   # High memory weight for large simulations
                gpu_weight=8.0,      # GPU acceleration for HPC workloads
                network_weight=1.5,   # High network for MPI communication
                storage_weight=0.4,   # Storage for simulation data
                efficiency_factor=0.78,  # HPC parallel efficiency
                workload_multiplier=1.35,  # Premium for HPC workloads
                version="v1.0.0",
                timestamp=datetime.utcnow()
            ),
            
            "web-service": DomainCoefficients(
                domain="web-service",
                cpu_weight=2.2,      # Moderate CPU weight
                memory_weight=0.10,   # Lower memory requirements
                gpu_weight=0.5,      # Minimal GPU usage
                network_weight=2.0,   # High network for web traffic
                storage_weight=0.2,   # Storage for web assets
                efficiency_factor=0.92,  # High efficiency for web workloads
                workload_multiplier=0.85,  # Lower cost for web workloads
                version="v1.0.0",
                timestamp=datetime.utcnow()
            ),
            
            "general": DomainCoefficients(
                domain="general",
                cpu_weight=2.5,      # Standard CPU weight
                memory_weight=0.125,  # Standard memory weight
                gpu_weight=4.0,      # Moderate GPU weight
                network_weight=1.0,   # Standard network weight
                storage_weight=0.25,  # Standard storage weight
                efficiency_factor=0.88,  # General purpose efficiency
                workload_multiplier=1.0,   # Baseline multiplier
                version="v1.0.0",
                timestamp=datetime.utcnow()
            )
        }
        
        logger.info(f"Loaded {len(coefficients)} domain coefficient sets")
        return coefficients
    
    async def normalize_to_scu(
        self,
        pricing_data: Dict[str, List[PricePoint]],
        domain: str
    ) -> Dict[str, Dict[str, float]]:
        """
        Normalize provider pricing data to domain-specific SCU values
        
        Args:
            pricing_data: Dict mapping provider names to lists of PricePoints
            domain: Target domain for normalization
            
        Returns:
            Dict mapping provider names to spot/ondemand SCU prices
        """
        try:
            # Get domain coefficients
            coefficients = self.domain_coefficients.get(domain, self.domain_coefficients["general"])
            
            normalized_prices = {}
            
            for provider_name, price_points in pricing_data.items():
                provider_prices = {"spot": [], "ondemand": []}
                
                for price_point in price_points:
                    # Calculate SCU value for this instance
                    scu_value = self._calculate_scu_value(price_point.instance_spec, coefficients)
                    
                    if scu_value > 0:
                        # Calculate price per SCU-hour
                        price_per_scu_hour = price_point.price_usd_per_hour / scu_value
                        provider_prices[price_point.pricing_type].append(price_per_scu_hour)
                
                # Calculate averages for this provider
                spot_avg = sum(provider_prices["spot"]) / len(provider_prices["spot"]) if provider_prices["spot"] else 0.0
                ondemand_avg = sum(provider_prices["ondemand"]) / len(provider_prices["ondemand"]) if provider_prices["ondemand"] else 0.0
                
                normalized_prices[provider_name] = {
                    "spot": spot_avg,
                    "ondemand": ondemand_avg
                }
            
            logger.info(f"Normalized pricing for {len(normalized_prices)} providers in {domain} domain")
            return normalized_prices
            
        except Exception as e:
            logger.error(f"Error normalizing pricing to SCU: {e}")
            raise
    
    def _calculate_scu_value(
        self,
        instance_spec: Optional[InstanceSpec],
        coefficients: DomainCoefficients
    ) -> float:
        """
        Calculate domain-specific SCU value for instance specification
        
        Args:
            instance_spec: Instance specification
            coefficients: Domain coefficients
            
        Returns:
            SCU value for the instance
        """
        if not instance_spec:
            return 1.0  # Default SCU value
        
        # Base SCU calculation using domain-specific weights
        cpu_scu = instance_spec.vcpu * coefficients.cpu_weight
        memory_scu = instance_spec.memory_gb * coefficients.memory_weight
        gpu_scu = instance_spec.gpu_count * coefficients.gpu_weight
        
        # Network performance adjustment
        network_multiplier = self._get_network_multiplier(instance_spec.network_performance)
        network_scu = network_multiplier * coefficients.network_weight
        
        # Storage performance adjustment (simplified)
        storage_scu = coefficients.storage_weight  # Base storage contribution
        
        # Calculate total SCU
        base_scu = cpu_scu + memory_scu + gpu_scu + network_scu + storage_scu
        
        # Apply efficiency factor and workload multiplier
        final_scu = base_scu * coefficients.efficiency_factor * coefficients.workload_multiplier
        
        return max(0.1, final_scu)  # Minimum SCU value
    
    def _get_network_multiplier(self, network_performance: str) -> float:
        """Get network performance multiplier"""
        multipliers = {
            "low": 0.5,
            "standard": 1.0,
            "moderate": 1.2,
            "high": 1.8,
            "very_high": 2.5,
            "extremely_high": 3.5,
            "up_to_10_gbps": 1.5,
            "10_gbps": 2.0,
            "12_gbps": 2.2,
            "20_gbps": 2.8,
            "25_gbps": 3.0,
            "up_to_25_gbps": 2.8
        }
        
        return multipliers.get(network_performance.lower(), 1.0)
    
    async def get_coefficient_sha(self, domain: str) -> str:
        """
        Get SHA-256 hash of domain coefficients
        
        Args:
            domain: Domain name
            
        Returns:
            SHA-256 hash of coefficients
        """
        coefficients = self.domain_coefficients.get(domain, self.domain_coefficients["general"])
        
        # Create deterministic representation of coefficients
        coeff_dict = {
            "domain": coefficients.domain,
            "cpu_weight": coefficients.cpu_weight,
            "memory_weight": coefficients.memory_weight,
            "gpu_weight": coefficients.gpu_weight,
            "network_weight": coefficients.network_weight,
            "storage_weight": coefficients.storage_weight,
            "efficiency_factor": coefficients.efficiency_factor,
            "workload_multiplier": coefficients.workload_multiplier,
            "version": coefficients.version
        }
        
        # Generate SHA-256 hash
        coeff_json = json.dumps(coeff_dict, sort_keys=True)
        sha_hash = hashlib.sha256(coeff_json.encode()).hexdigest()
        
        return sha_hash
    
    async def get_supported_domains(self) -> List[str]:
        """Get list of supported domains"""
        return list(self.domain_coefficients.keys())
    
    async def get_domain_coefficients(self, domain: str) -> Optional[DomainCoefficients]:
        """
        Get coefficients for specific domain
        
        Args:
            domain: Domain name
            
        Returns:
            Domain coefficients or None if not found
        """
        return self.domain_coefficients.get(domain)
    
    async def update_domain_coefficients(
        self,
        domain: str,
        coefficients: DomainCoefficients
    ) -> bool:
        """
        Update coefficients for a domain
        
        Args:
            domain: Domain name
            coefficients: New coefficients
            
        Returns:
            True if successful
        """
        try:
            # Validate coefficients
            if not self._validate_coefficients(coefficients):
                logger.error(f"Invalid coefficients for domain {domain}")
                return False
            
            # Update timestamp
            coefficients.timestamp = datetime.utcnow()
            
            # Store coefficients
            self.domain_coefficients[domain] = coefficients
            
            logger.info(f"Updated coefficients for domain {domain}")
            return True
            
        except Exception as e:
            logger.error(f"Error updating coefficients for domain {domain}: {e}")
            return False
    
    def _validate_coefficients(self, coefficients: DomainCoefficients) -> bool:
        """Validate domain coefficients"""
        try:
            # Check required fields
            if not coefficients.domain:
                return False
            
            # Check value ranges
            if coefficients.cpu_weight < 0 or coefficients.cpu_weight > 10:
                return False
            
            if coefficients.memory_weight < 0 or coefficients.memory_weight > 2:
                return False
            
            if coefficients.gpu_weight < 0 or coefficients.gpu_weight > 20:
                return False
            
            if coefficients.network_weight < 0 or coefficients.network_weight > 5:
                return False
            
            if coefficients.storage_weight < 0 or coefficients.storage_weight > 2:
                return False
            
            if coefficients.efficiency_factor < 0.1 or coefficients.efficiency_factor > 1.0:
                return False
            
            if coefficients.workload_multiplier < 0.1 or coefficients.workload_multiplier > 5.0:
                return False
            
            return True
            
        except Exception as e:
            logger.error(f"Error validating coefficients: {e}")
            return False
    
    async def calculate_scu_breakdown(
        self,
        instance_spec: InstanceSpec,
        domain: str
    ) -> Dict[str, Any]:
        """
        Calculate detailed SCU breakdown for instance
        
        Args:
            instance_spec: Instance specification
            domain: Domain name
            
        Returns:
            Detailed SCU breakdown
        """
        coefficients = self.domain_coefficients.get(domain, self.domain_coefficients["general"])
        
        # Component calculations
        cpu_scu = instance_spec.vcpu * coefficients.cpu_weight
        memory_scu = instance_spec.memory_gb * coefficients.memory_weight
        gpu_scu = instance_spec.gpu_count * coefficients.gpu_weight
        
        network_multiplier = self._get_network_multiplier(instance_spec.network_performance)
        network_scu = network_multiplier * coefficients.network_weight
        storage_scu = coefficients.storage_weight
        
        base_scu = cpu_scu + memory_scu + gpu_scu + network_scu + storage_scu
        final_scu = base_scu * coefficients.efficiency_factor * coefficients.workload_multiplier
        
        return {
            "domain": domain,
            "instance_spec": {
                "vcpu": instance_spec.vcpu,
                "memory_gb": instance_spec.memory_gb,
                "gpu_count": instance_spec.gpu_count,
                "gpu_type": instance_spec.gpu_type,
                "network_performance": instance_spec.network_performance
            },
            "scu_breakdown": {
                "cpu_scu": round(cpu_scu, 3),
                "memory_scu": round(memory_scu, 3),
                "gpu_scu": round(gpu_scu, 3),
                "network_scu": round(network_scu, 3),
                "storage_scu": round(storage_scu, 3),
                "base_scu": round(base_scu, 3),
                "final_scu": round(final_scu, 3)
            },
            "coefficients": {
                "cpu_weight": coefficients.cpu_weight,
                "memory_weight": coefficients.memory_weight,
                "gpu_weight": coefficients.gpu_weight,
                "network_weight": coefficients.network_weight,
                "storage_weight": coefficients.storage_weight,
                "efficiency_factor": coefficients.efficiency_factor,
                "workload_multiplier": coefficients.workload_multiplier
            },
            "metadata": {
                "version": coefficients.version,
                "timestamp": coefficients.timestamp.isoformat(),
                "coefficient_sha": await self.get_coefficient_sha(domain)
            }
        }
    
    async def get_domain_comparison(self, instance_spec: InstanceSpec) -> Dict[str, float]:
        """
        Compare SCU values across all domains for given instance
        
        Args:
            instance_spec: Instance specification
            
        Returns:
            Dict mapping domain names to SCU values
        """
        comparison = {}
        
        for domain_name, coefficients in self.domain_coefficients.items():
            scu_value = self._calculate_scu_value(instance_spec, coefficients)
            comparison[domain_name] = round(scu_value, 3)
        
        return comparison