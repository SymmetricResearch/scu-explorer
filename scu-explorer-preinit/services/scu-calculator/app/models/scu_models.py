"""
Pydantic models for SCU calculation requests and responses
Integrates with the sophisticated SCU research codebase
"""

from enum import Enum
from typing import Dict, List, Optional, Union
from decimal import Decimal
from pydantic import BaseModel, Field, validator
import uuid
from datetime import datetime


class WorkloadType(str, Enum):
    """Workload types supported by SCU calculator"""
    AI_TRAINING = "ai.training"
    AI_INFERENCE = "ai.inference"
    HPC_SIMULATION = "hpc.simulation"
    HPC_MODELING = "hpc.modeling"
    HPC = "hpc"
    DATA_ANALYTICS = "data.analytics"
    ETL = "etl"
    WEB_SERVING = "web.serving"
    WEB = "web"
    DATABASE = "database"
    GENERAL = "general"
    BATCH = "batch"
    INTERACTIVE = "interactive"


class Provider(str, Enum):
    """Cloud providers supported"""
    AWS = "aws"
    AZURE = "azure"
    GCP = "gcp"
    ON_PREMISES = "on-premises"


class TopologyType(str, Enum):
    """Network topology types"""
    FAT_TREE = "fat-tree"
    MESH = "mesh"
    TORUS = "torus"
    DRAGONFLY = "dragonfly"
    CUSTOM = "custom"


class GPUType(str, Enum):
    """GPU types with known characteristics"""
    V100 = "V100"
    A100 = "A100"
    H100 = "H100"
    T4 = "T4"
    K80 = "K80"
    RTX_4090 = "RTX4090"
    RTX_3090 = "RTX3090"
    UNKNOWN = "unknown"


class HardwareSpecs(BaseModel):
    """Hardware specifications for SCU calculation"""
    cpu_cores: int = Field(..., ge=1, le=1024, description="Number of CPU cores")
    memory_gb: float = Field(..., ge=0.5, le=8192, description="Memory in GB")
    gpu_count: int = Field(default=0, ge=0, le=16, description="Number of GPUs")
    gpu_type: Optional[GPUType] = Field(default=None, description="GPU type")
    gpu_memory_gb: float = Field(default=0, ge=0, le=1024, description="GPU memory per device in GB")
    storage_gb: Optional[float] = Field(default=None, ge=0, description="Storage in GB (optional)")
    network_bandwidth_gbps: Optional[float] = Field(default=None, ge=0, description="Network bandwidth in Gbps")
    
    @validator('gpu_memory_gb')
    def validate_gpu_memory(cls, v, values):
        if values.get('gpu_count', 0) > 0 and v <= 0:
            raise ValueError("GPU memory must be specified when GPU count > 0")
        return v


class WorkloadCharacteristics(BaseModel):
    """Workload characteristics affecting SCU calculation"""
    workload_type: WorkloadType = Field(..., description="Type of workload")
    runtime_hours: float = Field(default=1.0, ge=0.001, le=8760, description="Expected runtime in hours")
    parallel_efficiency: Optional[float] = Field(default=None, ge=0.0, le=1.0, description="Parallel efficiency factor")
    memory_intensity: Optional[float] = Field(default=None, ge=0.0, le=1.0, description="Memory intensity factor")
    io_intensity: Optional[float] = Field(default=None, ge=0.0, le=1.0, description="I/O intensity factor")
    tolerance_level: float = Field(default=0.95, ge=0.5, le=1.0, description="Performance tolerance level")


class ClusterConfiguration(BaseModel):
    """Multi-node cluster configuration"""
    nodes: int = Field(default=1, ge=1, le=10000, description="Number of nodes")
    topology: TopologyType = Field(default=TopologyType.FAT_TREE, description="Network topology")
    interconnect_bandwidth_gbps: Optional[float] = Field(default=None, ge=0, description="Interconnect bandwidth")
    
    @validator('nodes')
    def validate_nodes(cls, v, values):
        if v > 1000:
            # For very large clusters, add a warning but allow it
            pass
        return v


class SCUCalculationRequest(BaseModel):
    """Request for SCU calculation"""
    hardware: HardwareSpecs = Field(..., description="Hardware specifications")
    workload: WorkloadCharacteristics = Field(..., description="Workload characteristics")
    cluster: Optional[ClusterConfiguration] = Field(default=None, description="Cluster configuration")
    provider: Optional[Provider] = Field(default=None, description="Cloud provider")
    instance_type: Optional[str] = Field(default=None, description="Instance type (e.g., 'c5.xlarge')")
    region: Optional[str] = Field(default=None, description="Cloud region")
    
    # Metadata
    request_id: str = Field(default_factory=lambda: str(uuid.uuid4()), description="Unique request ID")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Request timestamp")


class WEMComponents(BaseModel):
    """Workload Efficiency Multiplier components"""
    instruction_efficiency: float = Field(..., ge=0.0, le=1.0, description="IE: Instruction efficiency")
    allocation_efficiency: float = Field(..., ge=0.0, le=1.0, description="AE: Allocation efficiency") 
    memory_efficiency: float = Field(..., ge=0.0, le=1.0, description="ME: Memory efficiency")
    orchestration_efficiency: float = Field(..., ge=0.0, le=1.0, description="OE: Orchestration efficiency")
    
    @property
    def total_wem(self) -> float:
        """Calculate total WEM as geometric mean"""
        return (self.instruction_efficiency * 
                self.allocation_efficiency * 
                self.memory_efficiency * 
                self.orchestration_efficiency) ** 0.25


