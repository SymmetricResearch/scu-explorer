#!/usr/bin/env python3
"""
Golden regression tests for effective SCU calculations
Task D3: Implement critical business logic guards for SCU Explorer v0.9.6-t1-demo

Critical Guards:
- Guard 1: SCU never 0.0000 for valid inputs
- Guard 2: WEM ∈ (0,1]; SF ∈ (0,1]  
- Guard 3: SCU = Raw × WEM × SF within ε

These tests protect against regressions in core SCU calculation logic
and ensure mathematical consistency of the SCU model.
"""

import pytest
import requests
import json
import os
import math
from typing import Dict, Any, List, Tuple
from dataclasses import dataclass

# Test configuration
BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8005")
CI_MODE = os.getenv("CI_MODE", "1").lower() in ("1", "true", "yes")
EPSILON = 1e-6  # Mathematical tolerance for floating point comparisons
TIMEOUT = 10.0

print(f"🧮 Golden SCU Test Configuration:")
print(f"   BASE_URL: {BASE_URL}")
print(f"   CI_MODE: {CI_MODE}")
print(f"   EPSILON: {EPSILON}")

@dataclass
class SCUCalculationResult:
    """SCU calculation result with all components"""
    effective_scu: float
    base_scu: float
    raw_scu: float
    wem: float
    sf: float
    vcpu: int
    memory: int
    workload_type: str
    gpu_count: int = 0
    
    def validate_mathematical_consistency(self) -> Tuple[bool, str]:
        """Validate mathematical consistency of SCU calculation"""
        # Guard 1: No component should be zero for valid inputs
        if self.effective_scu <= 0:
            return False, f"effective_scu={self.effective_scu} <= 0"
        if self.base_scu <= 0:
            return False, f"base_scu={self.base_scu} <= 0"
        if self.raw_scu <= 0:
            return False, f"raw_scu={self.raw_scu} <= 0"
        
        # Guard 2: WEM and SF bounds
        if not (0 < self.wem <= 1.0):
            return False, f"WEM={self.wem} not in (0,1]"
        if not (0 < self.sf <= 1.0):
            return False, f"SF={self.sf} not in (0,1]"
        
        # Guard 3: Mathematical relationship SCU = Raw × WEM × SF
        expected_effective_scu = self.raw_scu * self.wem * self.sf
        actual_effective_scu = self.effective_scu
        relative_error = abs(actual_effective_scu - expected_effective_scu) / expected_effective_scu
        
        if relative_error > EPSILON:
            return False, f"SCU calculation error: {actual_effective_scu} != {expected_effective_scu} (error={relative_error:.6f})"
        
        return True, "Mathematical consistency validated"


class SCUGoldenTestClient:
    """Specialized client for golden SCU tests"""
    
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({
            "Content-Type": "application/json",
            "User-Agent": "SCU-Golden-Tests/0.9.6-t1-demo"
        })
    
    def calculate_effective_scu(self, vcpu: int, memory: int, workload_type: str, gpu_count: int = 0) -> SCUCalculationResult:
        """Calculate effective SCU and return structured result"""
        payload = {
            "vcpu": vcpu,
            "memory": memory,
            "workload_type": workload_type,
            "gpu_count": gpu_count
        }
        
        response = self.session.post(
            f"{self.base_url}/v0.9/effective_scu",
            json=payload,
            timeout=TIMEOUT
        )
        
        if response.status_code != 200:
            raise Exception(f"API error {response.status_code}: {response.text}")
        
        data = response.json()
        
        # Extract all SCU components from fullResponse if available
        full_response = data.get("fullResponse", {})
        
        return SCUCalculationResult(
            effective_scu=data.get("effective_scu", 0),
            base_scu=full_response.get("base_scu", data.get("base_scu", 0)),
            raw_scu=full_response.get("raw_scu", full_response.get("base_scu", data.get("base_scu", 0))),
            wem=full_response.get("wem", data.get("wem", 0)),
            sf=full_response.get("sf", data.get("sf", 0)),
            vcpu=vcpu,
            memory=memory,
            workload_type=workload_type,
            gpu_count=gpu_count
        )
    
    def get_wem_coefficients(self, domain: str = "general") -> Dict[str, Any]:
        """Get WEM coefficients for validation"""
        response = self.session.get(
            f"{self.base_url}/v1/wem_coefficients",
            params={"domain": domain},
            timeout=TIMEOUT
        )
        
        if response.status_code != 200:
            raise Exception(f"WEM API error {response.status_code}: {response.text}")
        
        return response.json()
    
    def get_sf_curve_params(self, workload_type: str = "general") -> Dict[str, Any]:
        """Get SF curve parameters for validation"""
        response = self.session.post(
            f"{self.base_url}/v1/sf_curve_params",
            json={"workload_type": workload_type},
            timeout=TIMEOUT
        )
        
        if response.status_code != 200:
            raise Exception(f"SF API error {response.status_code}: {response.text}")
        
        return response.json()


