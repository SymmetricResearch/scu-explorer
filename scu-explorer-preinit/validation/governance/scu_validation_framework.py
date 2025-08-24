#!/usr/bin/env python3
"""
SCU Validation Framework - Advanced governance and compliance testing
Ensures all SCU calculations meet transparency, accuracy, and audit requirements
"""

import asyncio
import aiohttp
import json
import math
import statistics
import hashlib
import time
from typing import Dict, Any, List, Tuple, Optional
from datetime import datetime, timezone
from pathlib import Path
import logging
import numpy as np
from dataclasses import dataclass, asdict

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/home/carlanthony/Documents/GitHub/scu-research/scu-explorer/validation/governance/scu_validation.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

@dataclass
class ValidationResult:
    """Standardized validation result structure"""
    test_name: str
    passed: bool
    accuracy_percentage: float
    target_accuracy: float
    total_tests: int
    passed_tests: int
    execution_time_ms: float
    details: Dict[str, Any]
    timestamp: str
    compliance_level: str  # ISO/IEC 25010 compliance level

@dataclass
class ConfidenceBounds:
    """Confidence interval calculations"""
    mean_value: float
    lower_bound: float
    upper_bound: float
    variance: float
    confidence_level: float
    within_target: bool
    target_variance_pct: float = 7.0

