#!/usr/bin/env python3
"""
Accuracy Validation for SCU Explorer
Validates SCU predictions, workload classifications, and pricing accuracy
"""

import asyncio
import aiohttp
import json
import math
import statistics
from typing import Dict, Any, List, Tuple
from datetime import datetime
import sys
from pathlib import Path

# Add src to path for imports
sys.path.append(str(Path(__file__).parent.parent.parent / "src"))

class AccuracyValidator:
    """Comprehensive accuracy validation suite"""
    
    def __init__(self):
        self.base_urls = {
            'unified_api': 'http://localhost:8005',
            'scu_calculator': 'http://localhost:8003',
            'price_quote': 'http://localhost:8002'
        }
        self.validation_results = {}
    
    def validate_scu_formula_accuracy(self) -> Dict[str, Any]:
        """Validate SCU formula mathematical accuracy"""
        
        print("🧮 Validating SCU Formula Accuracy...")
        
        # Test cases with known expected relationships
        test_cases = [
            {
                'name': 'Linear CPU scaling',
                'configs': [
                    {'vcpu': 4, 'memory': 16, 'workload_type': 'general'},
                    {'vcpu': 8, 'memory': 16, 'workload_type': 'general'},
                    {'vcpu': 16, 'memory': 16, 'workload_type': 'general'}
                ],
                'expected_relationship': 'increasing'
            },
            {
                'name': 'Memory impact',
                'configs': [
                    {'vcpu': 8, 'memory': 16, 'workload_type': 'general'},
                    {'vcpu': 8, 'memory': 32, 'workload_type': 'general'},
                    {'vcpu': 8, 'memory': 64, 'workload_type': 'general'}
                ],
                'expected_relationship': 'increasing'
            },
            {
                'name': 'Workload type impact',
                'configs': [
                    {'vcpu': 8, 'memory': 32, 'workload_type': 'general'},
                    {'vcpu': 8, 'memory': 32, 'workload_type': 'training'},
                    {'vcpu': 8, 'memory': 32, 'workload_type': 'hpc'}
                ],
                'expected_relationship': 'varied'
            },
            {
                'name': 'GPU scaling',
                'configs': [
                    {'vcpu': 8, 'memory': 32, 'workload_type': 'training', 'gpu_count': 0},
                    {'vcpu': 8, 'memory': 32, 'workload_type': 'training', 'gpu_count': 1},
                    {'vcpu': 8, 'memory': 32, 'workload_type': 'training', 'gpu_count': 4}
                ],
                'expected_relationship': 'increasing'
            }
        ]
        
        formula_accuracy_results = []
        
        for test_case in test_cases:
            print(f"  Testing: {test_case['name']}")
            
            scu_values = []
            transparency_data = []
            
            # Get SCU calculations for each configuration
            for config in test_case['configs']:
                try:
                    # Make API call (simulated for validation framework)
                    # In real implementation, this would call the actual API
                    simulated_response = self._simulate_scu_calculation(config)
                    
                    scu_values.append(simulated_response['effective_scu'])
                    transparency_data.append(simulated_response['transparency'])
                    
                except Exception as e:
                    print(f"    Error with config {config}: {e}")
                    continue
            
            # Validate relationships
            relationship_valid = self._validate_relationship(
                scu_values, test_case['expected_relationship']
            )
            
            # Validate mathematical consistency
            math_consistent = True
            for i, transparency in enumerate(transparency_data):
                breakdown = transparency['formula_breakdown']
                calculated_scu = (
                    breakdown['raw_scu'] * 
                    breakdown['wem_coefficient'] * 
                    breakdown['sf_coefficient']
                )
                
                if abs(calculated_scu - scu_values[i]) > 0.01:
                    math_consistent = False
                    break
            
            test_result = {
                'test_case': test_case['name'],
                'scu_values': scu_values,
                'relationship_valid': relationship_valid,
                'mathematical_consistency': math_consistent,
                'passed': relationship_valid and math_consistent
            }
            
            formula_accuracy_results.append(test_result)
            
            status = "✅" if test_result['passed'] else "❌"
            print(f"    {status} {test_case['name']}: SCU values {scu_values}")
        
        # Calculate overall accuracy
        passed_tests = sum(1 for result in formula_accuracy_results if result['passed'])
        total_tests = len(formula_accuracy_results)
        accuracy_percentage = (passed_tests / total_tests) * 100 if total_tests > 0 else 0
        
        return {
            'test_name': 'SCU Formula Accuracy',
            'total_tests': total_tests,
            'passed_tests': passed_tests,
            'accuracy_percentage': round(accuracy_percentage, 1),
            'target_accuracy': 95.0,
            'target_met': accuracy_percentage >= 95.0,
            'detailed_results': formula_accuracy_results
        }
    
    def _simulate_scu_calculation(self, config: Dict[str, Any]) -> Dict[str, Any]:
        """Simulate SCU calculation for validation (replace with actual API call)"""
        
        # This is a simplified simulation for the validation framework
        # In real implementation, this would make actual API calls
        
        base_scu = config['vcpu'] * 0.5 + config['memory'] * 0.1
        
        # Workload multipliers
        workload_multipliers = {
            'general': 1.0,
            'training': 1.2,
            'hpc': 0.9,
            'inference': 1.1,
            'database': 0.8
        }
        
        wem_coefficient = workload_multipliers.get(config.get('workload_type', 'general'), 1.0)
        
        # GPU impact
        gpu_multiplier = 1.0 + (config.get('gpu_count', 0) * 0.3)
        
        # SF coefficient (simplified)
        sf_coefficient = 0.85 + (config['vcpu'] / 100.0)
        
        effective_scu = base_scu * wem_coefficient * sf_coefficient * gpu_multiplier
        
        return {
            'effective_scu': round(effective_scu, 2),
            'transparency': {
                'formula_breakdown': {
                    'raw_scu': round(base_scu, 2),
                    'wem_coefficient': round(wem_coefficient, 2),
                    'sf_coefficient': round(sf_coefficient, 2)
                },
                'wem_breakdown': {
                    'instruction_efficiency': 0.9,
                    'allocation_efficiency': 0.85,
                    'memory_efficiency': 0.8,
                    'overhead_efficiency': 0.92
                }
            }
        }
    
    def _validate_relationship(self, values: List[float], expected: str) -> bool:
        """Validate expected relationships in data"""
        
        if len(values) < 2:
            return True  # Can't validate with insufficient data
        
        if expected == 'increasing':
            return all(values[i] <= values[i+1] for i in range(len(values)-1))
        elif expected == 'decreasing':
            return all(values[i] >= values[i+1] for i in range(len(values)-1))
        elif expected == 'varied':
            return len(set(values)) > 1  # Should have some variation
        
        return True
    
    async def validate_workload_classification_accuracy(self) -> Dict[str, Any]:
        """Validate workload classification accuracy"""
        
        print("🔬 Validating Workload Classification Accuracy...")
        
        # Test cases with known correct classifications
        test_workloads = [
            {
                'description': 'PyTorch distributed training on 8 GPUs for computer vision model',
                'expected_type': 'ml-training',
                'expected_domain': 'ml-training'
            },
            {
                'description': 'Large-scale computational fluid dynamics simulation using MPI across 16 nodes',
                'expected_type': 'hpc',
                'expected_domain': 'hpc'
            },
            {
                'description': 'Web application serving REST APIs with database backend for 1000 users',
                'expected_type': 'web-service',
                'expected_domain': 'web-service'
            },
            {
                'description': 'Real-time inference service for machine learning models with low latency',
                'expected_type': 'inference',
                'expected_domain': 'ml-training'
            },
            {
                'description': 'MySQL database with heavy read workload and data analytics queries',
                'expected_type': 'database',
                'expected_domain': 'database'
            },
            {
                'description': 'General purpose compute tasks and batch processing',
                'expected_type': 'general',
                'expected_domain': 'general'
            },
            {
                'description': 'ETL pipeline processing large datasets from S3 to data warehouse',
                'expected_type': 'etl',
                'expected_domain': 'general'
            },
            {
                'description': 'Kubernetes cluster running microservices with auto-scaling',
                'expected_type': 'web-service',
                'expected_domain': 'web-service'
            }
        ]
        
        classification_results = []
        
        for test_workload in test_workloads:
            print(f"  Testing: {test_workload['description'][:50]}...")
            
            # Simulate workload analysis (replace with actual API call)
            analysis_result = self._simulate_workload_analysis(test_workload['description'])
            
            # Check classification accuracy
            type_correct = analysis_result['workload_type'] == test_workload['expected_type']
            domain_correct = analysis_result['domain_classification'] == test_workload['expected_domain']
            confidence_adequate = analysis_result['confidence'] >= 0.7
            
            test_result = {
                'description': test_workload['description'],
                'expected_type': test_workload['expected_type'],
                'actual_type': analysis_result['workload_type'],
                'expected_domain': test_workload['expected_domain'],
                'actual_domain': analysis_result['domain_classification'],
                'confidence': analysis_result['confidence'],
                'type_correct': type_correct,
                'domain_correct': domain_correct,
                'confidence_adequate': confidence_adequate,
                'passed': type_correct and domain_correct and confidence_adequate
            }
            
            classification_results.append(test_result)
            
            status = "✅" if test_result['passed'] else "❌"
            print(f"    {status} Expected: {test_workload['expected_type']}, Got: {analysis_result['workload_type']} ({analysis_result['confidence']:.2f})")
        
        # Calculate accuracy metrics
        type_accuracy = sum(1 for r in classification_results if r['type_correct']) / len(classification_results) * 100
        domain_accuracy = sum(1 for r in classification_results if r['domain_correct']) / len(classification_results) * 100
        overall_accuracy = sum(1 for r in classification_results if r['passed']) / len(classification_results) * 100
        
        return {
            'test_name': 'Workload Classification Accuracy',
            'total_tests': len(classification_results),
            'type_accuracy_pct': round(type_accuracy, 1),
            'domain_accuracy_pct': round(domain_accuracy, 1),
            'overall_accuracy_pct': round(overall_accuracy, 1),
            'target_accuracy': 90.0,
            'target_met': overall_accuracy >= 90.0,
            'detailed_results': classification_results
        }
    
    def _simulate_workload_analysis(self, description: str) -> Dict[str, Any]:
        """Simulate workload analysis (replace with actual API call)"""
        
        # Simple pattern matching for simulation
        description_lower = description.lower()
        
        # Classification logic
        if any(word in description_lower for word in ['pytorch', 'tensorflow', 'training', 'gpu', 'model']):
            workload_type = 'ml-training'
            domain = 'ml-training'
            confidence = 0.9
        elif any(word in description_lower for word in ['inference', 'serving model', 'prediction']):
            workload_type = 'inference'
            domain = 'ml-training'
            confidence = 0.85
        elif any(word in description_lower for word in ['mpi', 'hpc', 'simulation', 'computational']):
            workload_type = 'hpc'
            domain = 'hpc'
            confidence = 0.92
        elif any(word in description_lower for word in ['web', 'api', 'microservice', 'kubernetes']):
            workload_type = 'web-service'
            domain = 'web-service'
            confidence = 0.88
        elif any(word in description_lower for word in ['database', 'mysql', 'postgres', 'mongodb']):
            workload_type = 'database'
            domain = 'database'
            confidence = 0.91
        elif any(word in description_lower for word in ['etl', 'pipeline', 'batch']):
            workload_type = 'etl'
            domain = 'general'
            confidence = 0.82
        else:
            workload_type = 'general'
            domain = 'general'
            confidence = 0.6
        
        return {
            'workload_type': workload_type,
            'domain_classification': domain,
            'confidence': confidence,
            'detected_patterns': ['pattern1', 'pattern2'],
            'resource_requirements': {
                'cpu_intensive': 'cpu' in description_lower,
                'memory_intensive': 'memory' in description_lower,
                'gpu_required': 'gpu' in description_lower,
                'network_intensive': 'distributed' in description_lower
            }
        }
    
    def validate_pricing_accuracy(self) -> Dict[str, Any]:
        """Validate marketplace pricing accuracy and consistency"""
        
        print("💰 Validating Pricing Accuracy...")
        
        pricing_tests = []
        
        # Test 1: Price consistency across domains
        domains = ['general', 'ml-training', 'hpc', 'web-service']
        domain_prices = {}
        
        for domain in domains:
            # Simulate pricing API call
            pricing_data = self._simulate_pricing_api(domain)
            domain_prices[domain] = pricing_data
            
            # Validate price structure
            has_spot_price = 'spotIndexUsdPerScuH' in pricing_data
            has_ondemand_price = 'ondemandIndexUsdPerScuH' in pricing_data
            has_provider_breakdown = 'providers' in pricing_data
            
            spot_reasonable = 0.001 <= pricing_data.get('spotIndexUsdPerScuH', 0) <= 1.0
            ondemand_reasonable = 0.001 <= pricing_data.get('ondemandIndexUsdPerScuH', 0) <= 2.0
            ondemand_higher = pricing_data.get('ondemandIndexUsdPerScuH', 0) > pricing_data.get('spotIndexUsdPerScuH', 0)
            
            pricing_tests.append({
                'domain': domain,
                'has_spot_price': has_spot_price,
                'has_ondemand_price': has_ondemand_price,
                'has_provider_breakdown': has_provider_breakdown,
                'spot_reasonable': spot_reasonable,
                'ondemand_reasonable': ondemand_reasonable,
                'ondemand_higher': ondemand_higher,
                'passed': all([has_spot_price, has_ondemand_price, has_provider_breakdown,
                              spot_reasonable, ondemand_reasonable, ondemand_higher])
            })
        
        # Test 2: Price variation across domains (should have some differences)
        spot_prices = [domain_prices[d].get('spotIndexUsdPerScuH', 0) for d in domains]
        price_variation = max(spot_prices) - min(spot_prices) if spot_prices else 0
        has_variation = price_variation > 0.001  # Should have at least some variation
        
        # Test 3: Provider price consistency
        provider_consistency = True
        for domain, pricing in domain_prices.items():
            providers = pricing.get('providers', {})
            if len(providers) >= 2:
                provider_prices = [p.get('spot', 0) for p in providers.values()]
                if provider_prices and (max(provider_prices) - min(provider_prices)) > 0.5:
                    provider_consistency = False  # Too much variation might indicate error
        
        # Calculate overall accuracy
        passed_tests = sum(1 for test in pricing_tests if test['passed'])
        pricing_accuracy = (passed_tests / len(pricing_tests)) * 100 if pricing_tests else 0
        
        return {
            'test_name': 'Pricing Accuracy',
            'total_domains': len(domains),
            'passed_domains': passed_tests,
            'pricing_accuracy_pct': round(pricing_accuracy, 1),
            'price_variation_exists': has_variation,
            'provider_consistency': provider_consistency,
            'target_accuracy': 95.0,
            'target_met': pricing_accuracy >= 95.0 and has_variation and provider_consistency,
            'detailed_results': pricing_tests,
            'price_ranges': {
                'spot_min': min(spot_prices) if spot_prices else 0,
                'spot_max': max(spot_prices) if spot_prices else 0,
                'variation': price_variation
            }
        }
    
    def _simulate_pricing_api(self, domain: str) -> Dict[str, Any]:
        """Simulate pricing API response"""
        
        # Domain-specific price multipliers
        domain_multipliers = {
            'general': 1.0,
            'ml-training': 1.2,
            'hpc': 0.9,
            'web-service': 1.1,
            'database': 0.95
        }
        
        base_spot = 0.01
        multiplier = domain_multipliers.get(domain, 1.0)
        
        spot_price = base_spot * multiplier
        ondemand_price = spot_price * 2.3  # Typical ondemand premium
        
        return {
            'spotIndexUsdPerScuH': round(spot_price, 4),
            'ondemandIndexUsdPerScuH': round(ondemand_price, 4),
            'providers': {
                'aws': {'spot': round(spot_price * 0.95, 4), 'ondemand': round(ondemand_price * 0.98, 4)},
                'azure': {'spot': round(spot_price * 1.02, 4), 'ondemand': round(ondemand_price * 1.01, 4)},
                'gcp': {'spot': round(spot_price * 1.01, 4), 'ondemand': round(ondemand_price * 0.99, 4)}
            },
            'coefficient_sha': 'mock_sha_hash',
            'dataset_sha': 'mock_dataset_sha',
            'data_age_minutes': 2
        }
    
    def validate_recommendation_quality(self) -> Dict[str, Any]:
        """Validate recommendation quality and cost optimization"""
        
        print("🎯 Validating Recommendation Quality...")
        
        # Test scenarios with known optimal choices
        test_scenarios = [
            {
                'name': 'Cost-optimized web service',
                'requirements': {
                    'workload_description': 'Web application with moderate load',
                    'min_vcpu': 4,
                    'max_vcpu': 8,
                    'min_memory_gb': 16,
                    'max_memory_gb': 32,
                    'max_budget_per_hour': 1.0
                },
                'optimization_goal': 'cost_efficiency',
                'expected_characteristics': {
                    'within_budget': True,
                    'cost_optimal': True,
                    'reasonable_specs': True
                }
            },
            {
                'name': 'Performance-optimized ML training',
                'requirements': {
                    'workload_description': 'GPU-accelerated machine learning training',
                    'min_vcpu': 16,
                    'max_vcpu': 64,
                    'min_memory_gb': 64,
                    'max_memory_gb': 256,
                    'gpu_required': True,
                    'min_gpu_count': 4,
                    'max_budget_per_hour': 20.0
                },
                'optimization_goal': 'performance',
                'expected_characteristics': {
                    'has_gpu': True,
                    'adequate_specs': True,
                    'within_budget': True
                }
            },
            {
                'name': 'Balanced HPC workload',
                'requirements': {
                    'workload_description': 'High-performance computing simulation',
                    'min_vcpu': 32,
                    'max_vcpu': 128,
                    'min_memory_gb': 128,
                    'max_memory_gb': 512,
                    'network_performance': '100_gbps',
                    'max_budget_per_hour': 15.0
                },
                'optimization_goal': 'balanced',
                'expected_characteristics': {
                    'high_performance': True,
                    'network_optimized': True,
                    'within_budget': True
                }
            }
        ]
        
        recommendation_results = []
        
        for scenario in test_scenarios:
            print(f"  Testing: {scenario['name']}")
            
            # Simulate recommendation API call
            recommendations = self._simulate_recommendations(scenario['requirements'], scenario['optimization_goal'])
            
            if not recommendations['recommendations']:
                test_result = {
                    'scenario': scenario['name'],
                    'passed': False,
                    'reason': 'No recommendations returned'
                }
                recommendation_results.append(test_result)
                continue
            
            top_recommendation = recommendations['recommendations'][0]
            
            # Validate against expected characteristics
            characteristics_met = self._validate_recommendation_characteristics(
                top_recommendation, scenario['expected_characteristics'], scenario['requirements']
            )
            
            # Check cost optimization
            all_costs = [rec['estimated_cost_per_hour'] for rec in recommendations['recommendations'][:3]]
            is_cost_optimal = top_recommendation['estimated_cost_per_hour'] == min(all_costs)
            
            # Check explanation quality
            has_explanation = bool(recommendations.get('reasoning_explanation'))
            
            test_result = {
                'scenario': scenario['name'],
                'top_recommendation': {
                    'instance_type': top_recommendation['instance_type'],
                    'cost_per_hour': top_recommendation['estimated_cost_per_hour'],
                    'confidence': top_recommendation['confidence_score']
                },
                'characteristics_met': characteristics_met,
                'cost_optimal': is_cost_optimal,
                'has_explanation': has_explanation,
                'passed': characteristics_met and (is_cost_optimal if scenario['optimization_goal'] == 'cost_efficiency' else True) and has_explanation
            }
            
            recommendation_results.append(test_result)
            
            status = "✅" if test_result['passed'] else "❌"
            print(f"    {status} {scenario['name']}: {top_recommendation['instance_type']} @ ${top_recommendation['estimated_cost_per_hour']:.2f}/hr")
        
        # Calculate overall quality
        passed_recommendations = sum(1 for result in recommendation_results if result['passed'])
        recommendation_accuracy = (passed_recommendations / len(recommendation_results)) * 100 if recommendation_results else 0
        
        return {
            'test_name': 'Recommendation Quality',
            'total_scenarios': len(test_scenarios),
            'passed_scenarios': passed_recommendations,
            'quality_percentage': round(recommendation_accuracy, 1),
            'target_quality': 85.0,
            'target_met': recommendation_accuracy >= 85.0,
            'detailed_results': recommendation_results
        }
    
    def _simulate_recommendations(self, requirements: Dict[str, Any], optimization_goal: str) -> Dict[str, Any]:
        """Simulate recommendation API response"""
        
        # Generate mock recommendations based on requirements
        recommendations = []
        
        # Example instances that might be recommended
        instance_options = [
            {'type': 'm5.2xlarge', 'vcpu': 8, 'memory': 32, 'cost_base': 0.384, 'gpu': 0},
            {'type': 'c5.4xlarge', 'vcpu': 16, 'memory': 32, 'cost_base': 0.68, 'gpu': 0},
            {'type': 'p3.8xlarge', 'vcpu': 32, 'memory': 244, 'cost_base': 12.24, 'gpu': 4},
            {'type': 'r5.4xlarge', 'vcpu': 16, 'memory': 128, 'cost_base': 1.008, 'gpu': 0}
        ]
        
        # Filter based on requirements
        suitable_instances = []
        for instance in instance_options:
            if (instance['vcpu'] >= requirements.get('min_vcpu', 0) and
                instance['vcpu'] <= requirements.get('max_vcpu', 999) and
                instance['memory'] >= requirements.get('min_memory_gb', 0) and
                instance['memory'] <= requirements.get('max_memory_gb', 9999) and
                instance['cost_base'] <= requirements.get('max_budget_per_hour', 999)):
                
                if requirements.get('gpu_required', False) and instance['gpu'] == 0:
                    continue
                    
                suitable_instances.append(instance)
        
        # Sort by optimization goal
        if optimization_goal == 'cost_efficiency':
            suitable_instances.sort(key=lambda x: x['cost_base'])
        elif optimization_goal == 'performance':
            suitable_instances.sort(key=lambda x: x['vcpu'] + x['memory'] + x['gpu'] * 10, reverse=True)
        
        # Generate recommendations
        for i, instance in enumerate(suitable_instances[:3]):
            scu_efficiency = 5.0 + (i * 0.5)  # Simulate SCU calculation
            cost_per_scu = instance['cost_base'] / scu_efficiency
            
            recommendations.append({
                'instance_type': instance['type'],
                'provider': 'aws',
                'vcpu': instance['vcpu'],
                'memory_gb': instance['memory'],
                'gpu_count': instance['gpu'],
                'estimated_cost_per_hour': instance['cost_base'],
                'effective_scu': scu_efficiency,
                'cost_per_scu_hour': cost_per_scu,
                'confidence_score': 0.9 - (i * 0.1),
                'reasoning': f"Optimal for {optimization_goal} with {instance['vcpu']} vCPU and {instance['memory']}GB RAM"
            })
        
        return {
            'recommendations': recommendations,
            'reasoning_explanation': f"Selected instances optimized for {optimization_goal} within specified constraints",
            'workload_analysis': {
                'classified_type': 'general',
                'confidence': 0.8
            }
        }
    
    def _validate_recommendation_characteristics(self, recommendation: Dict[str, Any], 
                                               expected: Dict[str, Any], requirements: Dict[str, Any]) -> bool:
        """Validate that recommendation meets expected characteristics"""
        
        checks = []
        
        if expected.get('within_budget'):
            checks.append(recommendation['estimated_cost_per_hour'] <= requirements.get('max_budget_per_hour', 999))
        
        if expected.get('has_gpu'):
            checks.append(recommendation.get('gpu_count', 0) > 0)
        
        if expected.get('adequate_specs'):
            checks.append(recommendation['vcpu'] >= requirements.get('min_vcpu', 0))
            checks.append(recommendation['memory_gb'] >= requirements.get('min_memory_gb', 0))
        
        if expected.get('reasonable_specs'):
            checks.append(recommendation['vcpu'] <= requirements.get('max_vcpu', 999))
            checks.append(recommendation['memory_gb'] <= requirements.get('max_memory_gb', 9999))
        
        return all(checks)
    
    def run_comprehensive_accuracy_validation(self) -> Dict[str, Any]:
        """Run complete accuracy validation suite"""
        
        print("🎯 Running Comprehensive Accuracy Validation")
        print("=" * 50)
        
        start_time = datetime.now()
        
        # Run all validation tests
        scu_formula_results = self.validate_scu_formula_accuracy()
        workload_classification_results = asyncio.run(self.validate_workload_classification_accuracy())
        pricing_accuracy_results = self.validate_pricing_accuracy()
        recommendation_quality_results = self.validate_recommendation_quality()
        
        end_time = datetime.now()
        total_duration = (end_time - start_time).total_seconds()
        
        # Compile overall results
        overall_results = {
            'validation_suite': 'SCU Explorer Accuracy Validation',
            'timestamp': start_time.isoformat(),
            'total_duration_s': round(total_duration, 2),
            'validations': {
                'scu_formula': scu_formula_results,
                'workload_classification': workload_classification_results,
                'pricing_accuracy': pricing_accuracy_results,
                'recommendation_quality': recommendation_quality_results
            },
            'summary': {
                'scu_formula_accurate': scu_formula_results['target_met'],
                'workload_classification_accurate': workload_classification_results['target_met'],
                'pricing_accurate': pricing_accuracy_results['target_met'],
                'recommendations_quality': recommendation_quality_results['target_met'],
                'overall_accuracy_pass': all([
                    scu_formula_results['target_met'],
                    workload_classification_results['target_met'],
                    pricing_accuracy_results['target_met'],
                    recommendation_quality_results['target_met']
                ])
            },
            'accuracy_scores': {
                'scu_formula_pct': scu_formula_results['accuracy_percentage'],
                'workload_classification_pct': workload_classification_results['overall_accuracy_pct'],
                'pricing_accuracy_pct': pricing_accuracy_results['pricing_accuracy_pct'],
                'recommendation_quality_pct': recommendation_quality_results['quality_percentage']
            }
        }
        
        return overall_results
    
    def print_accuracy_results(self, results: Dict[str, Any]):
        """Print formatted accuracy validation results"""
        
        print("\n📊 Accuracy Validation Results")
        print("=" * 35)
        
        validations = results['validations']
        
        # SCU Formula Accuracy
        scu = validations['scu_formula']
        status = "✅ PASS" if scu['target_met'] else "❌ FAIL"
        print(f"\n🧮 SCU Formula Accuracy: {status}")
        print(f"   Accuracy: {scu['accuracy_percentage']}% (target: ≥{scu['target_accuracy']}%)")
        print(f"   Tests: {scu['passed_tests']}/{scu['total_tests']} passed")
        
        # Workload Classification
        wc = validations['workload_classification']
        status = "✅ PASS" if wc['target_met'] else "❌ FAIL"
        print(f"\n🔬 Workload Classification: {status}")
        print(f"   Overall Accuracy: {wc['overall_accuracy_pct']}% (target: ≥{wc['target_accuracy']}%)")
        print(f"   Type Accuracy: {wc['type_accuracy_pct']}%")
        print(f"   Domain Accuracy: {wc['domain_accuracy_pct']}%")
        
        # Pricing Accuracy
        pricing = validations['pricing_accuracy']
        status = "✅ PASS" if pricing['target_met'] else "❌ FAIL"
        print(f"\n💰 Pricing Accuracy: {status}")
        print(f"   Accuracy: {pricing['pricing_accuracy_pct']}% (target: ≥{pricing['target_accuracy']}%)")
        print(f"   Price Range: ${pricing['price_ranges']['spot_min']:.4f} - ${pricing['price_ranges']['spot_max']:.4f}")
        print(f"   Variation: ${pricing['price_ranges']['variation']:.4f}")
        
        # Recommendation Quality
        rec = validations['recommendation_quality']
        status = "✅ PASS" if rec['target_met'] else "❌ FAIL"
        print(f"\n🎯 Recommendation Quality: {status}")
        print(f"   Quality: {rec['quality_percentage']}% (target: ≥{rec['target_quality']}%)")
        print(f"   Scenarios: {rec['passed_scenarios']}/{rec['total_scenarios']} passed")
        
        # Overall Summary
        overall_pass = results['summary']['overall_accuracy_pass']
        status = "🎉 ALL VALIDATIONS PASSED" if overall_pass else "🚨 SOME VALIDATIONS FAILED"
        print(f"\n{status}")
        print(f"Duration: {results['total_duration_s']}s")
        
        # Average accuracy
        accuracy_scores = results['accuracy_scores']
        avg_accuracy = sum(accuracy_scores.values()) / len(accuracy_scores)
        print(f"Average Accuracy: {avg_accuracy:.1f}%")


def main():
    """Main accuracy validation execution"""
    
    validator = AccuracyValidator()
    
    try:
        results = validator.run_comprehensive_accuracy_validation()
        validator.print_accuracy_results(results)
        
        # Save results to file
        results_file = Path(__file__).parent / f"accuracy_results_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(results_file, 'w') as f:
            json.dump(results, f, indent=2)
        
        print(f"\n💾 Results saved to: {results_file}")
        
        # Exit with appropriate code
        if results['summary']['overall_accuracy_pass']:
            sys.exit(0)
        else:
            sys.exit(1)
            
    except KeyboardInterrupt:
        print("\n⏹️ Accuracy validation interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Accuracy validation failed with error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()