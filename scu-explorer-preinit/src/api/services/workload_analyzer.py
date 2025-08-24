"""
WorkloadAnalyzer service for processing user workload descriptions
and extracting key parameters for transparent SCU-driven recommendations.

This service replaces LLM-based workload analysis with deterministic pattern matching
and rule-based parameter extraction for explainable recommendations.
"""

import logging
import re
from typing import Dict, List, Optional, Tuple, Any
from dataclasses import dataclass
from enum import Enum
import time

from ...data.workload_catalog import WORKLOAD_CATALOG, findWorkloadByPath, searchWorkloads

logger = logging.getLogger(__name__)


class WorkloadPattern(Enum):
    """Workload patterns for classification"""
    ML_TRAINING = "ml_training"
    ML_INFERENCE = "ml_inference" 
    HPC_SIMULATION = "hpc_simulation"
    WEB_SERVICE = "web_service"
    BATCH_PROCESSING = "batch_processing"
    DATABASE_OLTP = "database_oltp"
    DATABASE_OLAP = "database_olap"
    ANALYTICS = "analytics"
    ETL = "etl"
    EDGE_COMPUTING = "edge_computing"
    BLOCKCHAIN = "blockchain"


class OptimizationGoal(Enum):
    """User optimization preferences"""
    COST = "cost"  # Minimize cost per SCU
    PERFORMANCE = "performance"  # Maximize SCU performance
    EFFICIENCY = "efficiency"  # Balance cost and performance
    RELIABILITY = "reliability"  # Focus on stable, proven instances


@dataclass
class WorkloadRequirements:
    """Extracted workload requirements from user input"""
    cpu_cores: Optional[int] = None
    memory_gb: Optional[float] = None
    gpu_count: Optional[int] = None
    gpu_type: Optional[str] = None
    storage_gb: Optional[int] = None
    network_intensive: bool = False
    latency_sensitive: bool = False
    compute_intensive: bool = False
    memory_bound: bool = False
    io_intensive: bool = False
    min_runtime_hours: Optional[float] = None
    max_budget_per_hour: Optional[float] = None
    region_preference: Optional[str] = None
    provider_preference: Optional[List[str]] = None


@dataclass
class WorkloadClassification:
    """Classification results for a workload description"""
    pattern: WorkloadPattern
    confidence: float  # 0.0 to 1.0
    matched_workload_path: Optional[str] = None
    reasoning: List[str] = None
    extracted_requirements: Optional[WorkloadRequirements] = None
    keywords_matched: List[str] = None


@dataclass
class AnalysisResult:
    """Complete workload analysis results"""
    classification: WorkloadClassification
    requirements: WorkloadRequirements
    optimization_goal: OptimizationGoal
    confidence_score: float
    analysis_time_ms: int
    recommendations_hint: str  # Hint for recommendation engine