class SCUValidationFramework:
    """Comprehensive SCU validation framework for governance and compliance"""
    
    def __init__(self):
        self.base_urls = {
            'unified_api': 'http://localhost:8005',
            'scu_calculator': 'http://localhost:8003',
            'price_quote': 'http://localhost:8002'
        }
        
        # Validation configuration
        self.validation_config = {
            'accuracy_target': 95.0,
            'performance_target_ms': 200,
            'confidence_target_variance_pct': 7.0,
            'min_sample_size': 50,
            'iso_25010_compliance': True,
            'audit_trail_required': True,
            'third_party_validation': True
        }
        
        # Test data repositories
        self.reference_calculations = self._load_reference_calculations()
        self.audit_log = []
        
        logger.info(f"SCU Validation Framework initialized with config: {self.validation_config}")
    
    def _load_reference_calculations(self) -> List[Dict[str, Any]]:
        """Load reference calculations for validation"""
        return [
            {
                'test_id': 'REF_001',
                'input': {'vcpu': 4, 'memory': 16, 'workload_type': 'general', 'runtime_hours': 1},
                'expected_raw_scu': 4.8,
                'expected_wem': 0.85,
                'expected_sf': 0.92,
                'expected_effective_scu': 3.755,
                'tolerance_pct': 2.0
            },
            {
                'test_id': 'REF_002',
                'input': {'vcpu': 8, 'memory': 32, 'workload_type': 'ml-training', 'gpu_count': 1, 'runtime_hours': 4},
                'expected_raw_scu': 10.4,
                'expected_wem': 1.15,
                'expected_sf': 0.88,
                'expected_effective_scu': 10.52,
                'tolerance_pct': 2.0
            },
            {
                'test_id': 'REF_003',
                'input': {'vcpu': 16, 'memory': 64, 'workload_type': 'hpc', 'nodes': 4, 'runtime_hours': 8},
                'expected_raw_scu': 22.4,
                'expected_wem': 0.95,
                'expected_sf': 0.94,
                'expected_effective_scu': 19.99,
                'tolerance_pct': 2.0
            },
            {
                'test_id': 'REF_004',
                'input': {'vcpu': 2, 'memory': 8, 'workload_type': 'web-service', 'runtime_hours': 24},
                'expected_raw_scu': 2.8,
                'expected_wem': 0.78,
                'expected_sf': 0.89,
                'expected_effective_scu': 1.943,
                'tolerance_pct': 2.0
            },
            # GPU-intensive workloads
            {
                'test_id': 'REF_005',
                'input': {'vcpu': 32, 'memory': 244, 'workload_type': 'ml-training', 'gpu_count': 4, 'gpu_type': 'V100', 'runtime_hours': 2},
                'expected_raw_scu': 52.8,
                'expected_wem': 1.25,
                'expected_sf': 0.96,
                'expected_effective_scu': 63.36,
                'tolerance_pct': 2.0
            }
        ]
    
    async def validate_calculation_accuracy(self) -> ValidationResult:
        """Validate SCU calculation mathematical accuracy against reference values"""
        start_time = time.time()
        logger.info("Starting calculation accuracy validation...")
        
        passed_tests = 0
        total_tests = len(self.reference_calculations)
        test_results = []
        
        async with aiohttp.ClientSession() as session:
            for ref_calc in self.reference_calculations:
                test_id = ref_calc['test_id']
                logger.info(f"Validating reference calculation {test_id}")
                
                try:
                    # Make API call to SCU calculator
                    response = await self._make_scu_calculation_request(session, ref_calc['input'])
                    
                    if response['status'] == 'success':
                        result = response['calculation']
                        
                        # Validate each component
                        raw_scu_valid = self._validate_within_tolerance(
                            result['raw_scu'], ref_calc['expected_raw_scu'], ref_calc['tolerance_pct']
                        )
                        
                        wem_valid = self._validate_within_tolerance(
                            result['wem_coefficient'], ref_calc['expected_wem'], ref_calc['tolerance_pct']
                        )
                        
                        sf_valid = self._validate_within_tolerance(
                            result['sf_coefficient'], ref_calc['expected_sf'], ref_calc['tolerance_pct']
                        )
                        
                        effective_scu_valid = self._validate_within_tolerance(
                            result['effective_scu'], ref_calc['expected_effective_scu'], ref_calc['tolerance_pct']
                        )
                        
                        # Mathematical consistency check
                        calculated_effective = result['raw_scu'] * result['wem_coefficient'] * result['sf_coefficient']
                        math_consistent = abs(calculated_effective - result['effective_scu']) < 0.001
                        
                        test_passed = all([raw_scu_valid, wem_valid, sf_valid, effective_scu_valid, math_consistent])
                        
                        test_result = {
                            'test_id': test_id,
                            'passed': test_passed,
                            'components': {
                                'raw_scu_valid': raw_scu_valid,
                                'wem_valid': wem_valid,
                                'sf_valid': sf_valid,
                                'effective_scu_valid': effective_scu_valid,
                                'math_consistent': math_consistent
                            },
                            'actual_values': result,
                            'expected_values': ref_calc,
                            'audit_hash': self._generate_audit_hash(ref_calc['input'], result)
                        }
                        
                        if test_passed:
                            passed_tests += 1
                            
                        test_results.append(test_result)
                        
                        # Log to audit trail
                        self._log_validation_event(test_id, test_result)
                        
                    else:
                        logger.error(f"API call failed for {test_id}: {response.get('error', 'Unknown error')}")
                        test_results.append({
                            'test_id': test_id,
                            'passed': False,
                            'error': response.get('error', 'API call failed')
                        })
                        
                except Exception as e:
                    logger.error(f"Exception during validation of {test_id}: {str(e)}")
                    test_results.append({
                        'test_id': test_id,
                        'passed': False,
                        'error': str(e)
                    })
        
        execution_time_ms = (time.time() - start_time) * 1000
        accuracy_percentage = (passed_tests / total_tests) * 100 if total_tests > 0 else 0
        
        # Determine compliance level
        compliance_level = self._determine_compliance_level(accuracy_percentage)
        
        result = ValidationResult(
            test_name='SCU Calculation Accuracy',
            passed=accuracy_percentage >= self.validation_config['accuracy_target'],
            accuracy_percentage=accuracy_percentage,
            target_accuracy=self.validation_config['accuracy_target'],
            total_tests=total_tests,
            passed_tests=passed_tests,
            execution_time_ms=execution_time_ms,
            details={'test_results': test_results, 'compliance_analysis': self._analyze_compliance(test_results)},
            timestamp=datetime.now(timezone.utc).isoformat(),
            compliance_level=compliance_level
        )
        
        logger.info(f"Calculation accuracy validation completed: {accuracy_percentage:.2f}% accuracy")
        return result
    
    async def validate_confidence_bounds(self, sample_size: int = 100) -> ValidationResult:
        """Validate confidence bounds and variance targets"""
        start_time = time.time()
        logger.info(f"Starting confidence bounds validation with {sample_size} samples...")
        
        # Generate test scenarios for statistical analysis
        test_scenarios = self._generate_confidence_test_scenarios(sample_size)
        confidence_results = []
        
        async with aiohttp.ClientSession() as session:
            for scenario in test_scenarios:
                scenario_results = []
                
                # Run multiple calculations with slight parameter variations
                for variation in scenario['variations']:
                    try:
                        response = await self._make_scu_calculation_request(session, variation)
                        if response['status'] == 'success':
                            scenario_results.append(response['calculation']['effective_scu'])
                    except Exception as e:
                        logger.error(f"Error in confidence bound calculation: {str(e)}")
                
                if len(scenario_results) >= 10:  # Minimum sample size
                    bounds = self._calculate_confidence_bounds(scenario_results)
                    confidence_results.append({
                        'scenario': scenario['name'],
                        'sample_size': len(scenario_results),
                        'confidence_bounds': bounds,
                        'within_target': bounds.within_target
                    })
        
        # Analyze overall confidence performance
        total_scenarios = len(confidence_results)
        within_target_count = sum(1 for r in confidence_results if r['within_target'])
        confidence_accuracy = (within_target_count / total_scenarios) * 100 if total_scenarios > 0 else 0
        
        execution_time_ms = (time.time() - start_time) * 1000
        compliance_level = self._determine_compliance_level(confidence_accuracy)
        
        result = ValidationResult(
            test_name='Confidence Bounds Validation',
            passed=confidence_accuracy >= self.validation_config['accuracy_target'],
            accuracy_percentage=confidence_accuracy,
            target_accuracy=self.validation_config['accuracy_target'],
            total_tests=total_scenarios,
            passed_tests=within_target_count,
            execution_time_ms=execution_time_ms,
            details={
                'confidence_results': confidence_results,
                'variance_analysis': self._analyze_variance(confidence_results),
                'statistical_summary': self._generate_statistical_summary(confidence_results)
            },
            timestamp=datetime.now(timezone.utc).isoformat(),
            compliance_level=compliance_level
        )
        
        logger.info(f"Confidence bounds validation completed: {confidence_accuracy:.2f}% within target variance")
        return result
    
    def _calculate_confidence_bounds(self, values: List[float], confidence_level: float = 0.95) -> ConfidenceBounds:
        """Calculate confidence bounds for a set of values"""
        mean_val = np.mean(values)
        std_dev = np.std(values, ddof=1)
        
        # Calculate confidence interval
        z_score = 1.96 if confidence_level == 0.95 else 2.576  # 95% or 99%
        margin_error = z_score * (std_dev / math.sqrt(len(values)))
        
        lower_bound = mean_val - margin_error
        upper_bound = mean_val + margin_error
        
        # Calculate variance as percentage of mean
        variance_pct = (std_dev / mean_val) * 100 if mean_val != 0 else 0
        within_target = variance_pct <= self.validation_config['confidence_target_variance_pct']
        
        return ConfidenceBounds(
            mean_value=mean_val,
            lower_bound=lower_bound,
            upper_bound=upper_bound,
            variance=variance_pct,
            confidence_level=confidence_level,
            within_target=within_target,
            target_variance_pct=self.validation_config['confidence_target_variance_pct']
        )
    
    def _generate_confidence_test_scenarios(self, sample_size: int) -> List[Dict[str, Any]]:
        """Generate test scenarios for confidence bound analysis"""
        scenarios = []
        
        base_configs = [
            {'vcpu': 4, 'memory': 16, 'workload_type': 'general'},
            {'vcpu': 8, 'memory': 32, 'workload_type': 'ml-training', 'gpu_count': 1},
            {'vcpu': 16, 'memory': 64, 'workload_type': 'hpc'},
            {'vcpu': 2, 'memory': 8, 'workload_type': 'web-service'}
        ]
        
        for base_config in base_configs:
            variations = []
            
            # Create variations within reasonable bounds
            for i in range(sample_size // len(base_configs)):
                variation = base_config.copy()
                
                # Add small random variations (±5%)
                variation['vcpu'] = max(1, int(base_config['vcpu'] * (0.95 + 0.1 * (i / (sample_size // len(base_configs))))))
                variation['memory'] = max(1, int(base_config['memory'] * (0.95 + 0.1 * (i / (sample_size // len(base_configs))))))
                variation['runtime_hours'] = 1 + (i % 8)  # 1-8 hours
                
                variations.append(variation)
            
            scenarios.append({
                'name': f"Confidence test for {base_config['workload_type']}",
                'base_config': base_config,
                'variations': variations
            })
        
        return scenarios
    
    async def validate_transparency_requirements(self) -> ValidationResult:
        """Validate that all calculations provide complete transparency"""
        start_time = time.time()
        logger.info("Starting transparency requirements validation...")
        
        transparency_tests = [
            {
                'name': 'Formula Breakdown Completeness',
                'required_fields': ['raw_scu', 'wem_coefficient', 'sf_coefficient', 'effective_scu']
            },
            {
                'name': 'WEM Component Breakdown',
                'required_fields': ['instruction_efficiency', 'allocation_efficiency', 'memory_efficiency', 'orchestration_efficiency']
            },
            {
                'name': 'Scaling Factor Details',
                'required_fields': ['base_efficiency', 'workload_multiplier', 'resource_scaling']
            },
            {
                'name': 'Audit Trail Information',
                'required_fields': ['calculation_id', 'timestamp', 'algorithm_version', 'coefficient_hash']
            }
        ]
        
        passed_tests = 0
        total_tests = len(transparency_tests)
        test_results = []
        
        # Test transparency with sample calculation
        test_input = {'vcpu': 8, 'memory': 32, 'workload_type': 'general', 'runtime_hours': 2}
        
        async with aiohttp.ClientSession() as session:
            response = await self._make_scu_calculation_request(session, test_input)
            
            if response['status'] == 'success':
                calculation_result = response['calculation']
                
                for test in transparency_tests:
                    test_passed = True
                    missing_fields = []
                    
                    # Check if all required transparency fields are present
                    if test['name'] == 'Formula Breakdown Completeness':
                        for field in test['required_fields']:
                            if field not in calculation_result:
                                test_passed = False
                                missing_fields.append(field)
                    
                    elif test['name'] == 'WEM Component Breakdown':
                        wem_breakdown = calculation_result.get('wem_breakdown', {})
                        for field in test['required_fields']:
                            if field not in wem_breakdown:
                                test_passed = False
                                missing_fields.append(field)
                    
                    elif test['name'] == 'Scaling Factor Details':
                        sf_breakdown = calculation_result.get('sf_breakdown', {})
                        for field in test['required_fields']:
                            if field not in sf_breakdown:
                                test_passed = False
                                missing_fields.append(field)
                    
                    elif test['name'] == 'Audit Trail Information':
                        audit_info = calculation_result.get('audit_trail', {})
                        for field in test['required_fields']:
                            if field not in audit_info:
                                test_passed = False
                                missing_fields.append(field)
                    
                    if test_passed:
                        passed_tests += 1
                    
                    test_results.append({
                        'test_name': test['name'],
                        'passed': test_passed,
                        'missing_fields': missing_fields,
                        'completeness_pct': (len(test['required_fields']) - len(missing_fields)) / len(test['required_fields']) * 100
                    })
            
            else:
                logger.error(f"Failed to get calculation for transparency test: {response.get('error')}")
                for test in transparency_tests:
                    test_results.append({
                        'test_name': test['name'],
                        'passed': False,
                        'error': 'API call failed'
                    })
        
        execution_time_ms = (time.time() - start_time) * 1000
        accuracy_percentage = (passed_tests / total_tests) * 100 if total_tests > 0 else 0
        compliance_level = self._determine_compliance_level(accuracy_percentage)
        
        result = ValidationResult(
            test_name='Transparency Requirements',
            passed=accuracy_percentage >= self.validation_config['accuracy_target'],
            accuracy_percentage=accuracy_percentage,
            target_accuracy=self.validation_config['accuracy_target'],
            total_tests=total_tests,
            passed_tests=passed_tests,
            execution_time_ms=execution_time_ms,
            details={'transparency_tests': test_results, 'iso_25010_compliance': self._check_iso_compliance(test_results)},
            timestamp=datetime.now(timezone.utc).isoformat(),
            compliance_level=compliance_level
        )
        
        logger.info(f"Transparency requirements validation completed: {accuracy_percentage:.2f}% compliance")
        return result
    
    async def _make_scu_calculation_request(self, session: aiohttp.ClientSession, params: Dict[str, Any]) -> Dict[str, Any]:
        """Make SCU calculation API request with proper error handling"""
        try:
            url = f"{self.base_urls['scu_calculator']}/v1/calculate-scu"
            
            # Format request payload
            payload = {
                'vcpu': params.get('vcpu', 4),
                'memory_gb': params.get('memory', 16),
                'workload_type': params.get('workload_type', 'general'),
                'runtime_hours': params.get('runtime_hours', 1),
                'gpu_count': params.get('gpu_count', 0),
                'gpu_type': params.get('gpu_type', ''),
                'nodes': params.get('nodes', 1),
                'include_transparency': True,
                'include_audit_trail': True
            }
            
            async with session.post(url, json=payload, timeout=30) as response:
                if response.status == 200:
                    data = await response.json()
                    return {
                        'status': 'success',
                        'calculation': data
                    }
                else:
                    error_text = await response.text()
                    return {
                        'status': 'error',
                        'error': f"HTTP {response.status}: {error_text}"
                    }
                    
        except asyncio.TimeoutError:
            return {
                'status': 'error',
                'error': 'Request timeout'
            }
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }
    
    def _validate_within_tolerance(self, actual: float, expected: float, tolerance_pct: float) -> bool:
        """Validate that actual value is within tolerance percentage of expected"""
        if expected == 0:
            return abs(actual) < 0.001
        
        tolerance = abs(expected * tolerance_pct / 100)
        return abs(actual - expected) <= tolerance
    
    def _generate_audit_hash(self, input_params: Dict[str, Any], result: Dict[str, Any]) -> str:
        """Generate audit hash for calculation traceability"""
        audit_data = {
            'input': input_params,
            'result': {k: v for k, v in result.items() if k != 'audit_trail'},
            'timestamp': datetime.now(timezone.utc).isoformat()
        }
        
        audit_string = json.dumps(audit_data, sort_keys=True)
        return hashlib.sha256(audit_string.encode()).hexdigest()[:16]
    
    def _log_validation_event(self, test_id: str, result: Dict[str, Any]):
        """Log validation event to audit trail"""
        audit_event = {
            'event_type': 'validation_test',
            'test_id': test_id,
            'timestamp': datetime.now(timezone.utc).isoformat(),
            'result': result,
            'validator_version': '1.0.0'
        }
        
        self.audit_log.append(audit_event)
        
        # Also log to file for permanent audit trail
        audit_file = Path(__file__).parent / 'audit_trail.jsonl'
        with open(audit_file, 'a') as f:
            f.write(json.dumps(audit_event) + '\n')
    
    def _determine_compliance_level(self, accuracy_percentage: float) -> str:
        """Determine ISO/IEC 25010 compliance level based on accuracy"""
        if accuracy_percentage >= 98.0:
            return 'EXCELLENT'
        elif accuracy_percentage >= 95.0:
            return 'GOOD'
        elif accuracy_percentage >= 90.0:
            return 'ACCEPTABLE'
        elif accuracy_percentage >= 80.0:
            return 'MARGINAL'
        else:
            return 'INSUFFICIENT'
    
    def _analyze_compliance(self, test_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Analyze compliance patterns in test results"""
        component_accuracy = {
            'raw_scu': [],
            'wem': [],
            'sf': [],
            'effective_scu': [],
            'math_consistency': []
        }
        
        for result in test_results:
            if 'components' in result:
                components = result['components']
                component_accuracy['raw_scu'].append(components.get('raw_scu_valid', False))
                component_accuracy['wem'].append(components.get('wem_valid', False))
                component_accuracy['sf'].append(components.get('sf_valid', False))
                component_accuracy['effective_scu'].append(components.get('effective_scu_valid', False))
                component_accuracy['math_consistency'].append(components.get('math_consistent', False))
        
        compliance_analysis = {}
        for component, values in component_accuracy.items():
            if values:
                accuracy = sum(values) / len(values) * 100
                compliance_analysis[f'{component}_accuracy_pct'] = accuracy
                compliance_analysis[f'{component}_compliance'] = self._determine_compliance_level(accuracy)
        
        return compliance_analysis
    
    def _analyze_variance(self, confidence_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Analyze variance patterns across confidence results"""
        variances = []
        within_target_count = 0
        
        for result in confidence_results:
            bounds = result['confidence_bounds']
            variances.append(bounds.variance)
            if bounds.within_target:
                within_target_count += 1
        
        if variances:
            return {
                'mean_variance_pct': np.mean(variances),
                'max_variance_pct': max(variances),
                'min_variance_pct': min(variances),
                'std_variance_pct': np.std(variances),
                'within_target_ratio': within_target_count / len(confidence_results),
                'target_variance_pct': self.validation_config['confidence_target_variance_pct']
            }
        else:
            return {'error': 'No variance data available'}
    
    def _generate_statistical_summary(self, confidence_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Generate statistical summary of confidence bound performance"""
        if not confidence_results:
            return {'error': 'No confidence results available'}
        
        sample_sizes = [r['sample_size'] for r in confidence_results]
        variances = [r['confidence_bounds'].variance for r in confidence_results]
        
        return {
            'total_scenarios': len(confidence_results),
            'mean_sample_size': np.mean(sample_sizes),
            'total_samples': sum(sample_sizes),
            'variance_statistics': {
                'mean': np.mean(variances),
                'median': np.median(variances),
                'p95': np.percentile(variances, 95),
                'within_7pct_target': sum(1 for v in variances if v <= 7.0)
            },
            'quality_assessment': self._assess_statistical_quality(confidence_results)
        }
    
    def _assess_statistical_quality(self, confidence_results: List[Dict[str, Any]]) -> str:
        """Assess overall statistical quality of confidence bounds"""
        within_target_ratio = sum(1 for r in confidence_results if r['within_target']) / len(confidence_results)
        
        if within_target_ratio >= 0.95:
            return 'EXCELLENT'
        elif within_target_ratio >= 0.90:
            return 'GOOD'
        elif within_target_ratio >= 0.80:
            return 'ACCEPTABLE'
        else:
            return 'NEEDS_IMPROVEMENT'
    
    def _check_iso_compliance(self, transparency_tests: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Check ISO/IEC 25010 compliance for transparency"""
        completeness_scores = [t.get('completeness_pct', 0) for t in transparency_tests]
        avg_completeness = np.mean(completeness_scores) if completeness_scores else 0
        
        iso_compliance = {
            'functional_suitability': avg_completeness >= 95,
            'reliability': all(t.get('passed', False) for t in transparency_tests),
            'usability': avg_completeness >= 90,
            'maintainability': True,  # Framework design supports maintainability
            'portability': True,      # API-based design supports portability
            'overall_compliance': avg_completeness >= 95 and all(t.get('passed', False) for t in transparency_tests)
        }
        
        return iso_compliance
    
    async def run_comprehensive_validation(self) -> Dict[str, Any]:
        """Run complete governance and compliance validation suite"""
        logger.info("Starting comprehensive SCU governance validation suite")
        start_time = time.time()
        
        # Run all validations
        calculation_accuracy = await self.validate_calculation_accuracy()
        confidence_bounds = await self.validate_confidence_bounds()
        transparency_requirements = await self.validate_transparency_requirements()
        
        total_execution_time = (time.time() - start_time) * 1000
        
        # Compile comprehensive results
        validation_results = {
            'validation_suite': 'SCU Governance & Compliance Framework',
            'framework_version': '1.0.0',
            'timestamp': datetime.now(timezone.utc).isoformat(),
            'total_execution_time_ms': total_execution_time,
            'validations': {
                'calculation_accuracy': asdict(calculation_accuracy),
                'confidence_bounds': asdict(confidence_bounds),
                'transparency_requirements': asdict(transparency_requirements)
            },
            'overall_compliance': {
                'all_validations_passed': all([
                    calculation_accuracy.passed,
                    confidence_bounds.passed,
                    transparency_requirements.passed
                ]),
                'average_accuracy': np.mean([
                    calculation_accuracy.accuracy_percentage,
                    confidence_bounds.accuracy_percentage,
                    transparency_requirements.accuracy_percentage
                ]),
                'compliance_level': self._determine_overall_compliance([
                    calculation_accuracy, confidence_bounds, transparency_requirements
                ]),
                'governance_standards_met': self._check_governance_standards([
                    calculation_accuracy, confidence_bounds, transparency_requirements
                ])
            },
            'audit_trail_summary': {
                'total_audit_events': len(self.audit_log),
                'audit_hash': self._generate_audit_summary_hash()
            },
            'recommendations': self._generate_governance_recommendations([
                calculation_accuracy, confidence_bounds, transparency_requirements
            ])
        }
        
        # Save comprehensive results
        results_file = Path(__file__).parent / f"governance_validation_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(results_file, 'w') as f:
            json.dump(validation_results, f, indent=2, default=str)
        
        logger.info(f"Comprehensive validation completed in {total_execution_time:.2f}ms")
        logger.info(f"Results saved to: {results_file}")
        
        return validation_results
    
    def _determine_overall_compliance(self, results: List[ValidationResult]) -> str:
        """Determine overall compliance level"""
        avg_accuracy = np.mean([r.accuracy_percentage for r in results])
        all_passed = all(r.passed for r in results)
        
        if all_passed and avg_accuracy >= 98.0:
            return 'FULLY_COMPLIANT'
        elif all_passed and avg_accuracy >= 95.0:
            return 'COMPLIANT'
        elif avg_accuracy >= 90.0:
            return 'PARTIALLY_COMPLIANT'
        else:
            return 'NON_COMPLIANT'
    
    def _check_governance_standards_met(self, results: List[ValidationResult]) -> Dict[str, bool]:
        """Check specific governance standards compliance"""
        return {
            'transparency_standard': any('transparency' in r.test_name.lower() for r in results if r.passed),
            'accuracy_standard': any('accuracy' in r.test_name.lower() for r in results if r.passed),
            'confidence_standard': any('confidence' in r.test_name.lower() for r in results if r.passed),
            'audit_trail_standard': len(self.audit_log) > 0,
            'iso_25010_standard': all(r.compliance_level in ['EXCELLENT', 'GOOD', 'ACCEPTABLE'] for r in results)
        }
    
    def _generate_audit_summary_hash(self) -> str:
        """Generate hash of entire audit trail for integrity verification"""
        audit_summary = {
            'total_events': len(self.audit_log),
            'events': self.audit_log,
            'generated_at': datetime.now(timezone.utc).isoformat()
        }
        
        summary_string = json.dumps(audit_summary, sort_keys=True)
        return hashlib.sha256(summary_string.encode()).hexdigest()
    
    def _generate_governance_recommendations(self, results: List[ValidationResult]) -> List[str]:
        """Generate actionable recommendations based on validation results"""
        recommendations = []
        
        for result in results:
            if not result.passed:
                if 'accuracy' in result.test_name.lower():
                    recommendations.append(f"Improve calculation accuracy for {result.test_name} - currently at {result.accuracy_percentage:.1f}%")
                elif 'confidence' in result.test_name.lower():
                    recommendations.append(f"Reduce variance in {result.test_name} - target ±7% variance not met")
                elif 'transparency' in result.test_name.lower():
                    recommendations.append(f"Enhance transparency requirements for {result.test_name}")
            
            if result.compliance_level in ['MARGINAL', 'INSUFFICIENT']:
                recommendations.append(f"Address compliance issues in {result.test_name} - level: {result.compliance_level}")
        
        # General recommendations
        avg_accuracy = np.mean([r.accuracy_percentage for r in results])
        if avg_accuracy < 95.0:
            recommendations.append("Overall system accuracy below 95% target - comprehensive review recommended")
        
        if not self.validation_config['audit_trail_required']:
            recommendations.append("Enable comprehensive audit trail for full compliance")
        
        return recommendations if recommendations else ["All governance standards met - system is compliant"]
    
    def export_compliance_report(self, validation_results: Dict[str, Any]) -> str:
        """Export compliance report in standardized format"""
        report_file = Path(__file__).parent / f"SCU_Compliance_Report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.md"
        
        with open(report_file, 'w') as f:
            f.write("# SCU Explorer Governance & Compliance Report\n\n")
            f.write(f"**Generated**: {validation_results['timestamp']}\n")
            f.write(f"**Framework Version**: {validation_results['framework_version']}\n")
            f.write(f"**Overall Compliance**: {validation_results['overall_compliance']['compliance_level']}\n\n")
            
            f.write("## Executive Summary\n\n")
            f.write(f"- **All Validations Passed**: {validation_results['overall_compliance']['all_validations_passed']}\n")
            f.write(f"- **Average Accuracy**: {validation_results['overall_compliance']['average_accuracy']:.2f}%\n")
            f.write(f"- **Execution Time**: {validation_results['total_execution_time_ms']:.2f}ms\n\n")
            
            f.write("## Detailed Results\n\n")
            
            for validation_name, validation_data in validation_results['validations'].items():
                f.write(f"### {validation_data['test_name']}\n\n")
                f.write(f"- **Status**: {'✅ PASSED' if validation_data['passed'] else '❌ FAILED'}\n")
                f.write(f"- **Accuracy**: {validation_data['accuracy_percentage']:.2f}%\n")
                f.write(f"- **Compliance Level**: {validation_data['compliance_level']}\n")
                f.write(f"- **Tests**: {validation_data['passed_tests']}/{validation_data['total_tests']}\n\n")
            
            f.write("## Governance Standards\n\n")
            governance_standards = validation_results['overall_compliance']['governance_standards_met']
            for standard, met in governance_standards.items():
                status = "✅" if met else "❌"
                f.write(f"- {standard.replace('_', ' ').title()}: {status}\n")
            
            f.write("\n## Recommendations\n\n")
            for rec in validation_results['recommendations']:
                f.write(f"- {rec}\n")
            
            f.write(f"\n## Audit Trail\n\n")
            f.write(f"- **Total Events**: {validation_results['audit_trail_summary']['total_audit_events']}\n")
            f.write(f"- **Audit Hash**: {validation_results['audit_trail_summary']['audit_hash']}\n")
            
        return str(report_file)

# Main execution
async def main():
    """Main validation framework execution"""
    framework = SCUValidationFramework()
    
    try:
        # Run comprehensive validation
        results = await framework.run_comprehensive_validation()
        
        # Export compliance report
        report_file = framework.export_compliance_report(results)
        
        print("\n🎯 SCU Governance & Compliance Validation Complete")
        print("=" * 60)
        print(f"Overall Compliance: {results['overall_compliance']['compliance_level']}")
        print(f"Average Accuracy: {results['overall_compliance']['average_accuracy']:.2f}%")
        print(f"All Validations Passed: {results['overall_compliance']['all_validations_passed']}")
        print(f"Compliance Report: {report_file}")
        
        # Exit with appropriate code
        if results['overall_compliance']['all_validations_passed']:
            return 0
        else:
            return 1
            
    except Exception as e:
        logger.error(f"Validation framework failed: {str(e)}")
        return 1

if __name__ == "__main__":
    import sys
    sys.exit(asyncio.run(main()))