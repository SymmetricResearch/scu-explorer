"""
Pydantic schemas for marketplace endpoints supporting transparent SCU-driven recommendations
"""

from typing import Dict, List, Optional, Any, Tuple, Union
from datetime import datetime
from pydantic import BaseModel, Field
from enum import Enum

from ....services.workload_analyzer import (
    WorkloadPattern, OptimizationGoal, WorkloadRequirements, WorkloadClassification, AnalysisResult
)
from ....services.recommendation_engine import (
    InstanceSpecs, PricingData, SCUCalculation, ResourceRecommendation
)


class RecommendationRequest(BaseModel):
    """Request for resource recommendations"""
    workload_description: str = Field(
        ...,
        min_length=10,
        max_length=5000,
        description="Natural language description of the workload requirements"
    )
    
    user_hints: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Optional structured hints (budget, timeline, preferences)"
    )
    
    max_recommendations: int = Field(
        default=10,
        ge=1,
        le=50,
        description="Maximum number of recommendations to return"
    )
    
    optimization_goal: OptimizationGoal = Field(
        default=OptimizationGoal.EFFICIENCY,
        description="Primary optimization objective"
    )
    
    include_spot_instances: bool = Field(
        default=True,
        description="Include spot instances in recommendations"
    )
    
    budget_constraint: Optional[float] = Field(
        default=None,
        gt=0,
        description="Maximum budget per hour in USD"
    )
    
    runtime_hours: Optional[float] = Field(
        default=None,
        gt=0,
        description="Expected runtime in hours for cost estimation"
    )
    
    preferred_providers: Optional[List[str]] = Field(
        default=None,
        description="Preferred cloud providers (aws, azure, gcp)"
    )
    
    preferred_regions: Optional[List[str]] = Field(
        default=None,
        description="Preferred cloud regions"
    )

    class Config:
        schema_extra = {
            "example": {
                "workload_description": "Train a large language model with 70B parameters using PyTorch on 8 V100 GPUs for 48 hours",
                "user_hints": {
                    "budget_per_hour": 50.0,
                    "deadline": "2025-08-15"
                },
                "max_recommendations": 5,
                "optimization_goal": "cost",
                "include_spot_instances": True,
                "runtime_hours": 48.0,
                "preferred_providers": ["aws", "gcp"],
                "preferred_regions": ["us-east-1", "us-central1"]
            }
        }


class RecommendationResponse(BaseModel):
    """Response with transparent SCU-driven recommendations"""
    request_id: str = Field(..., description="Unique request identifier")
    
    workload_analysis: AnalysisResult = Field(
        ...,
        description="Complete workload analysis results"
    )
    
    recommendations: List[ResourceRecommendation] = Field(
        ...,
        description="Ranked list of resource recommendations with explanations"
    )
    
    metadata: Dict[str, Any] = Field(
        ...,
        description="Additional metadata about the recommendation process"
    )
    
    methodology_explanation: str = Field(
        ...,
        description="Explanation of the methodology used for recommendations"
    )
    
    assumptions: List[str] = Field(
        ...,
        description="List of assumptions made during the analysis"
    )
    
    confidence_notes: str = Field(
        ...,
        description="Notes about confidence levels and limitations"
    )
    
    timestamp: datetime = Field(
        ...,
        description="Response generation timestamp"
    )

    class Config:
        schema_extra = {
            "example": {
                "request_id": "rec_abc12345",
                "workload_analysis": "...",
                "recommendations": "...",
                "metadata": {
                    "total_candidates_evaluated": 47,
                    "average_scu_per_dollar": 12.5,
                    "response_time_ms": 285
                },
                "methodology_explanation": "Transparent SCU-based ranking using Effective SCU = Raw SCU × WEM × SF",
                "assumptions": ["Mock pricing data", "Standard workload coefficients"],
                "confidence_notes": "Analysis confidence: 85%"
            }
        }


class WorkloadAnalysisRequest(BaseModel):
    """Request for workload analysis without recommendations"""
    workload_description: str = Field(
        ...,
        min_length=10,
        max_length=5000,
        description="Natural language workload description"
    )
    
    user_hints: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Optional structured hints"
    )

    class Config:
        schema_extra = {
            "example": {
                "workload_description": "Real-time video analytics at the edge using OpenCV and TensorFlow Lite",
                "user_hints": {
                    "expected_throughput": "100 fps",
                    "latency_requirement": "<100ms"
                }
            }
        }