class WorkloadAnalyzerService:
    """
    Deterministic workload analyzer that extracts parameters from user descriptions
    without using LLM or black-box AI approaches.
    """
    
    def __init__(self):
        self.pattern_keywords = self._build_pattern_keywords()
        self.requirement_patterns = self._build_requirement_patterns()
        self.optimization_patterns = self._build_optimization_patterns()
        
    def _build_pattern_keywords(self) -> Dict[WorkloadPattern, Dict[str, float]]:
        """Build keyword patterns for workload classification with confidence weights"""
        return {
            WorkloadPattern.ML_TRAINING: {
                # High confidence keywords
                "training": 0.9, "train": 0.9, "model training": 1.0,
                "neural network": 0.9, "deep learning": 1.0, "machine learning": 0.8,
                "pytorch": 0.9, "tensorflow": 0.9, "llm": 0.9, "gpt": 0.9,
                "bert": 0.9, "transformer": 0.9, "fine-tuning": 0.9,
                "gradient descent": 0.9, "backpropagation": 0.9, "epochs": 0.8,
                # Medium confidence keywords
                "gpu intensive": 0.7, "cuda": 0.8, "batch size": 0.6,
                "learning rate": 0.7, "loss function": 0.7, "dataset": 0.5,
            },
            
            WorkloadPattern.ML_INFERENCE: {
                # High confidence keywords
                "inference": 0.9, "prediction": 0.8, "serving": 0.7,
                "real-time": 0.6, "api": 0.5, "model serving": 1.0,
                "chatbot": 0.8, "recommendation": 0.7, "classification": 0.7,
                "detection": 0.7, "recognition": 0.7,
                # Medium confidence keywords
                "latency": 0.6, "throughput": 0.6, "requests per second": 0.7,
                "low latency": 0.8, "fast response": 0.7,
            },
            
            WorkloadPattern.HPC_SIMULATION: {
                # High confidence keywords
                "simulation": 1.0, "hpc": 1.0, "high performance computing": 1.0,
                "mpi": 0.9, "openmp": 0.9, "computational fluid dynamics": 1.0,
                "cfd": 0.9, "finite element": 0.9, "molecular dynamics": 0.9,
                "gromacs": 0.9, "openfoam": 0.9, "lammps": 0.9,
                "weather modeling": 0.9, "climate simulation": 0.9,
                # Medium confidence keywords
                "parallel computing": 0.8, "cluster": 0.6, "supercomputing": 0.9,
                "scientific computing": 0.8, "numerical simulation": 0.8,
            },
            
            WorkloadPattern.WEB_SERVICE: {
                # High confidence keywords
                "web service": 1.0, "api": 0.7, "microservice": 0.9,
                "rest api": 0.9, "web server": 0.9, "http": 0.6,
                "nginx": 0.8, "apache": 0.7, "load balancer": 0.7,
                "web application": 0.8, "frontend": 0.7, "backend": 0.7,
                # Medium confidence keywords
                "scalable": 0.5, "auto-scaling": 0.7, "elastic": 0.6,
                "containerized": 0.6, "kubernetes": 0.7, "docker": 0.6,
            },
            
            WorkloadPattern.BATCH_PROCESSING: {
                # High confidence keywords
                "batch": 0.9, "batch processing": 1.0, "etl": 0.9,
                "data pipeline": 0.9, "spark": 0.8, "hadoop": 0.8,
                "mapreduce": 0.9, "data processing": 0.7,
                "scheduled job": 0.8, "cron": 0.7, "workflow": 0.6,
                # Medium confidence keywords
                "large dataset": 0.6, "data transformation": 0.7,
                "bulk processing": 0.8, "overnight job": 0.7,
            },
            
            WorkloadPattern.DATABASE_OLTP: {
                # High confidence keywords
                "database": 0.7, "oltp": 1.0, "transactional": 0.9,
                "mysql": 0.8, "postgresql": 0.8, "postgres": 0.8,
                "oracle": 0.8, "sql server": 0.8, "acid": 0.9,
                "transaction": 0.8, "concurrent users": 0.7,
                # Medium confidence keywords
                "high concurrency": 0.7, "read-write": 0.6, "rdbms": 0.7,
            },
            
            WorkloadPattern.DATABASE_OLAP: {
                # High confidence keywords  
                "olap": 1.0, "data warehouse": 0.9, "analytics": 0.6,
                "business intelligence": 0.8, "reporting": 0.7, "bi": 0.7,
                "clickhouse": 0.9, "snowflake": 0.9, "redshift": 0.9,
                "bigquery": 0.8, "columnar": 0.8,
                # Medium confidence keywords
                "aggregation": 0.6, "cube": 0.5, "dimensional": 0.6,
            },
            
            WorkloadPattern.ANALYTICS: {
                # High confidence keywords
                "analytics": 0.9, "data analysis": 0.8, "statistics": 0.7,
                "visualization": 0.7, "dashboard": 0.7, "tableau": 0.8,
                "jupyter": 0.7, "notebook": 0.6, "pandas": 0.7,
                "r studio": 0.8, "matlab": 0.7,
                # Medium confidence keywords
                "insights": 0.5, "metrics": 0.5, "kpis": 0.6,
            },
            
            WorkloadPattern.EDGE_COMPUTING: {
                # High confidence keywords
                "edge": 0.9, "iot": 0.9, "sensor": 0.8, "device": 0.6,
                "mqtt": 0.8, "edge computing": 1.0, "local processing": 0.8,
                "real-time processing": 0.7, "low power": 0.7,
                # Medium confidence keywords
                "embedded": 0.6, "raspberry pi": 0.8, "arm": 0.6,
            }
        }
    
    def _build_requirement_patterns(self) -> Dict[str, re.Pattern]:
        """Build regex patterns for extracting technical requirements"""
        return {
            "cpu_cores": re.compile(r"(\d+)\s*(?:cpu|core|vcpu|processor)s?", re.IGNORECASE),
            "memory_gb": re.compile(r"(\d+(?:\.\d+)?)\s*(?:gb|gib|g)\s*(?:memory|ram|of\s+memory)", re.IGNORECASE),
            "gpu_count": re.compile(r"(\d+)\s*(?:gpu|graphics|video\s+card)s?", re.IGNORECASE),
            "gpu_type": re.compile(r"(v100|a100|a40|k80|t4|rtx\s*\d+|titan|quadro)", re.IGNORECASE),
            "storage_gb": re.compile(r"(\d+)\s*(?:gb|tb|gib|tib)\s*(?:storage|disk|ssd|hdd)", re.IGNORECASE),
            "runtime_hours": re.compile(r"(\d+(?:\.\d+)?)\s*(?:hour|hr|h)s?", re.IGNORECASE),
            "budget_per_hour": re.compile(r"\$?(\d+(?:\.\d+)?)\s*(?:per\s+hour|/hr|/hour)", re.IGNORECASE),
            "region": re.compile(r"(?:us-east|us-west|eu-west|eu-central|ap-southeast|ap-northeast)", re.IGNORECASE),
            "provider": re.compile(r"(?:aws|amazon|azure|microsoft|gcp|google\s+cloud)", re.IGNORECASE),
        }
    
    def _build_optimization_patterns(self) -> Dict[OptimizationGoal, List[str]]:
        """Build patterns for detecting optimization goals"""
        return {
            OptimizationGoal.COST: [
                "cheap", "budget", "cost-effective", "minimize cost", "lowest price",
                "save money", "economical", "affordable", "frugal"
            ],
            OptimizationGoal.PERFORMANCE: [
                "fast", "fastest", "high performance", "maximum performance", "speed",
                "optimize for speed", "best performance", "powerful", "quick"
            ],
            OptimizationGoal.EFFICIENCY: [
                "efficient", "balanced", "good value", "cost-performance", "optimal",
                "best bang for buck", "value for money", "sweet spot"
            ],
            OptimizationGoal.RELIABILITY: [
                "reliable", "stable", "proven", "enterprise", "production-ready",
                "mission critical", "uptime", "availability", "fault tolerant"
            ]
        }
    
    async def analyze_workload(self, 
                              description: str, 
                              user_hints: Optional[Dict[str, Any]] = None) -> AnalysisResult:
        """
        Analyze user workload description and extract parameters
        
        Args:
            description: Natural language workload description
            user_hints: Optional structured hints from user (e.g. budget, timeline)
            
        Returns:
            AnalysisResult with classification, requirements, and recommendations
        """
        start_time = time.time()
        
        try:
            logger.info(f"Analyzing workload description: '{description[:100]}...'")
            
            # Step 1: Classify workload pattern
            classification = self._classify_workload(description)
            
            # Step 2: Extract technical requirements
            requirements = self._extract_requirements(description, user_hints)
            
            # Step 3: Determine optimization goal
            optimization_goal = self._determine_optimization_goal(description, user_hints)
            
            # Step 4: Calculate overall confidence
            confidence_score = self._calculate_overall_confidence(
                classification, requirements, len(description.split())
            )
            
            # Step 5: Generate recommendations hint
            recommendations_hint = self._generate_recommendations_hint(
                classification, requirements, optimization_goal
            )
            
            analysis_time_ms = int((time.time() - start_time) * 1000)
            
            result = AnalysisResult(
                classification=classification,
                requirements=requirements,
                optimization_goal=optimization_goal,
                confidence_score=confidence_score,
                analysis_time_ms=analysis_time_ms,
                recommendations_hint=recommendations_hint
            )
            
            logger.info(f"Workload analysis completed in {analysis_time_ms}ms: "
                       f"pattern={classification.pattern.value}, "
                       f"confidence={confidence_score:.2f}")
            
            return result
            
        except Exception as e:
            logger.error(f"Workload analysis failed: {str(e)}")
            raise
    
    def _classify_workload(self, description: str) -> WorkloadClassification:
        """Classify workload using pattern matching"""
        description_lower = description.lower()
        
        # Score each pattern
        pattern_scores = {}
        all_matched_keywords = []
        
        for pattern, keywords in self.pattern_keywords.items():
            score = 0.0
            matched_keywords = []
            
            for keyword, weight in keywords.items():
                if keyword in description_lower:
                    score += weight
                    matched_keywords.append(keyword)
            
            if matched_keywords:
                # Normalize by number of keywords to prevent bias toward patterns with more keywords
                normalized_score = score / len(keywords)
                pattern_scores[pattern] = {
                    'score': normalized_score,
                    'matched_keywords': matched_keywords
                }
                all_matched_keywords.extend(matched_keywords)
        
        if not pattern_scores:
            # Fallback to general pattern if no matches
            return WorkloadClassification(
                pattern=WorkloadPattern.BATCH_PROCESSING,  # Safe default
                confidence=0.1,
                reasoning=["No specific patterns matched, using general classification"],
                keywords_matched=[]
            )
        
        # Get best match
        best_pattern = max(pattern_scores.keys(), key=lambda p: pattern_scores[p]['score'])
        best_score = pattern_scores[best_pattern]['score']
        best_keywords = pattern_scores[best_pattern]['matched_keywords']
        
        # Calculate confidence based on score and keyword quality
        confidence = min(0.95, best_score)  # Cap at 95%
        
        # Try to match to specific workload in catalog
        matched_workload_path = self._find_matching_workload(best_pattern, description)
        
        reasoning = [
            f"Matched {len(best_keywords)} keywords for {best_pattern.value}",
            f"Score: {best_score:.3f}",
            f"Keywords: {', '.join(best_keywords)}"
        ]
        
        if matched_workload_path:
            reasoning.append(f"Specific workload match: {matched_workload_path}")
        
        return WorkloadClassification(
            pattern=best_pattern,
            confidence=confidence,
            matched_workload_path=matched_workload_path,
            reasoning=reasoning,
            keywords_matched=best_keywords
        )
    
    def _find_matching_workload(self, pattern: WorkloadPattern, description: str) -> Optional[str]:
        """Try to match to specific workload in catalog"""
        # Search catalog using description keywords
        search_results = searchWorkloads(description)
        
        if not search_results:
            return None
        
        # Filter by pattern compatibility
        pattern_category_map = {
            WorkloadPattern.ML_TRAINING: ["ai"],
            WorkloadPattern.ML_INFERENCE: ["ai"],
            WorkloadPattern.HPC_SIMULATION: ["hpc"],
            WorkloadPattern.WEB_SERVICE: ["web"],
            WorkloadPattern.BATCH_PROCESSING: ["etl", "analytics"],
            WorkloadPattern.DATABASE_OLTP: ["database"],
            WorkloadPattern.DATABASE_OLAP: ["database"],
            WorkloadPattern.ANALYTICS: ["analytics"],
            WorkloadPattern.ETL: ["etl"],
            WorkloadPattern.EDGE_COMPUTING: ["edge"],
            WorkloadPattern.BLOCKCHAIN: ["blockchain"]
        }
        
        compatible_categories = pattern_category_map.get(pattern, [])
        if compatible_categories:
            for workload in search_results[:3]:  # Check top 3 matches
                if workload.category in compatible_categories:
                    return workload.path
        
        # Return first match if no category filtering worked
        return search_results[0].path if search_results else None
    
    def _extract_requirements(self, description: str, user_hints: Optional[Dict[str, Any]]) -> WorkloadRequirements:
        """Extract technical requirements from description"""
        requirements = WorkloadRequirements()
        
        # Extract using regex patterns
        for req_name, pattern in self.requirement_patterns.items():
            matches = pattern.findall(description)
            if matches:
                value = matches[0]  # Take first match
                
                if req_name == "cpu_cores":
                    requirements.cpu_cores = int(value)
                elif req_name == "memory_gb":
                    requirements.memory_gb = float(value)
                elif req_name == "gpu_count":
                    requirements.gpu_count = int(value)
                elif req_name == "gpu_type":
                    requirements.gpu_type = value.upper()
                elif req_name == "storage_gb":
                    storage_val = float(value)
                    # Convert TB to GB if needed
                    if "tb" in description.lower():
                        storage_val *= 1000
                    requirements.storage_gb = int(storage_val)
                elif req_name == "runtime_hours":
                    requirements.min_runtime_hours = float(value)
                elif req_name == "budget_per_hour":
                    requirements.max_budget_per_hour = float(value)
                elif req_name == "region":
                    requirements.region_preference = value
                elif req_name == "provider":
                    if not requirements.provider_preference:
                        requirements.provider_preference = []
                    requirements.provider_preference.append(value.lower())
        
        # Extract boolean characteristics
        desc_lower = description.lower()
        requirements.network_intensive = any(word in desc_lower for word in 
                                           ["network", "distributed", "cluster", "multi-node"])
        requirements.latency_sensitive = any(word in desc_lower for word in 
                                           ["real-time", "low latency", "fast response", "immediate"])
        requirements.compute_intensive = any(word in desc_lower for word in 
                                           ["cpu intensive", "compute heavy", "calculation", "processing"])
        requirements.memory_bound = any(word in desc_lower for word in 
                                      ["memory intensive", "large dataset", "in-memory", "cache"])
        requirements.io_intensive = any(word in desc_lower for word in 
                                      ["io intensive", "disk", "storage", "read/write", "throughput"])
        
        # Apply user hints if provided
        if user_hints:
            if "budget_per_hour" in user_hints:
                requirements.max_budget_per_hour = float(user_hints["budget_per_hour"])
            if "runtime_hours" in user_hints:
                requirements.min_runtime_hours = float(user_hints["runtime_hours"])
            if "region" in user_hints:
                requirements.region_preference = user_hints["region"]
            if "providers" in user_hints:
                requirements.provider_preference = user_hints["providers"]
            if "cpu_cores" in user_hints:
                requirements.cpu_cores = int(user_hints["cpu_cores"])
            if "memory_gb" in user_hints:
                requirements.memory_gb = float(user_hints["memory_gb"])
            if "gpu_count" in user_hints:
                requirements.gpu_count = int(user_hints["gpu_count"])
        
        return requirements
    
    def _determine_optimization_goal(self, description: str, user_hints: Optional[Dict[str, Any]]) -> OptimizationGoal:
        """Determine user's optimization preference"""
        desc_lower = description.lower()
        
        # Check user hints first
        if user_hints and "optimization_goal" in user_hints:
            goal_str = user_hints["optimization_goal"].lower()
            for goal in OptimizationGoal:
                if goal.value in goal_str:
                    return goal
        
        # Score each goal based on keywords
        goal_scores = {}
        for goal, keywords in self.optimization_patterns.items():
            score = sum(1 for keyword in keywords if keyword in desc_lower)
            if score > 0:
                goal_scores[goal] = score
        
        if goal_scores:
            return max(goal_scores.keys(), key=lambda g: goal_scores[g])
        
        # Default to efficiency if no clear preference
        return OptimizationGoal.EFFICIENCY
    
    def _calculate_overall_confidence(self, 
                                    classification: WorkloadClassification,
                                    requirements: WorkloadRequirements,
                                    word_count: int) -> float:
        """Calculate overall analysis confidence score"""
        
        # Base confidence from classification
        conf = classification.confidence * 0.6
        
        # Boost confidence based on extracted requirements
        req_score = 0.0
        req_count = 0
        
        if requirements.cpu_cores is not None:
            req_score += 0.1
            req_count += 1
        if requirements.memory_gb is not None:
            req_score += 0.1
            req_count += 1
        if requirements.gpu_count is not None:
            req_score += 0.1
            req_count += 1
        if requirements.max_budget_per_hour is not None:
            req_score += 0.05
            req_count += 1
        if requirements.region_preference is not None:
            req_score += 0.05
            req_count += 1
        
        conf += req_score
        
        # Boost confidence based on description length
        if word_count > 20:
            conf += 0.1
        elif word_count > 10:
            conf += 0.05
        
        # Cap confidence
        return min(0.95, max(0.1, conf))
    
    def _generate_recommendations_hint(self,
                                     classification: WorkloadClassification,
                                     requirements: WorkloadRequirements,
                                     optimization_goal: OptimizationGoal) -> str:
        """Generate hint for recommendation engine"""
        
        hints = []
        
        # Pattern-specific hints
        pattern_hints = {
            WorkloadPattern.ML_TRAINING: "Focus on GPU instances with high memory, prefer P/G instance families",
            WorkloadPattern.ML_INFERENCE: "Balance CPU/memory with low-latency networking, consider auto-scaling",
            WorkloadPattern.HPC_SIMULATION: "CPU-optimized instances with high network bandwidth, cluster placement",
            WorkloadPattern.WEB_SERVICE: "General purpose instances with good network performance, horizontal scaling",
            WorkloadPattern.BATCH_PROCESSING: "Memory-optimized instances, spot instances for cost savings",
            WorkloadPattern.DATABASE_OLTP: "Storage-optimized instances with high IOPS, consistent performance",
            WorkloadPattern.DATABASE_OLAP: "Memory-optimized instances with high bandwidth",
            WorkloadPattern.ANALYTICS: "Compute-optimized instances with high memory",
            WorkloadPattern.EDGE_COMPUTING: "Small, cost-effective instances close to users",
        }
        
        hints.append(pattern_hints.get(classification.pattern, "General purpose instances"))
        
        # Requirements-specific hints
        if requirements.gpu_count and requirements.gpu_count > 0:
            hints.append(f"GPU acceleration required: {requirements.gpu_count} GPUs")
        
        if requirements.latency_sensitive:
            hints.append("Low-latency networking and fast storage required")
        
        if requirements.compute_intensive:
            hints.append("CPU-optimized instances preferred")
        
        if requirements.memory_bound:
            hints.append("Memory-optimized instances preferred")
        
        # Optimization goal hints
        goal_hints = {
            OptimizationGoal.COST: "Prioritize spot instances and cost-effective options",
            OptimizationGoal.PERFORMANCE: "Focus on latest generation instances with best performance",
            OptimizationGoal.EFFICIENCY: "Balance cost and performance for best value",
            OptimizationGoal.RELIABILITY: "Prefer on-demand instances with proven track record"
        }
        
        hints.append(goal_hints[optimization_goal])
        
        return " | ".join(hints)
    
    async def get_workload_similarity(self, description1: str, description2: str) -> float:
        """Calculate similarity between two workload descriptions"""
        try:
            analysis1 = await self.analyze_workload(description1)
            analysis2 = await self.analyze_workload(description2)
            
            # Pattern similarity
            pattern_sim = 1.0 if analysis1.classification.pattern == analysis2.classification.pattern else 0.0
            
            # Requirements similarity
            req_sim = self._calculate_requirements_similarity(
                analysis1.requirements, analysis2.requirements
            )
            
            # Goal similarity
            goal_sim = 1.0 if analysis1.optimization_goal == analysis2.optimization_goal else 0.0
            
            # Weighted average
            similarity = (pattern_sim * 0.5) + (req_sim * 0.3) + (goal_sim * 0.2)
            
            return similarity
            
        except Exception as e:
            logger.error(f"Similarity calculation failed: {str(e)}")
            return 0.0
    
    def _calculate_requirements_similarity(self, req1: WorkloadRequirements, req2: WorkloadRequirements) -> float:
        """Calculate similarity between requirements"""
        similarities = []
        
        # CPU similarity
        if req1.cpu_cores and req2.cpu_cores:
            cpu_sim = 1.0 - min(1.0, abs(req1.cpu_cores - req2.cpu_cores) / max(req1.cpu_cores, req2.cpu_cores))
            similarities.append(cpu_sim)
        
        # Memory similarity
        if req1.memory_gb and req2.memory_gb:
            mem_sim = 1.0 - min(1.0, abs(req1.memory_gb - req2.memory_gb) / max(req1.memory_gb, req2.memory_gb))
            similarities.append(mem_sim)
        
        # GPU similarity
        if req1.gpu_count is not None and req2.gpu_count is not None:
            gpu_sim = 1.0 if req1.gpu_count == req2.gpu_count else 0.0
            similarities.append(gpu_sim)
        
        # Boolean characteristics
        bool_attrs = ['network_intensive', 'latency_sensitive', 'compute_intensive', 'memory_bound', 'io_intensive']
        for attr in bool_attrs:
            val1 = getattr(req1, attr, False)
            val2 = getattr(req2, attr, False)
            bool_sim = 1.0 if val1 == val2 else 0.0
            similarities.append(bool_sim)
        
        return sum(similarities) / len(similarities) if similarities else 0.0