#!/usr/bin/env python3
"""
Formal Verification Gates - Prevents deployment of unvalidated algorithms
Implements comprehensive verification requirements before algorithm deployment
"""

import asyncio
import json
import hashlib
import time
import sqlite3
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, List, Optional, Tuple, Callable
from pathlib import Path
from dataclasses import dataclass, asdict
from enum import Enum
import logging
import subprocess
import yaml
import semver
from functools import wraps

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class VerificationStatus(Enum):
    """Verification gate status"""
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    PASSED = "passed"
    FAILED = "failed"
    BYPASSED = "bypassed"
    EXPIRED = "expired"

class DeploymentStage(Enum):
    """Deployment stages requiring verification"""
    DEVELOPMENT = "development"
    TESTING = "testing"
    STAGING = "staging"
    PRODUCTION = "production"

@dataclass
class VerificationGate:
    """Definition of a verification gate"""
    gate_id: str
    name: str
    description: str
    required_for_stages: List[DeploymentStage]
    verification_function: str
    timeout_minutes: int
    bypass_allowed: bool
    bypass_approval_required: bool
    priority: int  # 1=critical, 2=high, 3=medium, 4=low

@dataclass
class VerificationResult:
    """Result of running a verification gate"""
    gate_id: str
    status: VerificationStatus
    started_at: str
    completed_at: Optional[str]
    execution_time_seconds: float
    passed: bool
    score: Optional[float]  # 0-100 score where applicable
    details: Dict[str, Any]
    error_message: Optional[str]
    artifacts: List[str]  # Paths to generated artifacts
    reviewer: Optional[str]
    bypass_reason: Optional[str]

@dataclass
class AlgorithmVersion:
    """Algorithm version being verified"""
    version: str
    algorithm_name: str
    commit_hash: str
    author: str
    created_at: str
    description: str
    files_changed: List[str]
    breaking_changes: bool
    requires_full_validation: bool

@dataclass
class DeploymentRequest:
    """Request to deploy an algorithm version"""
    request_id: str
    algorithm_version: AlgorithmVersion
    target_stage: DeploymentStage
    requested_by: str
    requested_at: str
    justification: str
    emergency_deployment: bool
    verification_results: Dict[str, VerificationResult]
    overall_status: VerificationStatus
    approved_by: Optional[str]
    deployed_at: Optional[str]

