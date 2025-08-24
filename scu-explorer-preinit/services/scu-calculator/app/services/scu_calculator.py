"""
Core SCU calculation service integrating sophisticated research codebase logic
Provides transparent SCU = RawSCU × WEM × SF calculations
"""

import time
import math
import logging
from typing import Optional, Dict, Any, Tuple
from decimal import Decimal

from ..models.scu_models import (
    SCUCalculationRequest, SCUCalculationResponse, SCUBreakdown,
    WEMComponents, PerformanceMetrics, ConfidenceInterval,
    WorkloadType, GPUType, TopologyType
)
from ..core.config import get_coefficients, get_config


logger = logging.getLogger(__name__)


class SCUCalculationService:
    """Production-ready SCU calculation service with research-grade accuracy"""
    
    def __init__(self):
        self.coefficients = get_coefficients()
        self.config = get_config()
        
        # Performance tracking
        self.calculation_count = 0
        self.total_time_ms = 0
        self.cache_hits = 0
        self.cache_misses = 0
        
        logger.info(f"SCU Calculator initialized with model version {self.config.model_version}")
        logger.info(f"Coefficients hash: {self.coefficients.coefficients_hash}")
    
    async def calculate_scu(self, request: SCUCalculationRequest) -> SCUCalculationResponse:
        """
        Calculate SCU with transparent breakdown: SCU = RawSCU × WEM × SF
        Integrates sophisticated research logic for production accuracy
        """
        start_time = time.time()
        self.calculation_count += 1
        
        try:
            # Step 1: Calculate Raw SCU from hardware specifications
            raw_scu = await self._calculate_raw_scu(request)
            logger.debug(f"Raw SCU calculated: {raw_scu:.4f}")
            
            # Step 2: Calculate Workload Efficiency Multiplier (WEM) 
            wem_components = await self._calculate_wem_components(request)
            wem_total = self._calculate_wem_total(wem_components)
            logger.debug(f"WEM calculated: {wem_total:.4f}")
            
            # Step 3: Calculate Scaling Factor (SF) for diminishing returns
            scaling_factor = await self._calculate_scaling_factor(request)
            logger.debug(f"Scaling factor calculated: {scaling_factor:.4f}")
            
            # Step 4: Calculate final SCU = RawSCU × WEM × SF
            final_scu = raw_scu * wem_total * scaling_factor
            logger.debug(f"Final SCU: {final_scu:.4f}")
            
            # Step 5: Estimate variance and confidence
            variance, confidence = await self._estimate_uncertainty(request, final_scu)
            
            # Step 6: Create detailed breakdown
            breakdown = SCUBreakdown(
                raw_scu=raw_scu,
                wem=wem_total,
                wem_components=wem_components,
                scaling_factor=scaling_factor,
                final_scu=final_scu,
                variance_percentage=variance,
                confidence_interval=confidence,
                calculation_method="research_integrated_v1.0",
                baseline_reference=self.config.baseline_reference
            )
            
            # Step 7: Calculate confidence interval bounds
            confidence_bounds = self._calculate_confidence_bounds(final_scu, variance, confidence)
            
            # Step 8: Performance metrics
            calc_time_ms = int((time.time() - start_time) * 1000)
            self.total_time_ms += calc_time_ms
            
            performance = PerformanceMetrics(
                calculation_time_ms=calc_time_ms,
                cache_hit=False,  # Will be set by caching layer
                model_version=self.config.model_version,
                coefficient_sha256=self.coefficients.coefficients_hash
            )
            
            # Check if meets target performance
            if calc_time_ms > self.config.target_p95_latency_ms:
                logger.warning(f"Calculation time {calc_time_ms}ms exceeds target {self.config.target_p95_latency_ms}ms")
            
            # Prepare warnings
            warnings = []
            if variance > 15.0:
                warnings.append(f"High variance ({variance:.1f}%) - consider more specific workload parameters")
            if confidence < self.config.confidence_threshold:
                warnings.append(f"Low confidence ({confidence:.2f}) - result may be less reliable")
            
            logger.info(f"SCU calculation completed: {final_scu:.4f} SCU in {calc_time_ms}ms (variance: {variance:.1f}%)")
            
            return SCUCalculationResponse(
                request_id=request.request_id,
                success=True,
                scu_breakdown=breakdown,
                confidence_interval=confidence_bounds,
                performance=performance,
                warnings=warnings
            )
            
        except Exception as e:
            calc_time_ms = int((time.time() - start_time) * 1000)
            logger.error(f"SCU calculation failed for request {request.request_id}: {str(e)}")
            
            performance = PerformanceMetrics(
                calculation_time_ms=calc_time_ms,
                cache_hit=False,
                model_version=self.config.model_version,
                coefficient_sha256=self.coefficients.coefficients_hash
            )
            
            return SCUCalculationResponse(
                request_id=request.request_id,
                success=False,
                performance=performance,
                error_message=str(e)
            )
    
    async def _calculate_raw_scu(self, request: SCUCalculationRequest) -> float:
        """
        Calculate Raw SCU from hardware specifications
        Integrates research baseline calculations
        """
        hardware = request.hardware
        
        # Baseline specifications (NVIDIA V100 40GB reference)
        baseline_cpu_cores = 16
        baseline_memory_gb = 40
        baseline_gpu_count = 1
        baseline_gpu_memory_gb = 40
        
        # CPU contribution (30% weight)
        cpu_factor = hardware.cpu_cores / baseline_cpu_cores
        cpu_contribution = cpu_factor * 0.30
        
        # Memory contribution (20% weight)
        memory_factor = hardware.memory_gb / baseline_memory_gb
        memory_contribution = memory_factor * 0.20
        
        # GPU contribution (50% weight)
        if hardware.gpu_count > 0 and hardware.gpu_memory_gb > 0:
            # Get GPU type multiplier from research coefficients
            gpu_multiplier = self.coefficients.get_gpu_multiplier(
                hardware.gpu_type.value if hardware.gpu_type else "default"
            )
            
            # Calculate GPU factor with type-specific multiplier
            total_gpu_memory = hardware.gpu_count * hardware.gpu_memory_gb
            baseline_total_gpu_memory = baseline_gpu_count * baseline_gpu_memory_gb
            
            gpu_factor = (total_gpu_memory / baseline_total_gpu_memory) * (gpu_multiplier / 4.0)
            gpu_contribution = gpu_factor * 0.50
        else:
            # CPU-only penalty from research findings
            gpu_contribution = 0.10 * 0.50
        
        # Combine contributions
        raw_scu = cpu_contribution + memory_contribution + gpu_contribution
        
        # Apply minimum threshold
        raw_scu = max(0.1, raw_scu)
        
        # Apply cluster scaling if multi-node
        if request.cluster and request.cluster.nodes > 1:
            # Research-based cluster efficiency factors
            cluster_efficiency = self._calculate_cluster_efficiency(request.cluster)
            raw_scu *= request.cluster.nodes * cluster_efficiency
        
        return raw_scu
    
    async def _calculate_wem_components(self, request: SCUCalculationRequest) -> WEMComponents:
        """
        Calculate Workload Efficiency Multiplier components
        Uses research coefficients for domain-specific efficiency
        """
        workload_type = request.workload.workload_type.value
        
        # Get domain-specific coefficients from research data
        coeffs = self.coefficients.get_wem_coefficients(workload_type)
        
        # Base efficiency values
        base_ie = coeffs["IE"]  # Instruction Efficiency
        base_ae = coeffs["AE"]  # Allocation Efficiency  
        base_me = coeffs["ME"]  # Memory Efficiency
        base_oe = coeffs["OE"]  # Orchestration Efficiency
        
        # Apply workload characteristics adjustments
        ie = self._adjust_instruction_efficiency(base_ie, request)
        ae = self._adjust_allocation_efficiency(base_ae, request)
        me = self._adjust_memory_efficiency(base_me, request)
        oe = self._adjust_orchestration_efficiency(base_oe, request)
        
        # Apply cluster adjustments if multi-node
        if request.cluster and request.cluster.nodes > 1:
            node_penalty = min(0.05, 0.002 * (request.cluster.nodes - 1))
            ie = max(0.5, ie - node_penalty)
            ae = max(0.5, ae - node_penalty)
            me = max(0.5, me - node_penalty)
            oe = max(0.5, oe - node_penalty)
        
        return WEMComponents(
            instruction_efficiency=round(ie, 4),
            allocation_efficiency=round(ae, 4), 
            memory_efficiency=round(me, 4),
            orchestration_efficiency=round(oe, 4)
        )
    
    def _calculate_wem_total(self, components: WEMComponents) -> float:
        """Calculate total WEM using geometric mean for research consistency"""
        # Use geometric mean as per research findings
        geometric_mean = (
            components.instruction_efficiency *
            components.allocation_efficiency *
            components.memory_efficiency *
            components.orchestration_efficiency
        ) ** 0.25
        
        return round(geometric_mean, 4)
    
    async def _calculate_scaling_factor(self, request: SCUCalculationRequest) -> float:
        """
        Calculate Scaling Factor for diminishing returns
        Implements research-based scaling curves
        """
        hardware = request.hardware
        workload = request.workload
        
        # Base scaling factor from research coefficients
        base_sf = self.coefficients.get_scaling_factor_base()
        
        # Workload-specific scaling adjustments
        workload_scaling = {
            WorkloadType.AI_TRAINING: 0.92,    # High parallelism
            WorkloadType.AI_INFERENCE: 0.95,   # Good scaling
            WorkloadType.HPC: 0.88,            # Complex scaling patterns
            WorkloadType.WEB: 0.96,            # Excellent scaling
            WorkloadType.DATABASE: 0.90,       # Moderate scaling
            WorkloadType.BATCH: 0.93,          # Good batch scaling
            WorkloadType.GENERAL: 0.94         # Average scaling
        }
        
        workload_factor = workload_scaling.get(workload.workload_type, 0.94)
        
        # Apply tolerance level
        tolerance_adjustment = workload.tolerance_level * 0.05  # 5% max adjustment
        adjusted_sf = base_sf * workload_factor + tolerance_adjustment
        
        # Resource complexity penalty
        resource_complexity = self._calculate_resource_complexity(hardware)
        complexity_penalty = min(0.1, resource_complexity * 0.02)
        
        final_sf = max(0.7, min(1.0, adjusted_sf - complexity_penalty))
        
        return round(final_sf, 4)
    
    async def _estimate_uncertainty(self, request: SCUCalculationRequest, final_scu: float) -> Tuple[float, float]:
        """
        Estimate calculation uncertainty (variance and confidence)
        Based on research uncertainty quantification
        """
        base_variance = 5.0  # Base 5% variance
        confidence = 0.95    # Base 95% confidence
        
        # Add variance based on workload complexity
        if request.workload.workload_type in [WorkloadType.AI_TRAINING, WorkloadType.HPC]:
            base_variance += 3.0
        
        # Add variance based on hardware heterogeneity
        if request.hardware.gpu_count == 0 and request.workload.workload_type in [
            WorkloadType.AI_TRAINING, WorkloadType.AI_INFERENCE
        ]:
            base_variance += 10.0  # GPU workload on CPU-only
            confidence -= 0.15
        
        # Add variance for large clusters
        if request.cluster and request.cluster.nodes > 10:
            cluster_variance = min(15.0, math.log10(request.cluster.nodes) * 5.0)
            base_variance += cluster_variance
            confidence -= min(0.2, cluster_variance * 0.01)
        
        # Add variance for unknown GPU types
        if request.hardware.gpu_count > 0 and request.hardware.gpu_type == GPUType.UNKNOWN:
            base_variance += 8.0
            confidence -= 0.1
        
        # Cap variance and confidence
        variance = min(25.0, base_variance)
        confidence = max(0.6, min(0.99, confidence))
        
        return round(variance, 2), round(confidence, 3)
    
    def _calculate_confidence_bounds(self, final_scu: float, variance: float, confidence: float) -> ConfidenceInterval:
        """Calculate confidence interval bounds"""
        # Convert variance percentage to multiplier
        variance_multiplier = variance / 100.0
        
        # Calculate bounds based on normal distribution approximation
        z_score = 1.96 if confidence >= 0.95 else 1.645  # 95% or 90% confidence
        
        margin = final_scu * variance_multiplier * z_score
        
        lower_bound = max(0.0, final_scu - margin)
        upper_bound = final_scu + margin
        
        return ConfidenceInterval(
            lower_bound=round(lower_bound, 4),
            upper_bound=round(upper_bound, 4),
            confidence_level=confidence
        )
    
    # Helper methods for efficiency adjustments
    
    def _adjust_instruction_efficiency(self, base_ie: float, request: SCUCalculationRequest) -> float:
        """Adjust instruction efficiency based on workload characteristics"""
        ie = base_ie
        
        # GPU acceleration boost
        if request.hardware.gpu_count > 0:
            ie += 0.03
        
        # Parallel efficiency impact
        if request.workload.parallel_efficiency:
            ie += (request.workload.parallel_efficiency - 0.8) * 0.1
        
        return max(0.5, min(1.0, ie))
    
    def _adjust_allocation_efficiency(self, base_ae: float, request: SCUCalculationRequest) -> float:
        """Adjust allocation efficiency"""
        ae = base_ae
        
        # Memory pressure impact
        memory_ratio = request.hardware.memory_gb / request.hardware.cpu_cores
        if memory_ratio < 2.0:  # Low memory per core
            ae -= 0.05
        elif memory_ratio > 8.0:  # High memory per core
            ae += 0.03
        
        return max(0.5, min(1.0, ae))
    
    def _adjust_memory_efficiency(self, base_me: float, request: SCUCalculationRequest) -> float:
        """Adjust memory efficiency"""
        me = base_me
        
        # Memory intensity impact
        if request.workload.memory_intensity:
            intensity_factor = (request.workload.memory_intensity - 0.5) * 0.1
            me += intensity_factor
        
        return max(0.5, min(1.0, me))
    
    def _adjust_orchestration_efficiency(self, base_oe: float, request: SCUCalculationRequest) -> float:
        """Adjust orchestration efficiency"""
        oe = base_oe
        
        # Runtime impact - longer runs typically have better orchestration
        if request.workload.runtime_hours > 4.0:
            oe += min(0.05, request.workload.runtime_hours * 0.002)
        
        return max(0.5, min(1.0, oe))
    
    def _calculate_cluster_efficiency(self, cluster) -> float:
        """Calculate cluster efficiency based on topology and size"""
        base_efficiency = 0.85  # 85% base cluster efficiency
        
        # Topology adjustments
        topology_factors = {
            TopologyType.FAT_TREE: 1.0,
            TopologyType.MESH: 0.95,
            TopologyType.TORUS: 0.97,
            TopologyType.DRAGONFLY: 1.03,
            TopologyType.CUSTOM: 1.0
        }
        
        topology_factor = topology_factors.get(cluster.topology, 1.0)
        
        # Size scaling - efficiency decreases with cluster size
        size_penalty = min(0.15, math.log10(cluster.nodes) * 0.05)
        
        efficiency = base_efficiency * topology_factor - size_penalty
        return max(0.6, efficiency)
    
    def _calculate_resource_complexity(self, hardware) -> float:
        """Calculate resource complexity score"""
        complexity = 0.0
        
        # High core count increases complexity
        if hardware.cpu_cores > 32:
            complexity += 0.5
        
        # Multiple GPUs increase complexity
        if hardware.gpu_count > 4:
            complexity += 0.3
        
        # High memory increases complexity
        if hardware.memory_gb > 256:
            complexity += 0.2
        
        return min(1.0, complexity)
    
    def get_metrics(self) -> Dict[str, Any]:
        """Get service performance metrics"""
        avg_time = self.total_time_ms / max(1, self.calculation_count)
        
        return {
            "total_calculations": self.calculation_count,
            "cache_hits": self.cache_hits,
            "cache_misses": self.cache_misses,
            "cache_hit_rate": self.cache_hits / max(1, self.calculation_count),
            "avg_calculation_time_ms": round(avg_time, 2),
            "model_version": self.config.model_version,
            "coefficients_hash": self.coefficients.coefficients_hash
        }