@pytest.fixture(scope="session")
def scu_client():
    """SCU golden test client fixture"""
    return SCUGoldenTestClient(BASE_URL)


@pytest.fixture(scope="session") 
def server_health(scu_client):
    """Ensure server is healthy before running golden tests"""
    try:
        response = scu_client.session.get(f"{BASE_URL}/health", timeout=TIMEOUT)
        assert response.status_code == 200, f"Server not healthy: {response.status_code}"
        health_data = response.json()
        print(f"🏥 Server Health for Golden Tests: {health_data.get('service', 'unknown')} v{health_data.get('version', 'unknown')}")
        return health_data
    except Exception as e:
        pytest.skip(f"Server not available for golden tests: {e}")


class TestGuard1SCUNeverZero:
    """Guard 1: SCU never 0.0000 for valid inputs"""
    
    @pytest.mark.parametrize("vcpu,memory,workload_type,gpu_count", [
        (1, 1, "general", 0),      # Minimum configuration
        (2, 4, "general", 0),      # Small configuration  
        (4, 16, "general", 0),     # Standard configuration
        (8, 32, "general", 0),     # Large configuration
        (16, 64, "general", 0),    # XL configuration
        (4, 16, "ai.training", 1), # GPU configuration
        (8, 32, "hpc", 0),         # HPC workload
        (4, 8, "web", 0),          # Web workload
    ])
    def test_scu_never_zero_for_valid_inputs(self, scu_client, server_health, vcpu, memory, workload_type, gpu_count):
        """Test SCU never returns 0.0000 for valid resource configurations"""
        result = scu_client.calculate_effective_scu(vcpu, memory, workload_type, gpu_count)
        
        # Guard 1 validation
        assert result.effective_scu > 0, f"GUARD1 VIOLATION: effective_scu=0 for {vcpu}v/{memory}GB/{workload_type}"
        assert result.base_scu > 0, f"GUARD1 VIOLATION: base_scu=0 for {vcpu}v/{memory}GB/{workload_type}"
        assert result.raw_scu > 0, f"GUARD1 VIOLATION: raw_scu=0 for {vcpu}v/{memory}GB/{workload_type}"
        
        # Additional validation for business logic
        assert result.effective_scu >= 0.001, f"Extremely low SCU {result.effective_scu} for {vcpu}v/{memory}GB"
        
        print(f"✅ Guard 1 PASS: {vcpu}v/{memory}GB/{workload_type} → SCU={result.effective_scu:.6f}")
    
    def test_scu_scaling_consistency(self, scu_client, server_health):
        """Test SCU scaling is monotonic with resource increases"""
        base_config = (2, 4, "general", 0)
        scaled_configs = [
            (4, 4, "general", 0),   # Double CPU
            (2, 8, "general", 0),   # Double memory
            (4, 8, "general", 0),   # Double both
        ]
        
        base_result = scu_client.calculate_effective_scu(*base_config)
        assert base_result.effective_scu > 0, "Base configuration returned zero SCU"
        
        for config in scaled_configs:
            scaled_result = scu_client.calculate_effective_scu(*config)
            assert scaled_result.effective_scu > 0, f"Scaled configuration {config} returned zero SCU"
            assert scaled_result.effective_scu >= base_result.effective_scu, \
                f"Scaling regression: {scaled_result.effective_scu} < {base_result.effective_scu} for {config}"
            
            print(f"📈 Scaling: {base_config} → {config}: {base_result.effective_scu:.6f} → {scaled_result.effective_scu:.6f}")