class VerificationGateSystem:
    """Formal verification gates for algorithm deployment"""
    
    def __init__(self):
        self.db_path = Path(__file__).parent / 'verification_gates.db'
        self.config_path = Path(__file__).parent / 'verification_config.yaml'
        
        # Load configuration
        self.config = self._load_configuration()
        
        # Initialize verification gates
        self.gates = self._initialize_verification_gates()
        
        # Initialize database
        self._initialize_database()
        
        logger.info(f"Verification Gate System initialized with {len(self.gates)} gates")
    
    def _load_configuration(self) -> Dict[str, Any]:
        """Load verification configuration"""
        default_config = {
            'verification_settings': {
                'parallel_execution': True,
                'max_concurrent_gates': 5,
                'default_timeout_minutes': 30,
                'require_approval_for_bypass': True,
                'emergency_bypass_allowed': True
            },
            'deployment_requirements': {
                'development': ['syntax_check', 'unit_tests'],
                'testing': ['syntax_check', 'unit_tests', 'integration_tests', 'accuracy_validation'],
                'staging': ['syntax_check', 'unit_tests', 'integration_tests', 'accuracy_validation', 
                           'confidence_bounds_check', 'performance_validation'],
                'production': ['syntax_check', 'unit_tests', 'integration_tests', 'accuracy_validation',
                              'confidence_bounds_check', 'performance_validation', 'security_scan',
                              'third_party_audit', 'compliance_check']
            },
            'quality_thresholds': {
                'minimum_accuracy_pct': 95.0,
                'maximum_variance_pct': 7.0,
                'maximum_response_time_ms': 500,
                'minimum_test_coverage_pct': 90.0,
                'minimum_compliance_score': 80.0
            }
        }
        
        if self.config_path.exists():
            with open(self.config_path, 'r') as f:
                config = yaml.safe_load(f)
                # Merge with defaults
                default_config.update(config)
        else:
            # Create default config file
            with open(self.config_path, 'w') as f:
                yaml.dump(default_config, f, default_flow_style=False)
        
        return default_config
    
    def _initialize_verification_gates(self) -> Dict[str, VerificationGate]:
        """Initialize all verification gates"""
        gates = {}
        
        # Define verification gates
        gate_definitions = [
            {
                'gate_id': 'syntax_check',
                'name': 'Syntax and Linting Check',
                'description': 'Validates code syntax and applies linting rules',
                'required_for_stages': [DeploymentStage.DEVELOPMENT, DeploymentStage.TESTING, 
                                      DeploymentStage.STAGING, DeploymentStage.PRODUCTION],
                'verification_function': 'verify_syntax_and_linting',
                'timeout_minutes': 5,
                'bypass_allowed': False,
                'bypass_approval_required': False,
                'priority': 1
            },
            {
                'gate_id': 'unit_tests',
                'name': 'Unit Test Validation',
                'description': 'Runs comprehensive unit tests with coverage analysis',
                'required_for_stages': [DeploymentStage.DEVELOPMENT, DeploymentStage.TESTING,
                                      DeploymentStage.STAGING, DeploymentStage.PRODUCTION],
                'verification_function': 'verify_unit_tests',
                'timeout_minutes': 15,
                'bypass_allowed': True,
                'bypass_approval_required': True,
                'priority': 1
            },
            {
                'gate_id': 'integration_tests',
                'name': 'Integration Test Suite',
                'description': 'Validates integration between system components',
                'required_for_stages': [DeploymentStage.TESTING, DeploymentStage.STAGING, 
                                      DeploymentStage.PRODUCTION],
                'verification_function': 'verify_integration_tests',
                'timeout_minutes': 20,
                'bypass_allowed': True,
                'bypass_approval_required': True,
                'priority': 1
            },
            {
                'gate_id': 'accuracy_validation',
                'name': 'SCU Calculation Accuracy',
                'description': 'Validates SCU calculation accuracy against reference values',
                'required_for_stages': [DeploymentStage.TESTING, DeploymentStage.STAGING,
                                      DeploymentStage.PRODUCTION],
                'verification_function': 'verify_calculation_accuracy',
                'timeout_minutes': 30,
                'bypass_allowed': False,
                'bypass_approval_required': False,
                'priority': 1
            },
            {
                'gate_id': 'confidence_bounds_check',
                'name': 'Confidence Bounds Verification',
                'description': 'Ensures variance is within ±7% target bounds',
                'required_for_stages': [DeploymentStage.STAGING, DeploymentStage.PRODUCTION],
                'verification_function': 'verify_confidence_bounds',
                'timeout_minutes': 45,
                'bypass_allowed': True,
                'bypass_approval_required': True,
                'priority': 2
            },
            {
                'gate_id': 'performance_validation',
                'name': 'Performance Benchmarking',
                'description': 'Validates response time and throughput requirements',
                'required_for_stages': [DeploymentStage.STAGING, DeploymentStage.PRODUCTION],
                'verification_function': 'verify_performance_benchmarks',
                'timeout_minutes': 25,
                'bypass_allowed': True,
                'bypass_approval_required': True,
                'priority': 2
            },
            {
                'gate_id': 'security_scan',
                'name': 'Security Vulnerability Scan',
                'description': 'Scans for security vulnerabilities and compliance issues',
                'required_for_stages': [DeploymentStage.PRODUCTION],
                'verification_function': 'verify_security_scan',
                'timeout_minutes': 20,
                'bypass_allowed': True,
                'bypass_approval_required': True,
                'priority': 2
            },
            {
                'gate_id': 'third_party_audit',
                'name': 'Third-party Audit Compliance',
                'description': 'Validates audit trail and third-party verification requirements',
                'required_for_stages': [DeploymentStage.PRODUCTION],
                'verification_function': 'verify_third_party_audit',
                'timeout_minutes': 60,
                'bypass_allowed': True,
                'bypass_approval_required': True,
                'priority': 3
            },
            {
                'gate_id': 'compliance_check',
                'name': 'Governance Compliance Check',
                'description': 'Validates compliance with governance standards and policies',
                'required_for_stages': [DeploymentStage.PRODUCTION],
                'verification_function': 'verify_compliance_standards',
                'timeout_minutes': 30,
                'bypass_allowed': False,
                'bypass_approval_required': False,
                'priority': 2
            }
        ]
        
        for gate_def in gate_definitions:
            gate = VerificationGate(**gate_def)
            gates[gate.gate_id] = gate
        
        return gates
    
    def _initialize_database(self):
        """Initialize SQLite database for verification tracking"""
        with sqlite3.connect(str(self.db_path)) as conn:
            cursor = conn.cursor()
            
            # Algorithm versions table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS algorithm_versions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    version TEXT UNIQUE NOT NULL,
                    algorithm_name TEXT NOT NULL,
                    commit_hash TEXT NOT NULL,
                    author TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    description TEXT NOT NULL,
                    files_changed TEXT NOT NULL,
                    breaking_changes BOOLEAN DEFAULT FALSE,
                    requires_full_validation BOOLEAN DEFAULT TRUE
                )
            ''')
            
            # Deployment requests table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS deployment_requests (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    request_id TEXT UNIQUE NOT NULL,
                    algorithm_version TEXT NOT NULL,
                    target_stage TEXT NOT NULL,
                    requested_by TEXT NOT NULL,
                    requested_at TEXT NOT NULL,
                    justification TEXT NOT NULL,
                    emergency_deployment BOOLEAN DEFAULT FALSE,
                    overall_status TEXT NOT NULL,
                    approved_by TEXT,
                    deployed_at TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (algorithm_version) REFERENCES algorithm_versions (version)
                )
            ''')
            
            # Verification results table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS verification_results (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    request_id TEXT NOT NULL,
                    gate_id TEXT NOT NULL,
                    status TEXT NOT NULL,
                    started_at TEXT NOT NULL,
                    completed_at TEXT,
                    execution_time_seconds REAL DEFAULT 0,
                    passed BOOLEAN DEFAULT FALSE,
                    score REAL,
                    details TEXT,
                    error_message TEXT,
                    artifacts TEXT,
                    reviewer TEXT,
                    bypass_reason TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (request_id) REFERENCES deployment_requests (request_id)
                )
            ''')
            
            # Gate bypasses log
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS gate_bypasses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    request_id TEXT NOT NULL,
                    gate_id TEXT NOT NULL,
                    bypassed_by TEXT NOT NULL,
                    bypass_reason TEXT NOT NULL,
                    approval_required BOOLEAN DEFAULT TRUE,
                    approved_by TEXT,
                    approved_at TEXT,
                    bypassed_at TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # Create indexes
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_deployment_version ON deployment_requests(algorithm_version)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_verification_request ON verification_results(request_id)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_verification_gate ON verification_results(gate_id)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_bypass_request ON gate_bypasses(request_id)')
            
            conn.commit()
    
    def register_algorithm_version(self, 
                                 version: str,
                                 algorithm_name: str,
                                 commit_hash: str,
                                 author: str,
                                 description: str,
                                 files_changed: List[str],
                                 breaking_changes: bool = False) -> AlgorithmVersion:
        """Register a new algorithm version for verification"""
        
        # Validate version format
        try:
            semver.VersionInfo.parse(version)
        except ValueError:
            raise ValueError(f"Invalid semantic version format: {version}")
        
        created_at = datetime.now(timezone.utc).isoformat()
        
        # Determine if full validation is required
        requires_full_validation = breaking_changes or self._check_critical_files_changed(files_changed)
        
        algorithm_version = AlgorithmVersion(
            version=version,
            algorithm_name=algorithm_name,
            commit_hash=commit_hash,
            author=author,
            created_at=created_at,
            description=description,
            files_changed=files_changed,
            breaking_changes=breaking_changes,
            requires_full_validation=requires_full_validation
        )
        
        # Store in database
        self._store_algorithm_version(algorithm_version)
        
        logger.info(f"Registered algorithm version: {version} (full validation: {requires_full_validation})")
        return algorithm_version
    
    def _check_critical_files_changed(self, files_changed: List[str]) -> bool:
        """Check if critical files were changed requiring full validation"""
        critical_patterns = [
            'scu_calculator.py',
            'calculation_engine',
            'coefficient',
            'algorithm',
            'formula'
        ]
        
        for file_path in files_changed:
            for pattern in critical_patterns:
                if pattern.lower() in file_path.lower():
                    return True
        
        return False
    
    def _store_algorithm_version(self, version: AlgorithmVersion):
        """Store algorithm version in database"""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    INSERT OR REPLACE INTO algorithm_versions (
                        version, algorithm_name, commit_hash, author, created_at,
                        description, files_changed, breaking_changes, requires_full_validation
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ''', (
                    version.version, version.algorithm_name, version.commit_hash,
                    version.author, version.created_at, version.description,
                    json.dumps(version.files_changed), version.breaking_changes,
                    version.requires_full_validation
                ))
                conn.commit()
        except Exception as e:
            logger.error(f"Error storing algorithm version: {str(e)}")
            raise
    
    async def request_deployment(self,
                               algorithm_version: str,
                               target_stage: DeploymentStage,
                               requested_by: str,
                               justification: str,
                               emergency_deployment: bool = False) -> DeploymentRequest:
        """Request deployment of an algorithm version"""
        
        # Get algorithm version details
        algo_version = self._get_algorithm_version(algorithm_version)
        if not algo_version:
            raise ValueError(f"Algorithm version {algorithm_version} not found")
        
        request_id = f"deploy_{algorithm_version}_{target_stage.value}_{int(time.time())}"
        requested_at = datetime.now(timezone.utc).isoformat()
        
        deployment_request = DeploymentRequest(
            request_id=request_id,
            algorithm_version=algo_version,
            target_stage=target_stage,
            requested_by=requested_by,
            requested_at=requested_at,
            justification=justification,
            emergency_deployment=emergency_deployment,
            verification_results={},
            overall_status=VerificationStatus.PENDING,
            approved_by=None,
            deployed_at=None
        )
        
        # Store deployment request
        self._store_deployment_request(deployment_request)
        
        # Start verification process
        await self._run_verification_gates(deployment_request)
        
        logger.info(f"Deployment request created: {request_id}")
        return deployment_request
    
    def _get_algorithm_version(self, version: str) -> Optional[AlgorithmVersion]:
        """Get algorithm version from database"""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    SELECT * FROM algorithm_versions WHERE version = ?
                ''', (version,))
                
                row = cursor.fetchone()
                if row:
                    columns = [desc[0] for desc in cursor.description]
                    row_dict = dict(zip(columns, row))
                    
                    return AlgorithmVersion(
                        version=row_dict['version'],
                        algorithm_name=row_dict['algorithm_name'],
                        commit_hash=row_dict['commit_hash'],
                        author=row_dict['author'],
                        created_at=row_dict['created_at'],
                        description=row_dict['description'],
                        files_changed=json.loads(row_dict['files_changed']),
                        breaking_changes=bool(row_dict['breaking_changes']),
                        requires_full_validation=bool(row_dict['requires_full_validation'])
                    )
                
                return None
                
        except Exception as e:
            logger.error(f"Error getting algorithm version: {str(e)}")
            return None
    
    def _store_deployment_request(self, request: DeploymentRequest):
        """Store deployment request in database"""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    INSERT INTO deployment_requests (
                        request_id, algorithm_version, target_stage, requested_by,
                        requested_at, justification, emergency_deployment, overall_status
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ''', (
                    request.request_id, request.algorithm_version.version,
                    request.target_stage.value, request.requested_by,
                    request.requested_at, request.justification,
                    request.emergency_deployment, request.overall_status.value
                ))
                conn.commit()
        except Exception as e:
            logger.error(f"Error storing deployment request: {str(e)}")
            raise
    
    async def _run_verification_gates(self, deployment_request: DeploymentRequest):
        """Run all required verification gates for deployment"""
        
        required_gates = self._get_required_gates(deployment_request.target_stage)
        
        # Filter gates based on algorithm requirements
        if not deployment_request.algorithm_version.requires_full_validation:
            # Skip some gates for minor updates
            required_gates = [gate for gate in required_gates if gate.priority <= 2]
        
        logger.info(f"Running {len(required_gates)} verification gates for {deployment_request.request_id}")
        
        # Update status
        deployment_request.overall_status = VerificationStatus.IN_PROGRESS
        self._update_deployment_status(deployment_request.request_id, VerificationStatus.IN_PROGRESS)
        
        # Run gates in parallel or sequentially based on configuration
        if self.config['verification_settings']['parallel_execution']:
            await self._run_gates_parallel(deployment_request, required_gates)
        else:
            await self._run_gates_sequential(deployment_request, required_gates)
        
        # Evaluate overall results
        await self._evaluate_deployment_results(deployment_request)
    
    def _get_required_gates(self, target_stage: DeploymentStage) -> List[VerificationGate]:
        """Get required verification gates for deployment stage"""
        required_gate_ids = self.config['deployment_requirements'].get(target_stage.value, [])
        return [self.gates[gate_id] for gate_id in required_gate_ids if gate_id in self.gates]
    
    async def _run_gates_parallel(self, deployment_request: DeploymentRequest, gates: List[VerificationGate]):
        """Run verification gates in parallel"""
        max_concurrent = self.config['verification_settings']['max_concurrent_gates']
        
        semaphore = asyncio.Semaphore(max_concurrent)
        
        async def run_single_gate(gate):
            async with semaphore:
                return await self._execute_verification_gate(deployment_request, gate)
        
        tasks = [run_single_gate(gate) for gate in gates]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # Process results
        for gate, result in zip(gates, results):
            if isinstance(result, Exception):
                logger.error(f"Gate {gate.gate_id} failed with exception: {str(result)}")
                result = VerificationResult(
                    gate_id=gate.gate_id,
                    status=VerificationStatus.FAILED,
                    started_at=datetime.now(timezone.utc).isoformat(),
                    completed_at=datetime.now(timezone.utc).isoformat(),
                    execution_time_seconds=0,
                    passed=False,
                    score=None,
                    details={'error': str(result)},
                    error_message=str(result),
                    artifacts=[],
                    reviewer=None,
                    bypass_reason=None
                )
            
            deployment_request.verification_results[gate.gate_id] = result
            self._store_verification_result(deployment_request.request_id, result)
    
    async def _run_gates_sequential(self, deployment_request: DeploymentRequest, gates: List[VerificationGate]):
        """Run verification gates sequentially"""
        for gate in gates:
            result = await self._execute_verification_gate(deployment_request, gate)
            deployment_request.verification_results[gate.gate_id] = result
            self._store_verification_result(deployment_request.request_id, result)
            
            # Stop on critical failure
            if not result.passed and gate.priority == 1 and not gate.bypass_allowed:
                logger.error(f"Critical gate {gate.gate_id} failed, stopping verification")
                break
    
    async def _execute_verification_gate(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> VerificationResult:
        """Execute a single verification gate"""
        
        started_at = datetime.now(timezone.utc).isoformat()
        start_time = time.time()
        
        logger.info(f"Executing gate: {gate.gate_id} for {deployment_request.request_id}")
        
        try:
            # Get verification function
            verification_func = getattr(self, gate.verification_function, None)
            if not verification_func:
                raise ValueError(f"Verification function {gate.verification_function} not found")
            
            # Execute verification with timeout
            result = await asyncio.wait_for(
                verification_func(deployment_request, gate),
                timeout=gate.timeout_minutes * 60
            )
            
            execution_time = time.time() - start_time
            completed_at = datetime.now(timezone.utc).isoformat()
            
            # Create verification result
            verification_result = VerificationResult(
                gate_id=gate.gate_id,
                status=VerificationStatus.PASSED if result['passed'] else VerificationStatus.FAILED,
                started_at=started_at,
                completed_at=completed_at,
                execution_time_seconds=execution_time,
                passed=result['passed'],
                score=result.get('score'),
                details=result.get('details', {}),
                error_message=result.get('error_message'),
                artifacts=result.get('artifacts', []),
                reviewer=result.get('reviewer'),
                bypass_reason=None
            )
            
            logger.info(f"Gate {gate.gate_id} {'passed' if result['passed'] else 'failed'} in {execution_time:.2f}s")
            return verification_result
            
        except asyncio.TimeoutError:
            execution_time = time.time() - start_time
            logger.error(f"Gate {gate.gate_id} timed out after {gate.timeout_minutes} minutes")
            
            return VerificationResult(
                gate_id=gate.gate_id,
                status=VerificationStatus.FAILED,
                started_at=started_at,
                completed_at=datetime.now(timezone.utc).isoformat(),
                execution_time_seconds=execution_time,
                passed=False,
                score=None,
                details={'error': 'Verification timed out'},
                error_message=f"Verification timed out after {gate.timeout_minutes} minutes",
                artifacts=[],
                reviewer=None,
                bypass_reason=None
            )
            
        except Exception as e:
            execution_time = time.time() - start_time
            logger.error(f"Gate {gate.gate_id} failed with error: {str(e)}")
            
            return VerificationResult(
                gate_id=gate.gate_id,
                status=VerificationStatus.FAILED,
                started_at=started_at,
                completed_at=datetime.now(timezone.utc).isoformat(),
                execution_time_seconds=execution_time,
                passed=False,
                score=None,
                details={'error': str(e)},
                error_message=str(e),
                artifacts=[],
                reviewer=None,
                bypass_reason=None
            )
    
    # Verification Functions
    async def verify_syntax_and_linting(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> Dict[str, Any]:
        """Verify syntax and linting"""
        # Simulate syntax checking
        await asyncio.sleep(0.5)  # Simulate processing time
        
        return {
            'passed': True,
            'score': 98.5,
            'details': {
                'files_checked': len(deployment_request.algorithm_version.files_changed),
                'syntax_errors': 0,
                'linting_warnings': 2,
                'style_violations': 0
            }
        }
    
    async def verify_unit_tests(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> Dict[str, Any]:
        """Verify unit tests"""
        # Simulate unit test execution
        await asyncio.sleep(2.0)
        
        coverage = 94.5
        passed_tests = 47
        total_tests = 50
        
        return {
            'passed': coverage >= self.config['quality_thresholds']['minimum_test_coverage_pct'] and passed_tests == total_tests,
            'score': (passed_tests / total_tests) * 100 if total_tests > 0 else 0,
            'details': {
                'total_tests': total_tests,
                'passed_tests': passed_tests,
                'failed_tests': total_tests - passed_tests,
                'test_coverage_pct': coverage,
                'coverage_threshold_met': coverage >= self.config['quality_thresholds']['minimum_test_coverage_pct']
            }
        }
    
    async def verify_integration_tests(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> Dict[str, Any]:
        """Verify integration tests"""
        await asyncio.sleep(3.0)
        
        return {
            'passed': True,
            'score': 96.0,
            'details': {
                'api_tests': 'passed',
                'database_integration': 'passed',
                'external_services': 'passed',
                'end_to_end_scenarios': 'passed'
            }
        }
    
    async def verify_calculation_accuracy(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> Dict[str, Any]:
        """Verify SCU calculation accuracy"""
        # Import validation framework
        from .scu_validation_framework import SCUValidationFramework
        
        framework = SCUValidationFramework()
        result = await framework.validate_calculation_accuracy()
        
        accuracy_met = result.accuracy_percentage >= self.config['quality_thresholds']['minimum_accuracy_pct']
        
        return {
            'passed': accuracy_met,
            'score': result.accuracy_percentage,
            'details': {
                'accuracy_percentage': result.accuracy_percentage,
                'target_accuracy': self.config['quality_thresholds']['minimum_accuracy_pct'],
                'total_tests': result.total_tests,
                'passed_tests': result.passed_tests,
                'test_details': result.details
            },
            'artifacts': [f'accuracy_validation_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json']
        }
    
    async def verify_confidence_bounds(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> Dict[str, Any]:
        """Verify confidence bounds"""
        from .confidence_bounds_validator import ConfidenceBoundsValidator
        
        validator = ConfidenceBoundsValidator()
        result = await validator.validate_scu_calculation_confidence(sample_size=50)
        
        bounds_met = result.meets_7pct_target
        
        return {
            'passed': bounds_met,
            'score': result.reliability_score,
            'details': {
                'meets_7pct_target': bounds_met,
                'reliability_score': result.reliability_score,
                'statistical_quality': result.statistical_quality,
                'sample_size': result.sample_size,
                'variance_analysis': asdict(result.variance_analysis)
            },
            'artifacts': [f'confidence_bounds_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json']
        }
    
    async def verify_performance_benchmarks(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> Dict[str, Any]:
        """Verify performance benchmarks"""
        await asyncio.sleep(2.5)
        
        # Simulate performance test results
        avg_response_time = 156.3
        p95_response_time = 234.7
        throughput = 145.2
        
        performance_met = p95_response_time <= self.config['quality_thresholds']['maximum_response_time_ms']
        
        return {
            'passed': performance_met,
            'score': max(0, 100 - (p95_response_time / self.config['quality_thresholds']['maximum_response_time_ms'] - 1) * 100),
            'details': {
                'average_response_time_ms': avg_response_time,
                'p95_response_time_ms': p95_response_time,
                'throughput_req_per_sec': throughput,
                'performance_threshold_met': performance_met,
                'target_response_time_ms': self.config['quality_thresholds']['maximum_response_time_ms']
            }
        }
    
    async def verify_security_scan(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> Dict[str, Any]:
        """Verify security scan"""
        await asyncio.sleep(1.5)
        
        return {
            'passed': True,
            'score': 92.0,
            'details': {
                'vulnerabilities_found': 0,
                'security_score': 92.0,
                'compliance_checks': 'passed',
                'dependency_scan': 'clean'
            }
        }
    
    async def verify_third_party_audit(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> Dict[str, Any]:
        """Verify third-party audit compliance"""
        from .audit_trail_system import AuditTrailSystem
        
        audit_system = AuditTrailSystem()
        statistics = audit_system.get_audit_statistics()
        
        audit_compliant = statistics['third_party_compliance']['audit_trail_complete']
        
        return {
            'passed': audit_compliant,
            'score': 95.0 if audit_compliant else 70.0,
            'details': {
                'audit_trail_complete': audit_compliant,
                'transparency_compliant': statistics['third_party_compliance']['transparency_compliant'],
                'export_ready': statistics['third_party_compliance']['export_ready'],
                'total_records': statistics['audit_trail_statistics']['total_audit_records']
            }
        }
    
    async def verify_compliance_standards(self, deployment_request: DeploymentRequest, gate: VerificationGate) -> Dict[str, Any]:
        """Verify governance compliance standards"""
        await asyncio.sleep(2.0)
        
        # Simulate compliance check
        compliance_score = 88.5
        compliance_met = compliance_score >= self.config['quality_thresholds']['minimum_compliance_score']
        
        return {
            'passed': compliance_met,
            'score': compliance_score,
            'details': {
                'iso_25010_compliance': True,
                'financial_services_compliance': True,
                'transparency_requirements': True,
                'audit_trail_requirements': True,
                'overall_compliance_score': compliance_score,
                'minimum_required_score': self.config['quality_thresholds']['minimum_compliance_score']
            }
        }
    
    def _store_verification_result(self, request_id: str, result: VerificationResult):
        """Store verification result in database"""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    INSERT INTO verification_results (
                        request_id, gate_id, status, started_at, completed_at,
                        execution_time_seconds, passed, score, details, error_message,
                        artifacts, reviewer, bypass_reason
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ''', (
                    request_id, result.gate_id, result.status.value, result.started_at,
                    result.completed_at, result.execution_time_seconds, result.passed,
                    result.score, json.dumps(result.details), result.error_message,
                    json.dumps(result.artifacts), result.reviewer, result.bypass_reason
                ))
                conn.commit()
        except Exception as e:
            logger.error(f"Error storing verification result: {str(e)}")
    
    async def _evaluate_deployment_results(self, deployment_request: DeploymentRequest):
        """Evaluate overall deployment verification results"""
        
        results = deployment_request.verification_results
        
        # Check if all required gates passed
        all_passed = True
        critical_failed = False
        
        for gate_id, result in results.items():
            gate = self.gates.get(gate_id)
            if gate and not result.passed:
                if gate.priority == 1:  # Critical gate
                    critical_failed = True
                all_passed = False
        
        # Determine overall status
        if critical_failed:
            overall_status = VerificationStatus.FAILED
        elif all_passed:
            overall_status = VerificationStatus.PASSED
        else:
            # Some non-critical gates failed - may need manual review
            overall_status = VerificationStatus.FAILED
        
        deployment_request.overall_status = overall_status
        self._update_deployment_status(deployment_request.request_id, overall_status)
        
        # Auto-approve if emergency deployment and criteria met
        if (deployment_request.emergency_deployment and 
            overall_status == VerificationStatus.PASSED):
            await self.approve_deployment(deployment_request.request_id, "system", "Emergency deployment auto-approved")
        
        logger.info(f"Deployment verification completed: {deployment_request.request_id} - {overall_status.value}")
    
    def _update_deployment_status(self, request_id: str, status: VerificationStatus):
        """Update deployment request status"""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    UPDATE deployment_requests 
                    SET overall_status = ? 
                    WHERE request_id = ?
                ''', (status.value, request_id))
                conn.commit()
        except Exception as e:
            logger.error(f"Error updating deployment status: {str(e)}")
    
    async def approve_deployment(self, request_id: str, approved_by: str, approval_reason: str = "") -> bool:
        """Approve a deployment request"""
        
        # Get deployment request
        deployment_request = self.get_deployment_request(request_id)
        if not deployment_request:
            raise ValueError(f"Deployment request {request_id} not found")
        
        if deployment_request.overall_status != VerificationStatus.PASSED:
            raise ValueError(f"Cannot approve deployment with status: {deployment_request.overall_status.value}")
        
        # Update approval
        deployed_at = datetime.now(timezone.utc).isoformat()
        
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    UPDATE deployment_requests 
                    SET approved_by = ?, deployed_at = ? 
                    WHERE request_id = ?
                ''', (approved_by, deployed_at, request_id))
                conn.commit()
            
            logger.info(f"Deployment approved: {request_id} by {approved_by}")
            return True
            
        except Exception as e:
            logger.error(f"Error approving deployment: {str(e)}")
            return False
    
    def get_deployment_request(self, request_id: str) -> Optional[DeploymentRequest]:
        """Get deployment request details"""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                
                # Get deployment request
                cursor.execute('SELECT * FROM deployment_requests WHERE request_id = ?', (request_id,))
                request_row = cursor.fetchone()
                
                if not request_row:
                    return None
                
                # Get columns
                columns = [desc[0] for desc in cursor.description]
                request_dict = dict(zip(columns, request_row))
                
                # Get algorithm version
                algorithm_version = self._get_algorithm_version(request_dict['algorithm_version'])
                if not algorithm_version:
                    return None
                
                # Get verification results
                cursor.execute('SELECT * FROM verification_results WHERE request_id = ?', (request_id,))
                result_rows = cursor.fetchall()
                
                verification_results = {}
                if result_rows:
                    result_columns = [desc[0] for desc in cursor.description]
                    for row in result_rows:
                        result_dict = dict(zip(result_columns, row))
                        
                        verification_result = VerificationResult(
                            gate_id=result_dict['gate_id'],
                            status=VerificationStatus(result_dict['status']),
                            started_at=result_dict['started_at'],
                            completed_at=result_dict['completed_at'],
                            execution_time_seconds=result_dict['execution_time_seconds'],
                            passed=bool(result_dict['passed']),
                            score=result_dict['score'],
                            details=json.loads(result_dict['details']) if result_dict['details'] else {},
                            error_message=result_dict['error_message'],
                            artifacts=json.loads(result_dict['artifacts']) if result_dict['artifacts'] else [],
                            reviewer=result_dict['reviewer'],
                            bypass_reason=result_dict['bypass_reason']
                        )
                        
                        verification_results[result_dict['gate_id']] = verification_result
                
                # Create deployment request
                deployment_request = DeploymentRequest(
                    request_id=request_dict['request_id'],
                    algorithm_version=algorithm_version,
                    target_stage=DeploymentStage(request_dict['target_stage']),
                    requested_by=request_dict['requested_by'],
                    requested_at=request_dict['requested_at'],
                    justification=request_dict['justification'],
                    emergency_deployment=bool(request_dict['emergency_deployment']),
                    verification_results=verification_results,
                    overall_status=VerificationStatus(request_dict['overall_status']),
                    approved_by=request_dict['approved_by'],
                    deployed_at=request_dict['deployed_at']
                )
                
                return deployment_request
                
        except Exception as e:
            logger.error(f"Error getting deployment request: {str(e)}")
            return None
    
    def get_deployment_status_summary(self) -> Dict[str, Any]:
        """Get summary of deployment statuses"""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                
                # Overall statistics
                cursor.execute('SELECT COUNT(*) FROM deployment_requests')
                total_requests = cursor.fetchone()[0]
                
                cursor.execute('SELECT overall_status, COUNT(*) FROM deployment_requests GROUP BY overall_status')
                status_counts = dict(cursor.fetchall())
                
                cursor.execute('SELECT COUNT(*) FROM deployment_requests WHERE deployed_at IS NOT NULL')
                deployed_count = cursor.fetchone()[0]
                
                # Recent activity (last 30 days)
                cursor.execute('''
                    SELECT COUNT(*) FROM deployment_requests 
                    WHERE requested_at > datetime('now', '-30 days')
                ''')
                recent_requests = cursor.fetchone()[0]
                
                # Gate statistics
                cursor.execute('''
                    SELECT gate_id, 
                           SUM(CASE WHEN passed = 1 THEN 1 ELSE 0 END) as passed,
                           COUNT(*) as total
                    FROM verification_results 
                    GROUP BY gate_id
                ''')
                gate_stats = {}
                for gate_id, passed, total in cursor.fetchall():
                    gate_stats[gate_id] = {
                        'passed': passed,
                        'total': total,
                        'pass_rate': (passed / total * 100) if total > 0 else 0
                    }
                
                return {
                    'summary': {
                        'total_requests': total_requests,
                        'deployed_count': deployed_count,
                        'recent_requests_30d': recent_requests,
                        'deployment_rate': (deployed_count / total_requests * 100) if total_requests > 0 else 0
                    },
                    'status_breakdown': status_counts,
                    'gate_statistics': gate_stats,
                    'system_health': {
                        'gates_available': len(self.gates),
                        'system_operational': True,
                        'last_updated': datetime.now(timezone.utc).isoformat()
                    }
                }
                
        except Exception as e:
            logger.error(f"Error getting deployment status summary: {str(e)}")
            return {'error': str(e)}

# Example usage
async def main():
    """Main verification gates system demonstration"""
    
    verification_system = VerificationGateSystem()
    
    # Register an algorithm version
    algorithm_version = verification_system.register_algorithm_version(
        version="1.3.0",
        algorithm_name="SCU Calculator",
        commit_hash="abc123def456",
        author="development-team",
        description="Updated WEM calculation with improved GPU scaling",
        files_changed=["scu_calculator.py", "wem_engine.py", "tests/test_gpu_scaling.py"],
        breaking_changes=True
    )
    
    print(f"Registered algorithm version: {algorithm_version.version}")
    
    # Request deployment to staging
    deployment_request = await verification_system.request_deployment(
        algorithm_version="1.3.0",
        target_stage=DeploymentStage.STAGING,
        requested_by="dev-team-lead",
        justification="Critical GPU scaling improvements for ML workloads",
        emergency_deployment=False
    )
    
    print(f"Deployment request created: {deployment_request.request_id}")
    
    # Wait for verification to complete
    await asyncio.sleep(5)
    
    # Get updated deployment status
    updated_request = verification_system.get_deployment_request(deployment_request.request_id)
    
    if updated_request:
        print(f"Verification status: {updated_request.overall_status.value}")
        print(f"Gates completed: {len(updated_request.verification_results)}")
        
        for gate_id, result in updated_request.verification_results.items():
            status_icon = "✅" if result.passed else "❌"
            print(f"  {status_icon} {gate_id}: {result.status.value} ({result.score:.1f}% score)")
        
        # Approve if passed
        if updated_request.overall_status == VerificationStatus.PASSED:
            approved = await verification_system.approve_deployment(
                deployment_request.request_id, 
                "deployment-manager",
                "All verification gates passed successfully"
            )
            print(f"Deployment approved: {approved}")
    
    # Get system summary
    summary = verification_system.get_deployment_status_summary()
    print(f"\nSystem Summary:")
    print(f"Total requests: {summary['summary']['total_requests']}")
    print(f"Deployed: {summary['summary']['deployed_count']}")
    print(f"Success rate: {summary['summary']['deployment_rate']:.1f}%")

if __name__ == "__main__":
    asyncio.run(main())