class WorkloadAnalysisResponse(BaseModel):
    """Response with workload classification and parameter extraction"""
    classification: WorkloadClassification = Field(
        ...,
        description="Workload pattern classification results"
    )
    
    requirements: WorkloadRequirements = Field(
        ...,
        description="Extracted technical requirements"
    )
    
    optimization_goal: OptimizationGoal = Field(
        ...,
        description="Detected optimization preference"
    )
    
    confidence_score: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Overall analysis confidence (0-1)"
    )
    
    analysis_time_ms: int = Field(
        ...,
        description="Analysis processing time in milliseconds"
    )
    
    recommendations_hint: str = Field(
        ...,
        description="Hint for recommendation engine"
    )
    
    timestamp: datetime = Field(
        ...,
        description="Analysis completion timestamp"
    )

    class Config:
        schema_extra = {
            "example": {
                "classification": {
                    "pattern": "edge_computing",
                    "confidence": 0.87,
                    "reasoning": ["Matched keywords: edge, opencv, real-time"]
                },
                "requirements": {
                    "gpu_count": 1,
                    "latency_sensitive": True,
                    "compute_intensive": True
                },
                "optimization_goal": "performance",
                "confidence_score": 0.85,
                "analysis_time_ms": 45
            }
        }


class ABTestRequest(BaseModel):
    """Request for A/B testing transparent vs LLM recommendations"""
    test_name: str = Field(
        ...,
        min_length=3,
        max_length=100,
        description="Name for this A/B test"
    )
    
    workload_description: str = Field(
        ...,
        min_length=10,
        max_length=5000,
        description="Workload description to test both approaches"
    )
    
    user_hints: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Optional user hints"
    )
    
    max_recommendations: int = Field(
        default=5,
        ge=1,
        le=10,
        description="Number of recommendations to compare"
    )
    
    optimization_goal: OptimizationGoal = Field(
        default=OptimizationGoal.EFFICIENCY,
        description="Optimization goal for both approaches"
    )

    class Config:
        schema_extra = {
            "example": {
                "test_name": "ML Training Comparison",
                "workload_description": "Train ResNet-50 model on ImageNet dataset using 4 GPUs",
                "optimization_goal": "cost",
                "max_recommendations": 3
            }
        }


class ABTestResponse(BaseModel):
    """Response comparing transparent vs LLM approaches"""
    test_id: str = Field(..., description="Unique test identifier")
    
    test_name: str = Field(..., description="Test name")
    
    transparent_approach: Dict[str, Any] = Field(
        ...,
        description="Results from transparent SCU-based approach"
    )
    
    llm_approach: Dict[str, Any] = Field(
        ...,
        description="Results from LLM-based approach"
    )
    
    comparison_metrics: Dict[str, Any] = Field(
        ...,
        description="Detailed comparison metrics between approaches"
    )
    
    recommendation: str = Field(
        ...,
        description="Recommendation on which approach performed better"
    )
    
    timestamp: datetime = Field(
        ...,
        description="Test completion timestamp"
    )

    class Config:
        schema_extra = {
            "example": {
                "test_id": "ab_xyz789",
                "test_name": "ML Training Comparison",
                "transparent_approach": {
                    "recommendations": ["..."],
                    "confidence_score": 0.89,
                    "explanation_quality": "high",
                    "response_time_ms": 320
                },
                "llm_approach": {
                    "recommendations": ["..."],
                    "confidence_score": 0.75,
                    "explanation_quality": "medium", 
                    "response_time_ms": 1200
                },
                "comparison_metrics": {
                    "transparent_score": 8.5,
                    "llm_score": 6.8,
                    "winner": "transparent_approach"
                },
                "recommendation": "Transparent approach recommended - 25% improvement"
            }
        }