class TestGuard2WEMAndSFBounds:
    """Guard 2: WEM ∈ (0,1]; SF ∈ (0,1]"""
    
    def test_wem_coefficients_bounds(self, scu_client, server_health):
        """Test WEM coefficients are within bounds (0,1]"""
        domains = ["general", "ml-training", "hpc", "web-service"]
        
        for domain in domains:
            wem_data = scu_client.get_wem_coefficients(domain)
            coefficients = wem_data["coefficients"]
            
            # Test individual coefficients
            for coeff_name, coeff_value in coefficients.items():
                assert isinstance(coeff_value, (int, float)), f"WEM {coeff_name} not numeric"
                assert 0 < coeff_value <= 1.0, f"GUARD2 VIOLATION: WEM {coeff_name}={coeff_value} not in (0,1] for {domain}"
            
            # Test total WEM
            total_wem = wem_data.get("total", sum(coefficients.values()))
            assert 0 < total_wem <= 4.0, f"Total WEM {total_wem} outside expected range for {domain}"  # Max 4 since 4 components
            
            print(f"✅ Guard 2 WEM PASS: {domain} → WEM components in bounds")
    
    def test_sf_curve_params_bounds(self, scu_client, server_health):
        """Test SF curve parameters are within bounds"""
        workload_types = ["general", "ai.training", "hpc", "web"]
        
        for workload_type in workload_types:
            sf_data = scu_client.get_sf_curve_params(workload_type)
            
            # Test k parameter (scaling factor)
            k_value = sf_data["k"]
            assert isinstance(k_value, (int, float)), f"k parameter not numeric for {workload_type}"
            assert 1.0 <= k_value <= 3.0, f"k parameter {k_value} outside range [1.0, 3.0] for {workload_type}"
            
            # Test C parameter (curve parameter)
            c_value = sf_data["C"]
            assert isinstance(c_value, (int, float)), f"C parameter not numeric for {workload_type}"
            assert c_value > 0, f"C parameter {c_value} must be positive for {workload_type}"
            
            # Test baseline parameter (SF baseline)
            baseline_value = sf_data["baseline"]
            assert isinstance(baseline_value, (int, float)), f"baseline parameter not numeric for {workload_type}"
            assert 0 < baseline_value <= 1.0, f"GUARD2 VIOLATION: SF baseline {baseline_value} not in (0,1] for {workload_type}"
            
            print(f"✅ Guard 2 SF PASS: {workload_type} → SF params in bounds")
    
    @pytest.mark.parametrize("vcpu,memory,workload_type", [
        (4, 16, "general"),
        (8, 32, "ai.training"),
        (16, 64, "hpc"),
        (2, 8, "web"),
    ])
    def test_calculated_wem_sf_bounds_in_scu_result(self, scu_client, server_health, vcpu, memory, workload_type):
        """Test WEM and SF values in SCU calculation results are within bounds"""
        result = scu_client.calculate_effective_scu(vcpu, memory, workload_type)
        
        # Guard 2: WEM bounds
        assert 0 < result.wem <= 1.0, f"GUARD2 VIOLATION: Calculated WEM={result.wem} not in (0,1] for {workload_type}"
        
        # Guard 2: SF bounds  
        assert 0 < result.sf <= 1.0, f"GUARD2 VIOLATION: Calculated SF={result.sf} not in (0,1] for {workload_type}"
        
        print(f"✅ Guard 2 PASS: {vcpu}v/{memory}GB/{workload_type} → WEM={result.wem:.6f}, SF={result.sf:.6f}")


