"""
Intent classification API endpoint for SCU Explorer
Provides domain classification based on workload descriptions
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Tuple, Optional, Dict, Any
import sys
import os

# Add the intent classifier to the Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '../../../../..'))

from src.intent_classifier.intent_classifier import create_classifier, ClassificationResult

router = APIRouter(prefix="/api/v1", tags=["intent-classification"])

# Global classifier instance for reuse
_classifier = None


def get_classifier():
    """Get or create classifier instance"""
    global _classifier
    if _classifier is None:
        _classifier = create_classifier()
    return _classifier


class IntentClassificationRequest(BaseModel):
    """Request model for intent classification"""
    text: str = Field(..., min_length=1, max_length=1000, description="Text to classify")
    resource_params: Optional[Dict[str, Any]] = Field(None, description="Optional resource parameters")


class IntentClassificationResponse(BaseModel):
    """Response model for intent classification"""
    domain: str = Field(..., description="Predicted domain")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score (0-1)")
    reasoning: List[str] = Field(..., description="List of reasons for the classification")
    alternatives: List[Tuple[str, float]] = Field(..., description="Alternative domains with confidence scores")
    explanation: str = Field(..., description="Human-readable explanation")


class DomainSuggestionsResponse(BaseModel):
    """Response model for domain suggestions"""
    suggestions: List[Tuple[str, float]] = Field(..., description="Domain suggestions with confidence scores")


@router.post("/classify-intent", response_model=IntentClassificationResponse)
async def classify_intent(request: IntentClassificationRequest):
    """
    Classify workload intent based on text description
    
    Returns domain prediction with confidence score and reasoning
    """
    try:
        classifier = get_classifier()
        result = classifier.classify_intent(request.text, request.resource_params)
        
        # Generate explanation
        explanation = classifier.explain_classification(result)
        
        return IntentClassificationResponse(
            domain=result.domain,
            confidence=result.confidence,
            reasoning=result.reasoning,
            alternatives=result.alternatives,
            explanation=explanation
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Classification failed: {str(e)}"
        )


@router.get("/domain-suggestions", response_model=DomainSuggestionsResponse)
async def get_domain_suggestions(
    text: str = Field(..., min_length=3, max_length=500),
    max_suggestions: int = Field(3, ge=1, le=5)
):
    """
    Get domain suggestions for partial text input
    
    Useful for autocomplete and real-time suggestions
    """
    try:
        classifier = get_classifier()
        suggestions = classifier.get_domain_suggestions(text, max_suggestions)
        
        return DomainSuggestionsResponse(suggestions=suggestions)
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get suggestions: {str(e)}"
        )


@router.get("/domains", response_model=Dict[str, str])
async def get_available_domains():
    """
    Get list of available domains with descriptions
    
    Returns mapping of domain keys to human-readable descriptions
    """
    domains = {
        "ml-training": "Machine Learning training with GPU acceleration",
        "hpc": "High Performance Computing simulation workloads",
        "web-service": "Web service and API workloads with variable traffic",
        "data-analytics": "Data analytics and ETL pipeline workloads", 
        "batch": "Batch processing and data pipeline workloads",
        "inference": "ML inference and real-time prediction workloads"
    }
    
    return domains


@router.post("/classify-intent/explain")
async def explain_classification(request: IntentClassificationRequest):
    """
    Get detailed explanation of classification process
    
    Returns extended reasoning and domain matching details
    """
    try:
        classifier = get_classifier()
        result = classifier.classify_intent(request.text, request.resource_params)
        
        # Get detailed explanation
        explanation = classifier.explain_classification(result)
        
        # Calculate detailed scores for each domain
        domain_details = {}
        for domain_name in classifier.domain_patterns.keys():
            # This is a simplified version - in practice, you'd expose more internal scoring
            domain_details[domain_name] = {
                "final_score": 0.0,  # Would need to expose from classifier
                "keyword_matches": [],
                "pattern_matches": [],
                "resource_match": False
            }
        
        return {
            "classification": {
                "domain": result.domain,
                "confidence": result.confidence,
                "reasoning": result.reasoning,
                "alternatives": result.alternatives
            },
            "explanation": explanation,
            "domain_scores": domain_details,
            "input_analysis": {
                "text_length": len(request.text),
                "has_code_patterns": any("import" in request.text.lower() or "def " in request.text.lower() for _ in [1]),
                "has_technical_keywords": len([w for w in request.text.lower().split() if w in ["gpu", "cpu", "api", "train", "model"]]) > 0
            }
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Explanation generation failed: {str(e)}"
        )


# Health check for intent classification service
@router.get("/classify-intent/health")
async def classification_health():
    """Health check for intent classification service"""
    try:
        classifier = get_classifier()
        
        # Test classification with simple input
        test_result = classifier.classify_intent("test web api service")
        
        return {
            "status": "healthy",
            "classifier_loaded": True,
            "test_classification": {
                "domain": test_result.domain,
                "confidence": test_result.confidence
            },
            "available_domains": len(classifier.domain_patterns),
            "version": "1.0.0"
        }
        
    except Exception as e:
        return {
            "status": "unhealthy", 
            "error": str(e),
            "classifier_loaded": False
        }