class SCUBreakdown(BaseModel):
    """Detailed SCU calculation breakdown"""
    raw_scu: float = Field(..., ge=0, description="Raw SCU before efficiency adjustments")
    wem: float = Field(..., ge=0.0, le=1.0, description="Workload Efficiency Multiplier")
    wem_components: WEMComponents = Field(..., description="Detailed WEM components")
    scaling_factor: float = Field(..., ge=0.0, le=1.0, description="Scaling factor for diminishing returns")
    final_scu: float = Field(..., ge=0, description="Final SCU = RawSCU × WEM × SF")
    
    # Performance characteristics
    variance_percentage: float = Field(..., description="Estimation variance as percentage")
    confidence_interval: float = Field(..., ge=0.0, le=1.0, description="Confidence level")
    calculation_method: str = Field(..., description="Method used for calculation")
    baseline_reference: str = Field(default="NVIDIA_V100_40GB", description="Baseline reference")


class PerformanceMetrics(BaseModel):
    """Performance metrics for the calculation"""
    calculation_time_ms: int = Field(..., ge=0, description="Calculation time in milliseconds")
    cache_hit: bool = Field(default=False, description="Whether result came from cache")
    model_version: str = Field(default="v1.0.0", description="SCU model version")
    coefficient_sha256: str = Field(..., description="SHA-256 of coefficients used")


class ConfidenceInterval(BaseModel):
    """Confidence interval bounds for SCU estimation"""
    lower_bound: float = Field(..., ge=0, description="Lower bound SCU value")
    upper_bound: float = Field(..., ge=0, description="Upper bound SCU value")
    confidence_level: float = Field(..., ge=0.0, le=1.0, description="Confidence level (e.g., 0.95)")


class SCUCalculationResponse(BaseModel):
    """Response from SCU calculation"""
    request_id: str = Field(..., description="Original request ID")
    success: bool = Field(..., description="Whether calculation succeeded")
    
    # Core results
    scu_breakdown: Optional[SCUBreakdown] = Field(default=None, description="Detailed SCU breakdown")
    confidence_interval: Optional[ConfidenceInterval] = Field(default=None, description="Confidence bounds")
    
    # Metadata
    performance: PerformanceMetrics = Field(..., description="Performance metrics")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Response timestamp")
    
    # Error handling
    error_message: Optional[str] = Field(default=None, description="Error message if calculation failed")
    warnings: List[str] = Field(default_factory=list, description="Any warnings generated")


class InstanceSCULookup(BaseModel):
    """Precomputed SCU values for known instance types"""
    provider: Provider = Field(..., description="Cloud provider")
    instance_type: str = Field(..., description="Instance type")
    region: str = Field(..., description="Cloud region")
    
    # Hardware specs for reference
    hardware: HardwareSpecs = Field(..., description="Instance hardware specifications")
    
    # Precomputed SCU values by workload type
    scu_values: Dict[WorkloadType, float] = Field(..., description="SCU values by workload type")
    
    # Metadata
    last_updated: datetime = Field(..., description="When these values were last computed")
    data_source: str = Field(..., description="Source of the instance data")


class BatchSCUCalculationRequest(BaseModel):
    """Request for batch SCU calculations"""
    calculations: List[SCUCalculationRequest] = Field(
        ..., 
        min_items=1, 
        max_items=100, 
        description="List of SCU calculation requests"
    )
    batch_id: str = Field(default_factory=lambda: str(uuid.uuid4()), description="Batch ID")


class BatchSCUCalculationResponse(BaseModel):
    """Response for batch SCU calculations"""
    batch_id: str = Field(..., description="Batch ID")
    total_requests: int = Field(..., ge=1, description="Total number of requests")
    successful_calculations: int = Field(..., ge=0, description="Number of successful calculations")
    failed_calculations: int = Field(..., ge=0, description="Number of failed calculations")
    
    results: List[SCUCalculationResponse] = Field(..., description="Individual calculation results")
    
    # Batch metadata
    total_time_ms: int = Field(..., ge=0, description="Total batch processing time")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Batch completion timestamp")


# Health check models
class HealthStatus(BaseModel):
    """Health check response"""
    status: str = Field(..., description="Service status")
    version: str = Field(..., description="Service version")
    uptime_seconds: float = Field(..., description="Uptime in seconds")
    redis_connected: bool = Field(..., description="Redis connection status")
    model_loaded: bool = Field(..., description="Whether SCU model is loaded")
    cache_stats: Dict[str, Union[int, float]] = Field(default_factory=dict, description="Cache statistics")


# Metrics models for monitoring
class SCUCalculationMetrics(BaseModel):
    """Metrics for monitoring SCU calculations"""
    total_calculations: int = Field(..., description="Total calculations performed")
    successful_calculations: int = Field(..., description="Successful calculations")
    failed_calculations: int = Field(..., description="Failed calculations")
    cache_hits: int = Field(..., description="Cache hits")
    cache_misses: int = Field(..., description="Cache misses")
    
    # Performance metrics
    avg_calculation_time_ms: float = Field(..., description="Average calculation time")
    p95_calculation_time_ms: float = Field(..., description="P95 calculation time")
    p99_calculation_time_ms: float = Field(..., description="P99 calculation time")
    
    # Time window
    window_start: datetime = Field(..., description="Metrics window start")
    window_end: datetime = Field(..., description="Metrics window end")