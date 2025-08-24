"""
Unit tests for WorkloadAnalyzer service
Testing transparent workload classification and parameter extraction
"""

import pytest
import asyncio
from unittest.mock import Mock, patch

from src.api.services.workload_analyzer import (
    WorkloadAnalyzerService, WorkloadPattern, OptimizationGoal,
    WorkloadRequirements, WorkloadClassification, AnalysisResult
)


class TestWorkloadAnalyzerService:
    """Test suite for WorkloadAnalyzerService"""
    
    @pytest.fixture
    def analyzer(self):
        """Create analyzer instance for testing"""
        return WorkloadAnalyzerService()
    
    @pytest.mark.asyncio
    async def test_ml_training_classification(self, analyzer):
        """Test classification of ML training workload"""
        description = ("Train a large language model using PyTorch with 8 V100 GPUs "
                      "for 48 hours on a distributed cluster with gradient descent optimization")
        
        result = await analyzer.analyze_workload(description)
        
        assert result.classification.pattern == WorkloadPattern.ML_TRAINING
        assert result.classification.confidence > 0.8
        assert "training" in result.classification.keywords_matched
        assert "pytorch" in result.classification.keywords_matched
        assert "v100" in result.classification.keywords_matched
        
        # Check extracted requirements
        assert result.requirements.gpu_count == 8
        assert result.requirements.gpu_type == "V100"
        assert result.requirements.min_runtime_hours == 48
        assert result.requirements.compute_intensive is True
        assert result.requirements.network_intensive is True
        
        # Check optimization goal detection
        assert result.optimization_goal in [OptimizationGoal.PERFORMANCE, OptimizationGoal.EFFICIENCY]
    
    @pytest.mark.asyncio
    async def test_web_service_classification(self, analyzer):
        """Test classification of web service workload"""
        description = ("Deploy a REST API microservice using Node.js with auto-scaling "
                      "to handle variable traffic loads with low latency requirements")
        
        result = await analyzer.analyze_workload(description)
        
        assert result.classification.pattern == WorkloadPattern.WEB_SERVICE
        assert result.classification.confidence > 0.7
        assert "api" in result.classification.keywords_matched
        assert "microservice" in result.classification.keywords_matched
        
        # Check extracted characteristics
        assert result.requirements.latency_sensitive is True
        assert result.requirements.network_intensive is True
        assert result.requirements.gpu_count is None or result.requirements.gpu_count == 0
    
    @pytest.mark.asyncio
    async def test_hpc_simulation_classification(self, analyzer):
        """Test classification of HPC simulation workload"""
        description = ("Run computational fluid dynamics simulation using OpenFOAM "
                      "with MPI parallelization across 64 CPU cores on a cluster")
        
        result = await analyzer.analyze_workload(description)
        
        assert result.classification.pattern == WorkloadPattern.HPC_SIMULATION
        assert result.classification.confidence > 0.8
        assert "simulation" in result.classification.keywords_matched
        assert "openfoam" in result.classification.keywords_matched
        assert "mpi" in result.classification.keywords_matched
        
        # Check extracted requirements
        assert result.requirements.cpu_cores == 64
        assert result.requirements.compute_intensive is True
        assert result.requirements.network_intensive is True
    
    @pytest.mark.asyncio
    async def test_database_oltp_classification(self, analyzer):
        """Test classification of database OLTP workload"""
        description = ("Run a PostgreSQL database with high concurrency for transactional "
                      "workloads requiring ACID compliance and low latency")
        
        result = await analyzer.analyze_workload(description)
        
        assert result.classification.pattern == WorkloadPattern.DATABASE_OLTP
        assert result.classification.confidence > 0.7
        assert "postgresql" in result.classification.keywords_matched
        assert "transactional" in result.classification.keywords_matched
        
        # Check characteristics
        assert result.requirements.latency_sensitive is True
        assert result.requirements.memory_bound is True
        assert result.requirements.io_intensive is True
    
    @pytest.mark.asyncio
    async def test_batch_processing_classification(self, analyzer):
        """Test classification of batch processing workload"""
        description = ("Process large datasets using Apache Spark for ETL operations "
                      "scheduled to run overnight with data transformation")
        
        result = await analyzer.analyze_workload(description)
        
        assert result.classification.pattern == WorkloadPattern.BATCH_PROCESSING
        assert result.classification.confidence > 0.7
        assert "spark" in result.classification.keywords_matched
        assert "batch" in result.classification.keywords_matched or "etl" in result.classification.keywords_matched
        
        # Check characteristics
        assert result.requirements.memory_bound is True
        assert result.requirements.io_intensive is True
    
    @pytest.mark.asyncio
    async def test_cost_optimization_goal_detection(self, analyzer):
        """Test detection of cost optimization goal"""
        description = ("Run ML training on a budget, looking for the cheapest option "
                      "to minimize costs while maintaining acceptable performance")
        
        result = await analyzer.analyze_workload(description)
        
        assert result.optimization_goal == OptimizationGoal.COST
        assert "budget" in result.classification.keywords_matched or "cheap" in result.classification.keywords_matched
    
    @pytest.mark.asyncio
    async def test_performance_optimization_goal_detection(self, analyzer):
        """Test detection of performance optimization goal"""
        description = ("Need the fastest possible training time for time-critical ML model "
                      "with maximum performance and speed optimization")
        
        result = await analyzer.analyze_workload(description)
        
        assert result.optimization_goal == OptimizationGoal.PERFORMANCE
    
    @pytest.mark.asyncio
    async def test_requirement_extraction_with_user_hints(self, analyzer):
        """Test requirement extraction with user hints"""
        description = "Train a neural network model for computer vision"
        user_hints = {
            "budget_per_hour": 25.0,
            "runtime_hours": 24.0,
            "cpu_cores": 16,
            "memory_gb": 64.0,
            "gpu_count": 2,
            "region": "us-east-1",
            "providers": ["aws", "gcp"]
        }
        
        result = await analyzer.analyze_workload(description, user_hints)
        
        # Check that user hints override extracted values
        assert result.requirements.max_budget_per_hour == 25.0
        assert result.requirements.min_runtime_hours == 24.0
        assert result.requirements.cpu_cores == 16
        assert result.requirements.memory_gb == 64.0
        assert result.requirements.gpu_count == 2
        assert result.requirements.region_preference == "us-east-1"
        assert result.requirements.provider_preference == ["aws", "gcp"]
    
    @pytest.mark.asyncio
    async def test_confidence_calculation(self, analyzer):
        """Test confidence score calculation"""
        # High confidence case - detailed description with specific terms
        detailed_description = ("Train ResNet-50 model using PyTorch with 4 V100 GPUs, "
                               "requiring 32 CPU cores and 128GB RAM for distributed training "
                               "with gradient descent optimization and batch size 64")
        
        detailed_result = await analyzer.analyze_workload(detailed_description)
        
        # Low confidence case - vague description
        vague_description = "Run some computation task"
        
        vague_result = await analyzer.analyze_workload(vague_description)
        
        # Detailed description should have higher confidence
        assert detailed_result.confidence_score > vague_result.confidence_score
        assert detailed_result.confidence_score > 0.7
        assert vague_result.confidence_score < 0.5
    
    @pytest.mark.asyncio
    async def test_workload_similarity(self, analyzer):
        """Test workload similarity calculation"""
        description1 = "Train ResNet model using PyTorch with 4 GPUs"
        description2 = "Train VGG model using TensorFlow with 4 GPUs"
        description3 = "Run web server with Node.js and auto-scaling"
        
        similarity_high = await analyzer.get_workload_similarity(description1, description2)
        similarity_low = await analyzer.get_workload_similarity(description1, description3)
        
        # Similar ML training workloads should have high similarity
        assert similarity_high > 0.7
        # Different workload types should have low similarity
        assert similarity_low < 0.3
    
    @pytest.mark.asyncio
    async def test_edge_computing_classification(self, analyzer):
        """Test classification of edge computing workload"""
        description = ("Deploy IoT gateway using MQTT protocol for sensor data processing "
                      "at the edge with low power consumption and real-time processing")
        
        result = await analyzer.analyze_workload(description)
        
        assert result.classification.pattern == WorkloadPattern.EDGE_COMPUTING
        assert result.classification.confidence > 0.7
        assert "iot" in result.classification.keywords_matched
        assert "mqtt" in result.classification.keywords_matched
        assert "edge" in result.classification.keywords_matched
        
        # Check characteristics
        assert result.requirements.latency_sensitive is True
        assert result.requirements.network_intensive is True
    
    @pytest.mark.asyncio
    async def test_mixed_pattern_handling(self, analyzer):
        """Test handling of descriptions with mixed patterns"""
        description = ("Train ML models and serve them via REST API with database backend "
                      "for real-time inference and batch processing capabilities")
        
        result = await analyzer.analyze_workload(description)
        
        # Should pick the strongest pattern match
        assert result.classification.pattern in [
            WorkloadPattern.ML_TRAINING,
            WorkloadPattern.ML_INFERENCE,
            WorkloadPattern.WEB_SERVICE
        ]
        assert result.classification.confidence > 0.5
    
    @pytest.mark.asyncio
    async def test_regex_pattern_extraction(self, analyzer):
        """Test regex pattern extraction for technical specifications"""
        description = ("Deploy on 16 CPU cores with 64GB memory and 2 V100 GPUs, "
                      "expecting to run for 12 hours with a budget of $5.50 per hour "
                      "in us-west-2 region using AWS")
        
        result = await analyzer.analyze_workload(description)
        
        assert result.requirements.cpu_cores == 16
        assert result.requirements.memory_gb == 64.0
        assert result.requirements.gpu_count == 2
        assert result.requirements.gpu_type == "V100"
        assert result.requirements.min_runtime_hours == 12.0
        assert result.requirements.max_budget_per_hour == 5.50
        assert result.requirements.region_preference == "us-west-2"
        assert "aws" in result.requirements.provider_preference
    
    @pytest.mark.asyncio
    async def test_fallback_classification(self, analyzer):
        """Test fallback behavior with no clear pattern matches"""
        description = "Run some generic computational task with standard resources"
        
        result = await analyzer.analyze_workload(description)
        
        # Should still return a result with low confidence
        assert result.classification.pattern is not None
        assert result.classification.confidence < 0.3
        assert result.confidence_score < 0.5
    
    @pytest.mark.asyncio
    async def test_recommendations_hint_generation(self, analyzer):
        """Test generation of hints for recommendation engine"""
        description = "Train deep learning model with 8 V100 GPUs focusing on cost optimization"
        
        result = await analyzer.analyze_workload(description)
        
        assert "GPU acceleration" in result.recommendations_hint
        assert "cost" in result.recommendations_hint.lower()
        assert len(result.recommendations_hint) > 50  # Should be descriptive
    
    @pytest.mark.asyncio
    async def test_performance_target(self, analyzer):
        """Test that analysis completes within performance target"""
        description = ("Complex workload with machine learning training using PyTorch, "
                      "distributed across multiple nodes with GPU acceleration, "
                      "requiring high memory and network bandwidth for large dataset processing")
        
        result = await analyzer.analyze_workload(description)
        
        # Should complete within reasonable time (< 200ms for analysis)
        assert result.analysis_time_ms < 200
        assert result.confidence_score > 0.0
    
    def test_pattern_keywords_coverage(self, analyzer):
        """Test that all workload patterns have keyword definitions"""
        for pattern in WorkloadPattern:
            assert pattern in analyzer.pattern_keywords
            assert len(analyzer.pattern_keywords[pattern]) > 0
            
            # Check that keywords have valid weights
            for keyword, weight in analyzer.pattern_keywords[pattern].items():
                assert isinstance(weight, float)
                assert 0.0 < weight <= 1.0
    
    def test_requirement_patterns_coverage(self, analyzer):
        """Test that requirement extraction patterns are properly defined"""
        required_patterns = [
            "cpu_cores", "memory_gb", "gpu_count", "gpu_type",
            "storage_gb", "runtime_hours", "budget_per_hour", "region", "provider"
        ]
        
        for pattern_name in required_patterns:
            assert pattern_name in analyzer.requirement_patterns
            # Test that patterns can compile (no regex errors)
            pattern = analyzer.requirement_patterns[pattern_name]
            assert pattern.pattern is not None
    
    def test_optimization_patterns_coverage(self, analyzer):
        """Test that optimization goal patterns are properly defined"""
        for goal in OptimizationGoal:
            assert goal in analyzer.optimization_patterns
            assert len(analyzer.optimization_patterns[goal]) > 0
            
            # Check that patterns are strings
            for keyword in analyzer.optimization_patterns[goal]:
                assert isinstance(keyword, str)
                assert len(keyword) > 0
    
    @pytest.mark.asyncio
    async def test_invalid_input_handling(self, analyzer):
        """Test handling of invalid or edge case inputs"""
        # Empty description
        with pytest.raises((ValueError, AssertionError)):
            await analyzer.analyze_workload("")
        
        # Very short description
        result = await analyzer.analyze_workload("ML")
        assert result.confidence_score < 0.5
        
        # Very long description (should still work)
        long_description = "ML training " * 1000
        result = await analyzer.analyze_workload(long_description)
        assert result is not None
    
    @pytest.mark.asyncio
    async def test_concurrent_analysis(self, analyzer):
        """Test concurrent analysis requests"""
        descriptions = [
            "Train neural network with GPUs",
            "Run web API service with scaling",
            "Process batch data with Spark",
            "Run HPC simulation with MPI",
            "Deploy database with high concurrency"
        ]
        
        # Run analyses concurrently
        tasks = [analyzer.analyze_workload(desc) for desc in descriptions]
        results = await asyncio.gather(*tasks)
        
        assert len(results) == len(descriptions)
        for result in results:
            assert result.confidence_score > 0.0
            assert result.classification.pattern is not None
            assert result.analysis_time_ms > 0
    
    def test_workload_catalog_integration(self, analyzer):
        """Test integration with workload catalog"""
        # Test that analyzer can find workloads in catalog
        from src.data.workload_catalog import WORKLOAD_CATALOG
        
        assert len(WORKLOAD_CATALOG) > 0
        
        # Test specific workload matching
        test_workload = WORKLOAD_CATALOG[0]  # Take first workload
        pattern_name = test_workload.category
        
        # Should be able to match workloads from catalog
        matching_workload = analyzer._find_matching_workload(
            WorkloadPattern.ML_TRAINING, 
            test_workload.description
        )
        
        # Result might be None if no match, but should not raise error
        assert matching_workload is None or isinstance(matching_workload, str)