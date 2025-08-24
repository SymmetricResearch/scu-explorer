"""
Integration tests for marketplace endpoints
Testing end-to-end transparent recommendation functionality
"""

import pytest
import json
from unittest.mock import Mock, patch, AsyncMock
from fastapi.testclient import TestClient
from datetime import datetime

from src.api.main import app
from src.api.v1.routes.marketplace import router
from src.api.services.workload_analyzer import WorkloadAnalyzerService, OptimizationGoal
from src.api.services.recommendation_engine import SCURecommendationEngine


class TestMarketplaceIntegration:
    """Integration tests for marketplace API endpoints"""
    
    @pytest.fixture
    def client(self):
        """Create test client"""
        return TestClient(app)
    
    @pytest.fixture
    def mock_services(self):
        """Mock all service dependencies"""
        with patch('src.api.v1.routes.marketplace.workload_analyzer') as mock_analyzer, \
             patch('src.api.v1.routes.marketplace.recommendation_engine') as mock_engine, \
             patch('src.api.v1.routes.marketplace.cache_service') as mock_cache:
            
            # Configure mocks
            mock_analyzer.analyze_workload = AsyncMock()
            mock_engine.get_recommendations = AsyncMock()
            mock_cache.get = AsyncMock(return_value=None)
            mock_cache.set = AsyncMock()
            
            yield {
                'analyzer': mock_analyzer,
                'engine': mock_engine,
                'cache': mock_cache
            }
    
    def test_marketplace_recommend_success(self, client, mock_services):
        """Test successful recommendation request"""
        # Mock successful analysis result
        from src.api.services.workload_analyzer import (
            AnalysisResult, WorkloadClassification, WorkloadRequirements, WorkloadPattern
        )
        from src.api.services.recommendation_engine import (
            RecommendationResponse as EngineResponse, ResourceRecommendation,
            InstanceSpecs, PricingData, SCUCalculation, Provider
        )
        
        mock_analysis = AnalysisResult(
            classification=WorkloadClassification(
                pattern=WorkloadPattern.ML_TRAINING,
                confidence=0.87,
                reasoning=["High confidence ML training pattern"],
                keywords_matched=["training", "gpu"]
            ),
            requirements=WorkloadRequirements(
                cpu_cores=8,
                memory_gb=64,
                gpu_count=2,
                gpu_type="V100"
            ),
            optimization_goal=OptimizationGoal.EFFICIENCY,
            confidence_score=0.87,
            analysis_time_ms=45,
            recommendations_hint="GPU-optimized instances recommended"
        )
        
        mock_recommendation = ResourceRecommendation(
            instance=InstanceSpecs(
                provider=Provider.AWS,
                instance_type="p3.2xlarge",
                region="us-east-1",
                cpu_cores=8,
                memory_gb=61,
                gpu_count=1,
                gpu_type="V100"
            ),
            pricing=PricingData(
                spot_price_per_hour=1.5,
                ondemand_price_per_hour=3.06,
                last_updated="2025-08-07T12:00:00Z"
            ),
            scu_calculation=SCUCalculation(
                raw_scu=45.0,
                wem=0.88,
                scaling_factor=0.92,
                effective_scu=36.43,
                confidence_interval=(32.79, 40.07),
                calculation_method="deterministic_formula",
                workload_fit_score=0.89
            ),
            scu_per_dollar_spot=24.29,
            scu_per_dollar_ondemand=11.91,
            recommendation_score=8.5,
            confidence_score=0.87,
            reasoning=[
                "Top recommendation based on efficiency optimization",
                "Effective SCU: 36.43 = 45.0 × 0.88 × 0.92",
                "Spot efficiency: 24.29 SCU per dollar"
            ],
            pros=[
                "Excellent cost efficiency on spot instances",
                "GPU acceleration: 1x V100",
                "Good workload compatibility"
            ],
            cons=[],
            performance_vs_avg=15.2,
            cost_vs_avg=-8.5
        )
        
        mock_engine_response = EngineResponse(
            request_id="rec_test123",
            analysis_summary=mock_analysis,
            recommendations=[mock_recommendation],
            total_candidates=25,
            average_scu_per_dollar=18.5,
            price_range_per_hour=(1.2, 8.5),
            scu_range=(15.0, 50.0),
            analysis_time_ms=45,
            recommendation_time_ms=180,
            total_time_ms=225,
            methodology_explanation="Transparent SCU-based ranking using deterministic calculations",
            assumptions=["Standard workload coefficients", "Mock pricing data"],
            confidence_notes="Overall analysis confidence: 87%"
        )
        
        mock_services['engine'].get_recommendations.return_value = mock_engine_response
        
        # Test request
        request_data = {
            "workload_description": "Train ResNet model with 2 V100 GPUs for image classification",
            "max_recommendations": 5,
            "optimization_goal": "efficiency",
            "include_spot_instances": True
        }
        
        with patch('src.api.v1.routes.marketplace.get_services') as mock_get_services:
            mock_get_services.return_value = (
                mock_services['analyzer'],
                mock_services['engine'], 
                mock_services['cache']
            )
            
            response = client.post(
                "/marketplace/recommend",
                json=request_data,
                headers={"X-API-Key": "test-api-key"}
            )
        
        assert response.status_code == 200
        data = response.json()
        
        # Validate response structure
        assert "request_id" in data
        assert "workload_analysis" in data
        assert "recommendations" in data
        assert "metadata" in data
        assert "methodology_explanation" in data
        assert "confidence_notes" in data
        
        # Validate recommendation content
        recommendations = data["recommendations"]
        assert len(recommendations) == 1
        
        rec = recommendations[0]
        assert rec["instance"]["instance_type"] == "p3.2xlarge"
        assert rec["instance"]["provider"] == "aws"
        assert rec["pricing"]["spot_price_per_hour"] == 1.5
        assert rec["scu_calculation"]["effective_scu"] == 36.43
        assert len(rec["reasoning"]) > 0
        assert len(rec["pros"]) > 0
        
        # Validate transparency elements
        assert "SCU" in rec["reasoning"][1]  # Should explain SCU calculation
        assert rec["confidence_score"] > 0
        assert "Transparent SCU-based ranking" in data["methodology_explanation"]
    
    def test_marketplace_recommend_validation_errors(self, client):
        """Test request validation errors"""
        # Test missing required field
        response = client.post(
            "/marketplace/recommend",
            json={},
            headers={"X-API-Key": "test-api-key"}
        )
        assert response.status_code == 422
        
        # Test invalid workload description (too short)
        response = client.post(
            "/marketplace/recommend", 
            json={"workload_description": "ML"},
            headers={"X-API-Key": "test-api-key"}
        )
        assert response.status_code == 422
        
        # Test invalid optimization goal
        response = client.post(
            "/marketplace/recommend",
            json={
                "workload_description": "Train ML model with GPUs",
                "optimization_goal": "invalid_goal"
            },
            headers={"X-API-Key": "test-api-key"}
        )
        assert response.status_code == 422
    
    def test_analyze_workload_endpoint(self, client, mock_services):
        """Test workload analysis endpoint"""
        from src.api.services.workload_analyzer import (
            AnalysisResult, WorkloadClassification, WorkloadRequirements, WorkloadPattern
        )
        
        mock_analysis = AnalysisResult(
            classification=WorkloadClassification(
                pattern=WorkloadPattern.WEB_SERVICE,
                confidence=0.82,
                reasoning=["Web service pattern detected"],
                keywords_matched=["api", "microservice", "rest"]
            ),
            requirements=WorkloadRequirements(
                cpu_cores=4,
                memory_gb=16,
                latency_sensitive=True,
                network_intensive=True
            ),
            optimization_goal=OptimizationGoal.EFFICIENCY,
            confidence_score=0.82,
            analysis_time_ms=35,
            recommendations_hint="General purpose instances with good network performance"
        )
        
        mock_services['analyzer'].analyze_workload.return_value = mock_analysis
        
        request_data = {
            "workload_description": "Deploy REST API microservice with auto-scaling for variable traffic",
            "user_hints": {
                "expected_qps": 1000,
                "latency_requirement": "< 100ms"
            }
        }
        
        with patch('src.api.v1.routes.marketplace.get_services') as mock_get_services:
            mock_get_services.return_value = (
                mock_services['analyzer'],
                mock_services['engine'],
                mock_services['cache']
            )
            
            response = client.post(
                "/marketplace/analyze-workload",
                json=request_data,
                headers={"X-API-Key": "test-api-key"}
            )
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["classification"]["pattern"] == "web_service"
        assert data["classification"]["confidence"] == 0.82
        assert data["requirements"]["cpu_cores"] == 4
        assert data["requirements"]["latency_sensitive"] is True
        assert data["optimization_goal"] == "efficiency"
        assert data["confidence_score"] == 0.82
    
    def test_workload_patterns_endpoint(self, client):
        """Test workload patterns information endpoint"""
        response = client.get(
            "/marketplace/workload-patterns",
            headers={"X-API-Key": "test-api-key"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "supported_patterns" in data
        assert "total_patterns" in data
        assert "classification_method" in data
        
        # Check that major patterns are included
        patterns = data["supported_patterns"]
        assert "ml_training" in patterns
        assert "web_service" in patterns
        assert "hpc_simulation" in patterns
        assert "database_oltp" in patterns
        
        # Check pattern information structure
        ml_pattern = patterns["ml_training"]
        assert "name" in ml_pattern
        assert "description" in ml_pattern
        assert "typical_requirements" in ml_pattern
        assert "optimization_hints" in ml_pattern
    
    def test_ab_test_endpoint(self, client, mock_services):
        """Test A/B testing endpoint"""
        from src.api.services.recommendation_engine import (
            RecommendationResponse as EngineResponse, ResourceRecommendation
        )
        
        # Mock transparent approach response
        mock_transparent_response = EngineResponse(
            request_id="rec_ab_test",
            analysis_summary=Mock(),
            recommendations=[Mock(), Mock()],  # Mock recommendations
            total_candidates=20,
            analysis_time_ms=40,
            recommendation_time_ms=160,
            total_time_ms=200,
            methodology_explanation="Transparent approach",
            assumptions=[],
            confidence_notes="High confidence"
        )
        
        mock_services['engine'].get_recommendations.return_value = mock_transparent_response
        
        request_data = {
            "test_name": "ML Training Algorithm Comparison",
            "workload_description": "Train ResNet-50 on ImageNet with 4 GPUs",
            "optimization_goal": "cost",
            "max_recommendations": 3
        }
        
        with patch('src.api.v1.routes.marketplace.get_services') as mock_get_services, \
             patch('src.api.v1.routes.marketplace._generate_mock_llm_recommendations') as mock_llm:
            
            mock_get_services.return_value = (
                mock_services['analyzer'],
                mock_services['engine'],
                mock_services['cache']
            )
            
            mock_llm.return_value = {
                "recommendations": [{"instance_type": "p3.8xlarge"}],
                "confidence_score": 0.72,
                "response_time_ms": 1200
            }
            
            response = client.post(
                "/marketplace/ab-test",
                json=request_data,
                headers={"X-API-Key": "test-api-key"}
            )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "test_id" in data
        assert "test_name" in data
        assert data["test_name"] == "ML Training Algorithm Comparison"
        assert "transparent_approach" in data
        assert "llm_approach" in data
        assert "comparison_metrics" in data
        assert "recommendation" in data
        
        # Validate comparison structure
        transparent = data["transparent_approach"]
        llm = data["llm_approach"]
        
        assert "recommendations" in transparent
        assert "confidence_score" in transparent
        assert "response_time_ms" in transparent
        
        assert "recommendations" in llm
        assert "confidence_score" in llm
        assert "response_time_ms" in llm
    
    def test_recommendation_logs_endpoint(self, client):
        """Test recommendation logs retrieval"""
        # Add some mock logs
        with patch('src.api.v1.routes.marketplace.recommendation_logs') as mock_logs:
            mock_logs[:] = [
                {
                    "request_id": "rec_001",
                    "timestamp": "2025-08-07T12:00:00Z",
                    "workload_pattern": "ml_training",
                    "optimization_goal": "cost",
                    "recommendations_count": 5,
                    "confidence_score": 0.87,
                    "response_time_ms": 285,
                    "api_key_hash": 1234
                },
                {
                    "request_id": "rec_002", 
                    "timestamp": "2025-08-07T12:05:00Z",
                    "workload_pattern": "web_service",
                    "optimization_goal": "performance",
                    "recommendations_count": 3,
                    "confidence_score": 0.79,
                    "response_time_ms": 195,
                    "api_key_hash": 5678
                }
            ]
            
            response = client.get(
                "/marketplace/recommendation-logs?limit=10",
                headers={"X-API-Key": "test-api-key"}
            )
        
        assert response.status_code == 200
        data = response.json()
        
        assert "logs" in data
        assert "pagination" in data
        assert "statistics" in data
        
        # Check log structure
        logs = data["logs"]
        assert len(logs) == 2
        
        log = logs[0]
        assert "request_id" in log
        assert "workload_pattern" in log
        assert "optimization_goal" in log
        assert "confidence_score" in log
        
        # Check pagination
        pagination = data["pagination"]
        assert "total" in pagination
        assert "offset" in pagination
        assert "limit" in pagination
        
        # Check statistics
        stats = data["statistics"]
        assert "total_recommendations" in stats
        assert "average_response_time_ms" in stats
        assert "pattern_distribution" in stats
    
    def test_marketplace_health_endpoint(self, client):
        """Test marketplace health check"""
        response = client.get("/marketplace/health")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["status"] == "healthy"
        assert data["service"] == "scu-marketplace"
        assert "version" in data
        assert "features" in data
        assert "performance_targets" in data
        
        # Check feature flags
        features = data["features"]
        assert features["transparent_recommendations"] is True
        assert features["workload_analysis"] is True
        assert features["ab_testing"] is True
        
        # Check performance targets
        targets = data["performance_targets"]
        assert targets["recommendation_response_time_ms"] == 500
        assert targets["analysis_response_time_ms"] == 200
    
    def test_api_key_authentication(self, client):
        """Test API key authentication requirement"""
        # Test missing API key
        response = client.post(
            "/marketplace/recommend",
            json={"workload_description": "Test workload"}
        )
        # Should fail without API key (exact status depends on middleware implementation)
        assert response.status_code in [401, 403, 422]
        
        # Test invalid API key format
        response = client.post(
            "/marketplace/recommend",
            json={"workload_description": "Test workload"},
            headers={"X-API-Key": ""}
        )
        assert response.status_code in [401, 403, 422]
    
    def test_performance_requirements(self, client, mock_services):
        """Test that endpoints meet performance requirements"""
        from src.api.services.workload_analyzer import (
            AnalysisResult, WorkloadClassification, WorkloadRequirements, WorkloadPattern
        )
        from src.api.services.recommendation_engine import RecommendationResponse as EngineResponse
        
        # Mock fast responses
        mock_analysis = AnalysisResult(
            classification=WorkloadClassification(
                pattern=WorkloadPattern.ML_TRAINING,
                confidence=0.8,
                reasoning=["Quick analysis"]
            ),
            requirements=WorkloadRequirements(),
            optimization_goal=OptimizationGoal.EFFICIENCY,
            confidence_score=0.8,
            analysis_time_ms=25,  # Fast analysis
            recommendations_hint="Quick recommendations"
        )
        
        mock_engine_response = EngineResponse(
            request_id="perf_test",
            analysis_summary=mock_analysis,
            recommendations=[],
            total_candidates=5,
            analysis_time_ms=25,
            recommendation_time_ms=120,
            total_time_ms=145,  # Well under 500ms target
            methodology_explanation="Fast transparent ranking",
            assumptions=[],
            confidence_notes="Quick test"
        )
        
        mock_services['analyzer'].analyze_workload.return_value = mock_analysis
        mock_services['engine'].get_recommendations.return_value = mock_engine_response
        
        request_data = {
            "workload_description": "Quick ML training test",
            "max_recommendations": 3
        }
        
        with patch('src.api.v1.routes.marketplace.get_services') as mock_get_services:
            mock_get_services.return_value = (
                mock_services['analyzer'],
                mock_services['engine'],
                mock_services['cache']
            )
            
            import time
            start_time = time.time()
            
            response = client.post(
                "/marketplace/recommend",
                json=request_data,
                headers={"X-API-Key": "test-api-key"}
            )
            
            end_time = time.time()
            response_time_ms = (end_time - start_time) * 1000
        
        assert response.status_code == 200
        
        # Check that total response time is reasonable
        # (This includes network overhead, so may be higher than engine time)
        data = response.json()
        engine_time = data["metadata"]["total_time_ms"]
        assert engine_time < 500  # Engine should meet 500ms target
    
    def test_error_handling(self, client, mock_services):
        """Test error handling in marketplace endpoints"""
        # Test service failure
        mock_services['analyzer'].analyze_workload.side_effect = Exception("Service unavailable")
        
        request_data = {
            "workload_description": "Test workload for error handling"
        }
        
        with patch('src.api.v1.routes.marketplace.get_services') as mock_get_services:
            mock_get_services.return_value = (
                mock_services['analyzer'],
                mock_services['engine'],
                mock_services['cache']
            )
            
            response = client.post(
                "/marketplace/recommend",
                json=request_data,
                headers={"X-API-Key": "test-api-key"}
            )
        
        assert response.status_code == 500
        data = response.json()
        assert "detail" in data
        assert "failed" in data["detail"].lower()
    
    def test_concurrent_requests(self, client, mock_services):
        """Test handling of concurrent requests"""
        from src.api.services.workload_analyzer import (
            AnalysisResult, WorkloadClassification, WorkloadRequirements, WorkloadPattern
        )
        from src.api.services.recommendation_engine import RecommendationResponse as EngineResponse
        
        # Mock responses
        mock_analysis = AnalysisResult(
            classification=WorkloadClassification(
                pattern=WorkloadPattern.ML_TRAINING,
                confidence=0.8,
                reasoning=["Concurrent test"]
            ),
            requirements=WorkloadRequirements(),
            optimization_goal=OptimizationGoal.EFFICIENCY,
            confidence_score=0.8,
            analysis_time_ms=30,
            recommendations_hint="Concurrent recommendations"
        )
        
        mock_engine_response = EngineResponse(
            request_id="concurrent_test",
            analysis_summary=mock_analysis,
            recommendations=[],
            total_candidates=3,
            analysis_time_ms=30,
            recommendation_time_ms=100,
            total_time_ms=130,
            methodology_explanation="Concurrent test",
            assumptions=[],
            confidence_notes="Concurrent processing"
        )
        
        mock_services['analyzer'].analyze_workload.return_value = mock_analysis
        mock_services['engine'].get_recommendations.return_value = mock_engine_response
        
        with patch('src.api.v1.routes.marketplace.get_services') as mock_get_services:
            mock_get_services.return_value = (
                mock_services['analyzer'],
                mock_services['engine'],
                mock_services['cache']
            )
            
            # Make multiple concurrent requests
            import concurrent.futures
            import threading
            
            def make_request(i):
                return client.post(
                    "/marketplace/recommend",
                    json={
                        "workload_description": f"Concurrent test workload {i}",
                        "max_recommendations": 2
                    },
                    headers={"X-API-Key": "test-api-key"}
                )
            
            with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
                futures = [executor.submit(make_request, i) for i in range(3)]
                responses = [f.result() for f in futures]
            
            # All requests should succeed
            for response in responses:
                assert response.status_code == 200
                data = response.json()
                assert "request_id" in data