class TestGuard3MathematicalConsistency:
    """Guard 3: SCU = Raw × WEM × SF within ε"""
    
    @pytest.mark.parametrize("vcpu,memory,workload_type,gpu_count", [
        (1, 2, "general", 0),
        (2, 4, "general", 0),
        (4, 16, "general", 0),
        (8, 32, "general", 0),
        (4, 16, "ai.training", 1),
        (8, 32, "ai.training", 2),
        (16, 64, "hpc", 0),
        (32, 128, "hpc", 0),
        (2, 8, "web", 0),
        (4, 16, "web", 0),
    ])
    def test_scu_mathematical_consistency(self, scu_client, server_health, vcpu, memory, workload_type, gpu_count):
        """Test SCU = Raw × WEM × SF mathematical consistency"""
        result = scu_client.calculate_effective_scu(vcpu, memory, workload_type, gpu_count)
        
        # Perform mathematical consistency validation
        is_consistent, error_msg = result.validate_mathematical_consistency()
        
        assert is_consistent, f"GUARD3 VIOLATION: {error_msg} for {vcpu}v/{memory}GB/{workload_type}"
        
        # Additional verification: manual calculation
        expected_effective_scu = result.raw_scu * result.wem * result.sf
        relative_error = abs(result.effective_scu - expected_effective_scu) / expected_effective_scu
        
        assert relative_error < EPSILON, \
            f"GUARD3 VIOLATION: Mathematical consistency error {relative_error:.8f} > {EPSILON} for {vcpu}v/{memory}GB/{workload_type}"
        
        print(f"✅ Guard 3 PASS: {vcpu}v/{memory}GB/{workload_type} → {result.raw_scu:.6f} × {result.wem:.6f} × {result.sf:.6f} = {result.effective_scu:.6f}")
    
    def test_component_contribution_analysis(self, scu_client, server_health):
        """Test individual component contributions to effective SCU"""
        base_config = (4, 16, "general", 0)
        result = scu_client.calculate_effective_scu(*base_config)
        
        # Validate each component contributes positively
        assert result.raw_scu > 0, "Raw SCU must be positive"
        assert result.wem > 0, "WEM must be positive"
        assert result.sf > 0, "SF must be positive"
        
        # Validate the multiplicative relationship
        manual_calculation = result.raw_scu * result.wem * result.sf
        relative_error = abs(result.effective_scu - manual_calculation) / result.effective_scu
        
        assert relative_error < EPSILON, f"Component multiplication error: {relative_error:.8f}"
        
        # Validate reasonable component ranges
        assert 0.1 <= result.wem <= 1.0, f"WEM {result.wem} outside reasonable range"
        assert 0.1 <= result.sf <= 1.0, f"SF {result.sf} outside reasonable range"
        assert result.raw_scu >= 0.5, f"Raw SCU {result.raw_scu} unexpectedly low"
        
        print(f"🔍 Component Analysis: Raw={result.raw_scu:.6f}, WEM={result.wem:.6f}, SF={result.sf:.6f}")
        print(f"   Manual calc: {manual_calculation:.6f}, API result: {result.effective_scu:.6f}, Error: {relative_error:.8f}")
    
    def test_workload_type_consistency(self, scu_client, server_health):
        """Test mathematical consistency across different workload types"""
        config_base = (8, 32)  # vCPU, memory
        workload_types = ["general", "ai.training", "hpc", "web"]
        
        results = {}
        for workload_type in workload_types:
            gpu_count = 1 if workload_type == "ai.training" else 0
            result = scu_client.calculate_effective_scu(*config_base, workload_type, gpu_count)
            
            # Validate mathematical consistency for each workload type
            is_consistent, error_msg = result.validate_mathematical_consistency()
            assert is_consistent, f"Workload {workload_type} failed consistency: {error_msg}"
            
            results[workload_type] = result
            
            print(f"🧮 {workload_type}: Raw={result.raw_scu:.4f} × WEM={result.wem:.4f} × SF={result.sf:.4f} = {result.effective_scu:.4f}")
        
        # Cross-validation: different workload types should have reasonable relative SCU values
        general_scu = results["general"].effective_scu
        for workload_type, result in results.items():
            if workload_type != "general":
                ratio = result.effective_scu / general_scu
                assert 0.1 <= ratio <= 10.0, f"{workload_type} SCU ratio {ratio:.2f} vs general seems unreasonable"