class RecommendationLogEntry(BaseModel):
    """Individual recommendation log entry for analytics"""
    request_id: str = Field(..., description="Request identifier")
    
    timestamp: datetime = Field(..., description="Request timestamp")
    
    workload_pattern: str = Field(..., description="Detected workload pattern")
    
    optimization_goal: str = Field(..., description="User optimization goal")
    
    recommendations_count: int = Field(..., description="Number of recommendations returned")
    
    confidence_score: float = Field(
        ..., 
        ge=0.0, 
        le=1.0, 
        description="Analysis confidence score"
    )
    
    response_time_ms: int = Field(..., description="Total response time")
    
    api_key_hash: int = Field(..., description="Anonymized API key hash")
    
    user_hints_provided: bool = Field(..., description="Whether user provided hints")
    
    budget_constraint: Optional[float] = Field(
        default=None,
        description="User budget constraint if provided"
    )
    
    preferred_providers: Optional[List[str]] = Field(
        default=None,
        description="User provider preferences"
    )

    class Config:
        schema_extra = {
            "example": {
                "request_id": "rec_abc123",
                "timestamp": "2025-08-07T12:00:00Z",
                "workload_pattern": "ml_training",
                "optimization_goal": "cost",
                "recommendations_count": 5,
                "confidence_score": 0.87,
                "response_time_ms": 285,
                "api_key_hash": 1234,
                "user_hints_provided": True,
                "budget_constraint": 50.0,
                "preferred_providers": ["aws", "gcp"]
            }
        }


class RecommendationFeedback(BaseModel):
    """User feedback on recommendation quality for continuous improvement"""
    request_id: str = Field(..., description="Original request ID")
    
    selected_recommendation_index: Optional[int] = Field(
        default=None,
        description="Index of recommendation user selected (if any)"
    )
    
    user_satisfaction: int = Field(
        ...,
        ge=1,
        le=5,
        description="User satisfaction rating (1-5)"
    )
    
    feedback_text: Optional[str] = Field(
        default=None,
        max_length=1000,
        description="Optional text feedback"
    )
    
    actual_cost_per_hour: Optional[float] = Field(
        default=None,
        gt=0,
        description="Actual cost per hour if user proceeded"
    )
    
    actual_performance: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Actual performance metrics if available"
    )
    
    timestamp: datetime = Field(
        default_factory=datetime.utcnow,
        description="Feedback submission timestamp"
    )

    class Config:
        schema_extra = {
            "example": {
                "request_id": "rec_abc123",
                "selected_recommendation_index": 0,
                "user_satisfaction": 4,
                "feedback_text": "Good recommendations, pricing was accurate",
                "actual_cost_per_hour": 2.45,
                "actual_performance": {
                    "training_time_hours": 12.5,
                    "throughput": "85 samples/sec"
                }
            }
        }


class ConfidenceMetrics(BaseModel):
    """Confidence metrics for recommendation transparency"""
    overall_confidence: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Overall recommendation confidence"
    )
    
    workload_classification_confidence: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Confidence in workload pattern classification"
    )
    
    scu_calculation_confidence: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Confidence in SCU calculations"
    )
    
    pricing_data_freshness: int = Field(
        ...,
        ge=0,
        description="Age of pricing data in minutes"
    )
    
    instance_compatibility_score: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="How well instances match workload requirements"
    )
    
    uncertainty_bounds: Tuple[float, float] = Field(
        ...,
        description="Lower and upper uncertainty bounds for recommendations"
    )

    class Config:
        schema_extra = {
            "example": {
                "overall_confidence": 0.87,
                "workload_classification_confidence": 0.91,
                "scu_calculation_confidence": 0.85,
                "pricing_data_freshness": 3,
                "instance_compatibility_score": 0.89,
                "uncertainty_bounds": [0.78, 0.96]
            }
        }


class ExplanationDetails(BaseModel):
    """Detailed explanations for transparency"""
    methodology: str = Field(
        ...,
        description="High-level methodology explanation"
    )
    
    scu_formula_explanation: str = Field(
        ...,
        description="Explanation of SCU calculation formula"
    )
    
    ranking_criteria: List[str] = Field(
        ...,
        description="List of criteria used for ranking"
    )
    
    workload_assumptions: List[str] = Field(
        ...,
        description="Assumptions made about the workload"
    )
    
    data_sources: List[str] = Field(
        ...,
        description="Data sources used for recommendations"
    )
    
    limitations: List[str] = Field(
        ...,
        description="Known limitations of the approach"
    )

    class Config:
        schema_extra = {
            "example": {
                "methodology": "Deterministic SCU-based ranking with transparent calculations",
                "scu_formula_explanation": "Effective SCU = Raw SCU × Workload Efficiency Multiplier × Scaling Factor",
                "ranking_criteria": ["SCU per dollar", "Workload compatibility", "Performance optimization"],
                "workload_assumptions": ["Single-node training", "Standard dataset size", "Normal utilization"],
                "data_sources": ["Instance catalog", "Real-time pricing APIs", "SCU coefficient database"],
                "limitations": ["Mock pricing data", "Limited to major cloud providers", "No spot price predictions"]
            }
        }