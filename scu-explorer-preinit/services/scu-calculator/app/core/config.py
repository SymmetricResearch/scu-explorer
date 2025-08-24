"""
Configuration management for SCU Calculator service
"""

import os
import yaml
from pathlib import Path
from typing import Dict, Any, Optional
from pydantic import BaseSettings
import hashlib


class SCUConfig(BaseSettings):
    """Configuration for SCU Calculator service"""
    
    # Service settings
    service_name: str = "scu-calculator"
    service_version: str = "1.0.0"
    host: str = "0.0.0.0"
    port: int = 8003
    debug: bool = False
    
    # Redis settings
    redis_host: str = "localhost"
    redis_port: int = 6379
    redis_db: int = 2  # Different from price service
    redis_password: Optional[str] = None
    redis_ttl_seconds: int = 900  # 15 minutes
    
    # Performance settings
    calculation_timeout_ms: int = 5000  # 5 second timeout
    target_p95_latency_ms: int = 200   # Target <200ms for P95
    max_batch_size: int = 100
    cache_enabled: bool = True
    
    # Model settings
    model_version: str = "v1.0.0"
    baseline_reference: str = "NVIDIA_V100_40GB"
    confidence_threshold: float = 0.85
    
    # File paths
    config_dir: Path = Path(__file__).parent.parent.parent / "config"
    data_dir: Path = Path(__file__).parent.parent.parent / "data"
    
    class Config:
        env_prefix = "SCU_"
        case_sensitive = False


class SCUCoefficients:
    """SCU calculation coefficients loaded from configuration"""
    
    def __init__(self, config_path: Optional[Path] = None):
        self.config = SCUConfig()
        self.coefficients: Dict[str, Any] = {}
        self.scu_defaults: Dict[str, Any] = {}
        self._coefficients_hash: Optional[str] = None
        
        # Load coefficients from files
        self.load_coefficients(config_path)
    
    def load_coefficients(self, config_path: Optional[Path] = None):
        """Load coefficients from configuration files"""
        if config_path is None:
            config_path = self.config.config_dir
        
        # Load WEM coefficients
        coeff_file = config_path / "coeff_v1.json"
        if coeff_file.exists():
            import json
            with open(coeff_file) as f:
                self.coefficients = json.load(f)
        else:
            # Fallback to research codebase
            research_coeff = Path("/home/carlanthony/Documents/GitHub/scu-research/config/coeff_v1.json")
            if research_coeff.exists():
                import json
                with open(research_coeff) as f:
                    self.coefficients = json.load(f)
        
        # Load SCU defaults
        defaults_file = config_path / "scu_defaults.yml" 
        if defaults_file.exists():
            with open(defaults_file) as f:
                self.scu_defaults = yaml.safe_load(f)
        else:
            # Fallback to research codebase
            research_defaults = Path("/home/carlanthony/Documents/GitHub/scu-research/config/scu_defaults.yml")
            if research_defaults.exists():
                with open(research_defaults) as f:
                    self.scu_defaults = yaml.safe_load(f)
        
        # Calculate hash of coefficients for versioning
        self._calculate_coefficients_hash()
    
    def _calculate_coefficients_hash(self):
        """Calculate SHA-256 hash of coefficients for versioning"""
        import json
        combined_data = {
            "coefficients": self.coefficients,
            "scu_defaults": self.scu_defaults,
            "model_version": self.config.model_version
        }
        serialized = json.dumps(combined_data, sort_keys=True).encode()
        self._coefficients_hash = hashlib.sha256(serialized).hexdigest()
    
    @property
    def coefficients_hash(self) -> str:
        """Get SHA-256 hash of current coefficients"""
        return self._coefficients_hash or "unknown"
    
    def get_wem_coefficients(self, domain: str) -> Dict[str, float]:
        """Get WEM coefficients for a specific domain"""
        domains = self.coefficients.get("domains", {})
        
        # Map common domain variations
        domain_mapping = {
            "ai.training": "ml-training",
            "ai.inference": "inference",
            "hpc.simulation": "hpc",
            "hpc.modeling": "hpc",
            "data.analytics": "batch",
            "web.serving": "web-service",
            "etl": "batch"
        }
        
        mapped_domain = domain_mapping.get(domain, domain)
        domain_coeffs = domains.get(mapped_domain, domains.get("general", {}))
        
        return {
            "IE": domain_coeffs.get("IE", 0.85),
            "AE": domain_coeffs.get("AE", 0.85),
            "ME": domain_coeffs.get("ME", 0.85),
            "OE": domain_coeffs.get("OE", 0.85)
        }
    
    def get_gpu_multiplier(self, gpu_type: str) -> float:
        """Get GPU multiplier for specific GPU type"""
        gpu_multipliers = self.scu_defaults.get("gpu", {}).get("multipliers", {})
        return gpu_multipliers.get(gpu_type, gpu_multipliers.get("default", 4.0))
    
    def get_memory_factor(self) -> float:
        """Get memory factor (GB per SCU)"""
        return self.scu_defaults.get("memory", {}).get("gb_per_scu", 4.0)
    
    def get_wem_impact(self) -> float:
        """Get base WEM impact factor"""
        return self.scu_defaults.get("weights", {}).get("wem_impact", 0.85)
    
    def get_scaling_factor_base(self) -> float:
        """Get base scaling factor"""
        return self.scu_defaults.get("weights", {}).get("scaling_factor", 0.95)


# Global configuration instances
scu_config = SCUConfig()
scu_coefficients = SCUCoefficients()


def get_config() -> SCUConfig:
    """Get global SCU configuration"""
    return scu_config


def get_coefficients() -> SCUCoefficients:
    """Get global SCU coefficients"""
    return scu_coefficients


def reload_coefficients():
    """Reload coefficients from files"""
    global scu_coefficients
    scu_coefficients.load_coefficients()