class TestGoldenRegressionSuite:
    """Comprehensive golden regression test suite"""
    
    def test_known_configurations_golden_values(self, scu_client, server_health):
        """Test against known good SCU calculation results"""
        # Known configurations with expected ranges (not exact values to allow for model improvements)
        golden_configs = [
            {
                "config": (4, 16, "general", 0),
                "expected_range": (8.0, 12.0),  # Expected effective SCU range based on current API
                "name": "Standard 4v16GB general"
            },
            {
                "config": (8, 32, "ai.training", 1),
                "expected_range": (18.0, 25.0),  # Higher for AI training with GPU
                "name": "AI training 8v32GB+GPU"
            },
            {
                "config": (16, 64, "hpc", 0),
                "expected_range": (35.0, 45.0),  # Higher for HPC
                "name": "HPC 16v64GB"
            },
            {
                "config": (2, 8, "web", 0),
                "expected_range": (4.0, 6.0),   # Lower for web workloads
                "name": "Web 2v8GB"
            }
        ]
        
        for golden in golden_configs:
            result = scu_client.calculate_effective_scu(*golden["config"])
            
            # Validate against expected range
            min_expected, max_expected = golden["expected_range"]
            assert min_expected <= result.effective_scu <= max_expected, \
                f"Golden regression: {golden['name']} SCU {result.effective_scu:.6f} outside range [{min_expected}, {max_expected}]"
            
            # Validate mathematical consistency
            is_consistent, error_msg = result.validate_mathematical_consistency()
            assert is_consistent, f"Golden consistency failure for {golden['name']}: {error_msg}"
            
            print(f"🏆 Golden PASS: {golden['name']} → SCU={result.effective_scu:.6f} ∈ [{min_expected}, {max_expected}]")
    
    def test_boundary_conditions(self, scu_client, server_health):
        """Test boundary conditions for SCU calculations"""
        boundary_configs = [
            (1, 1, "general", 0),      # Minimum resources
            (1, 2, "general", 0),      # Minimum practical
            (2, 1, "general", 0),      # CPU-heavy minimum
            (128, 512, "general", 0),  # Large configuration
        ]
        
        for vcpu, memory, workload_type, gpu_count in boundary_configs:
            result = scu_client.calculate_effective_scu(vcpu, memory, workload_type, gpu_count)
            
            # All guards must pass for boundary conditions
            is_consistent, error_msg = result.validate_mathematical_consistency()
            assert is_consistent, f"Boundary condition failed for {vcpu}v/{memory}GB: {error_msg}"
            
            # Additional boundary validations
            assert result.effective_scu > 0, f"Boundary: Zero SCU for {vcpu}v/{memory}GB"
            assert result.effective_scu < 1000, f"Boundary: Extremely high SCU {result.effective_scu} for {vcpu}v/{memory}GB"
            
            print(f"🚧 Boundary PASS: {vcpu}v/{memory}GB → SCU={result.effective_scu:.6f}")


if __name__ == "__main__":
    # Run with pytest when executed directly
    import sys
    
    print(f"🧮 Running SCU Golden Regression Tests")
    print(f"   Target API: {BASE_URL}")
    print(f"   CI Mode: {CI_MODE}")
    print(f"   Mathematical Epsilon: {EPSILON}")
    print()
    
    pytest.main([__file__, "-v", "--tb=short"] + sys.argv[1:])