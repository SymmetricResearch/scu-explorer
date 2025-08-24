#!/usr/bin/env python3
"""
User Acceptance Test Scenarios for SCU Explorer
Tests alignment with original vision and user requirements
"""

import asyncio
import aiohttp
import json
from typing import Dict, Any, List
from datetime import datetime
import sys
from pathlib import Path

class UATScenarios:
    """User Acceptance Test scenarios based on original vision requirements"""
    
    def __init__(self):
        self.base_urls = {
            'unified_api': 'http://localhost:8005',
            'scu_calculator': 'http://localhost:8003',
            'price_quote': 'http://localhost:8002'
        }
        self.results = []
    
    async def scenario_1_transparent_scu_calculations(self) -> Dict[str, Any]:
        """
        UAT-01: Transparent SCU Calculations
        
        User Story: As a cloud architect, I want to understand exactly how SCU values are calculated
        so I can make informed decisions about resource allocation and validate the recommendations.
        
        Success Criteria:
        - SCU formula is clearly displayed: SCU = RawSCU × WEM × SF
        - Each component (WEM, SF) has detailed breakdown
        - Mathematical transparency with coefficient values
        - Confidence intervals and uncertainty bounds
        """
        
        print("🧮 UAT-01: Transparent SCU Calculations")
        print("---------------------------------------")
        
        test_config = {
            "vcpu": 16,
            "memory": 64,
            "workload_type": "ml-training",
            "provider": "aws",
            "instance_type": "p3.8xlarge",
            "gpu_count": 4
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.base_urls['scu_calculator']}/v1/calculate-scu",
                json=test_config
            ) as response:
                if response.status != 200:
                    return self._create_failure_result(
                        "UAT-01",
                        "Transparent SCU Calculations",
                        "API request failed",
                        {"status": response.status}
                    )
                
                scu_data = await response.json()
        
        # Check for transparency requirements
        checks = []
        
        # 1. Formula breakdown availability
        has_formula = 'transparency' in scu_data and 'formula_breakdown' in scu_data['transparency']
        checks.append(('Formula breakdown available', has_formula))
        
        if has_formula:
            formula = scu_data['transparency']['formula_breakdown']
            
            # 2. Core components present
            has_raw_scu = 'raw_scu' in formula
            has_wem_coeff = 'wem_coefficient' in formula
            has_sf_coeff = 'sf_coefficient' in formula
            checks.extend([
                ('Raw SCU component present', has_raw_scu),
                ('WEM coefficient present', has_wem_coeff),
                ('SF coefficient present', has_sf_coeff)
            ])
            
            # 3. Mathematical consistency
            if all([has_raw_scu, has_wem_coeff, has_sf_coeff]):
                calculated_scu = formula['raw_scu'] * formula['wem_coefficient'] * formula['sf_coefficient']
                effective_scu = scu_data.get('effective_scu', 0)
                math_consistent = abs(calculated_scu - effective_scu) < 0.01
                checks.append(('Mathematical consistency', math_consistent))
            
            # 4. Detailed breakdowns
            has_wem_breakdown = 'wem_breakdown' in scu_data['transparency']
            has_sf_breakdown = 'sf_breakdown' in scu_data['transparency']
            checks.extend([
                ('WEM detailed breakdown', has_wem_breakdown),
                ('SF detailed breakdown', has_sf_breakdown)
            ])
            
            if has_wem_breakdown:
                wem_breakdown = scu_data['transparency']['wem_breakdown']
                wem_components = ['instruction_efficiency', 'allocation_efficiency', 'memory_efficiency', 'overhead_efficiency']
                for component in wem_components:
                    has_component = component in wem_breakdown
                    checks.append((f'WEM {component}', has_component))
        
        # 5. Confidence information
        has_confidence = 'confidence_intervals' in scu_data
        checks.append(('Confidence intervals provided', has_confidence))
        
        # Calculate success rate
        passed_checks = sum(1 for _, passed in checks if passed)
        total_checks = len(checks)
        success_rate = (passed_checks / total_checks) * 100
        
        user_feedback = {
            'transparency_rating': 'Excellent' if success_rate >= 90 else 'Good' if success_rate >= 75 else 'Needs Improvement',
            'mathematical_clarity': 'Clear formula breakdown provided' if has_formula else 'Missing formula transparency',
            'confidence_in_results': 'High' if success_rate >= 85 else 'Medium' if success_rate >= 70 else 'Low'
        }
        
        return {
            'scenario': 'UAT-01',
            'name': 'Transparent SCU Calculations',
            'success_rate': round(success_rate, 1),
            'target_success_rate': 90.0,
            'passed': success_rate >= 90.0,
            'checks': checks,
            'user_feedback': user_feedback,
            'sample_data': {
                'effective_scu': scu_data.get('effective_scu'),
                'formula_visible': has_formula,
                'components_count': sum(1 for _, passed in checks[:6] if passed)  # Core components
            }
        }
    
    async def scenario_2_intelligent_workload_matching(self) -> Dict[str, Any]:
        """
        UAT-02: Intelligent Workload Matching
        
        User Story: As a DevOps engineer, I want to describe my workload in plain English
        and receive intelligent, explainable resource recommendations that optimize for my specific use case.
        
        Success Criteria:
        - Natural language workload descriptions understood
        - Accurate workload classification (>90% accuracy)
        - Explainable recommendations with clear reasoning
        - Cost-optimal resource matching
        - Domain-specific optimization
        """
        
        print("🎯 UAT-02: Intelligent Workload Matching")
        print("----------------------------------------")
        
        test_scenarios = [
            {
                'description': 'I need to run a PyTorch computer vision model training on a large dataset with distributed training across multiple GPUs. The training will run for 3-5 days continuously.',
                'expected_type': 'ml-training',
                'expected_recommendations': {
                    'gpu_required': True,
                    'high_memory': True,
                    'multi_node_capable': True
                }
            },
            {
                'description': 'We are deploying a REST API microservice that will handle about 10,000 requests per minute with a MySQL database backend. Need auto-scaling capabilities.',
                'expected_type': 'web-service',
                'expected_recommendations': {
                    'web_optimized': True,
                    'moderate_resources': True,
                    'database_friendly': True
                }
            },
            {
                'description': 'Running computational fluid dynamics simulations using MPI across 32 nodes with high-speed interconnects. Memory and network intensive workload.',
                'expected_type': 'hpc',
                'expected_recommendations': {
                    'high_performance_network': True,
                    'large_memory': True,
                    'multi_node': True
                }
            }
        ]
        
        scenario_results = []
        
        for i, scenario in enumerate(test_scenarios):
            print(f"  Testing scenario {i+1}: {scenario['description'][:50]}...")
            
            # Step 1: Workload analysis
            async with aiohttp.ClientSession() as session:
                analysis_payload = {"workload_description": scenario['description']}
                
                async with session.post(
                    f"{self.base_urls['unified_api']}/marketplace/analyze-workload",
                    json=analysis_payload
                ) as response:
                    if response.status == 200:
                        analysis_result = await response.json()
                    else:
                        analysis_result = {}
            
            # Step 2: Get recommendations
            recommendation_payload = {
                "workload_description": scenario['description'],
                "requirements": {
                    "min_vcpu": 4,
                    "max_vcpu": 64,
                    "min_memory_gb": 16,
                    "max_memory_gb": 256,
                    "max_budget_per_hour": 20.0
                },
                "optimization_goal": "cost_efficiency"
            }
            
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.base_urls['unified_api']}/marketplace/recommend",
                    json=recommendation_payload
                ) as response:
                    if response.status == 200:
                        recommendation_result = await response.json()
                    else:
                        recommendation_result = {}
            
            # Validate results
            checks = []
            
            # Classification accuracy
            classified_correctly = analysis_result.get('workload_type') == scenario['expected_type']
            classification_confidence = analysis_result.get('confidence', 0) >= 0.8
            checks.extend([
                ('Correct workload classification', classified_correctly),
                ('High classification confidence', classification_confidence)
            ])
            
            # Recommendations quality
            has_recommendations = bool(recommendation_result.get('recommendations'))
            has_explanation = bool(recommendation_result.get('reasoning_explanation'))
            checks.extend([
                ('Recommendations generated', has_recommendations),
                ('Explanation provided', has_explanation)
            ])
            
            # Scenario-specific validations
            if has_recommendations and recommendation_result['recommendations']:
                top_rec = recommendation_result['recommendations'][0]
                
                if scenario['expected_type'] == 'ml-training':
                    gpu_recommended = top_rec.get('gpu_count', 0) > 0
                    high_memory = top_rec.get('memory_gb', 0) >= 64
                    checks.extend([
                        ('GPU recommended for ML training', gpu_recommended),
                        ('Adequate memory for training', high_memory)
                    ])
                
                elif scenario['expected_type'] == 'web-service':
                    moderate_resources = 4 <= top_rec.get('vcpu', 0) <= 16
                    reasonable_cost = top_rec.get('estimated_cost_per_hour', 999) <= 5.0
                    checks.extend([
                        ('Moderate resources for web service', moderate_resources),
                        ('Reasonable cost for web service', reasonable_cost)
                    ])
                
                elif scenario['expected_type'] == 'hpc':
                    high_cpu = top_rec.get('vcpu', 0) >= 16
                    large_memory = top_rec.get('memory_gb', 0) >= 64
                    checks.extend([
                        ('High CPU for HPC', high_cpu),
                        ('Large memory for HPC', large_memory)
                    ])
            
            # Calculate scenario success
            passed_checks = sum(1 for _, passed in checks if passed)
            total_checks = len(checks)
            scenario_success = (passed_checks / total_checks) * 100
            
            scenario_results.append({
                'description': scenario['description'][:100] + '...',
                'expected_type': scenario['expected_type'],
                'actual_type': analysis_result.get('workload_type'),
                'confidence': analysis_result.get('confidence', 0),
                'recommendations_count': len(recommendation_result.get('recommendations', [])),
                'success_rate': round(scenario_success, 1),
                'checks': checks
            })
        
        # Overall success calculation
        overall_success = sum(result['success_rate'] for result in scenario_results) / len(scenario_results)
        
        user_feedback = {
            'workload_understanding': 'Excellent' if overall_success >= 90 else 'Good' if overall_success >= 75 else 'Needs Improvement',
            'recommendation_quality': 'High confidence in recommendations' if overall_success >= 85 else 'Moderate confidence',
            'explanation_clarity': 'Clear and helpful' if all(len(r.get('checks', [])) >= 4 for r in scenario_results) else 'Could be clearer'
        }
        
        return {
            'scenario': 'UAT-02',
            'name': 'Intelligent Workload Matching',
            'success_rate': round(overall_success, 1),
            'target_success_rate': 85.0,
            'passed': overall_success >= 85.0,
            'scenario_results': scenario_results,
            'user_feedback': user_feedback,
            'scenarios_tested': len(test_scenarios)
        }
    
    async def scenario_3_real_marketplace_simulation(self) -> Dict[str, Any]:
        """
        UAT-03: Real Marketplace Simulation
        
        User Story: As a FinOps manager, I want to see realistic, dynamic pricing based on 
        actual market conditions so I can make informed decisions about when and where to deploy resources.
        
        Success Criteria:
        - Dynamic pricing based on supply/demand
        - Cross-region price differences
        - Market events impact pricing
        - Arbitrage opportunities identification
        - Futures contracts for planning
        """
        
        print("💰 UAT-03: Real Marketplace Simulation")
        print("--------------------------------------")
        
        checks = []
        market_data = {}
        
        # Step 1: Get current market pricing
        async with aiohttp.ClientSession() as session:
            # Test different domains
            domains = ['general', 'ml-training', 'hpc', 'web-service']
            pricing_data = {}
            
            for domain in domains:
                async with session.get(
                    f"{self.base_urls['price_quote']}/v1/price-index",
                    params={'domain': domain}
                ) as response:
                    if response.status == 200:
                        pricing_data[domain] = await response.json()
        
        # Validate dynamic pricing
        has_pricing_data = len(pricing_data) >= 3
        checks.append(('Pricing data available for multiple domains', has_pricing_data))
        
        if has_pricing_data:
            # Check for price variation across domains
            spot_prices = [data.get('spotIndexUsdPerScuH', 0) for data in pricing_data.values()]
            price_variation = max(spot_prices) - min(spot_prices) if spot_prices else 0
            meaningful_variation = price_variation > 0.001
            checks.append(('Price variation across domains', meaningful_variation))
            
            # Check for provider breakdown
            has_provider_data = all('providers' in data for data in pricing_data.values())
            checks.append(('Provider-specific pricing available', has_provider_data))
            
            market_data['price_range'] = f"${min(spot_prices):.4f} - ${max(spot_prices):.4f}"
            market_data['variation'] = f"${price_variation:.4f}"
        
        # Step 2: Test marketplace analytics
        async with aiohttp.ClientSession() as session:
            async with session.get(
                f"{self.base_urls['unified_api']}/v1/marketplace/analytics/ml-training"
            ) as response:
                if response.status == 200:
                    analytics_data = await response.json()
                    has_analytics = True
                else:
                    analytics_data = {}
                    has_analytics = False
        
        checks.append(('Marketplace analytics available', has_analytics))
        
        if has_analytics:
            has_price_analytics = 'price_analytics' in analytics_data
            has_market_health = 'marketplace_health' in analytics_data
            checks.extend([
                ('Price analytics provided', has_price_analytics),
                ('Market health indicators', has_market_health)
            ])
        
        # Step 3: Test market data endpoints
        market_endpoints = [
            '/scu-market/prices/current',
            '/v1/marketplace/trading-dashboard'
        ]
        
        working_endpoints = 0
        for endpoint in market_endpoints:
            async with aiohttp.ClientSession() as session:
                try:
                    async with session.get(
                        f"{self.base_urls['unified_api']}{endpoint}",
                        timeout=aiohttp.ClientTimeout(total=5)
                    ) as response:
                        if response.status == 200:
                            working_endpoints += 1
                except:
                    pass
        
        marketplace_apis_working = working_endpoints >= 1
        checks.append(('Marketplace APIs functional', marketplace_apis_working))
        
        # Step 4: Validate realistic pricing behavior
        if has_pricing_data:
            # Check that on-demand is higher than spot
            ondemand_higher = True
            for data in pricing_data.values():
                spot = data.get('spotIndexUsdPerScuH', 0)
                ondemand = data.get('ondemandIndexUsdPerScuH', 0)
                if ondemand <= spot:
                    ondemand_higher = False
                    break
            
            checks.append(('On-demand higher than spot pricing', ondemand_higher))
            
            # Check reasonable price ranges
            reasonable_prices = all(
                0.001 <= data.get('spotIndexUsdPerScuH', 0) <= 1.0 
                for data in pricing_data.values()
            )
            checks.append(('Prices in reasonable range', reasonable_prices))
        
        # Calculate success rate
        passed_checks = sum(1 for _, passed in checks if passed)
        total_checks = len(checks)
        success_rate = (passed_checks / total_checks) * 100
        
        # User experience evaluation
        user_feedback = {
            'pricing_realism': 'Realistic' if success_rate >= 80 else 'Needs improvement',
            'market_dynamics': 'Dynamic pricing evident' if meaningful_variation else 'Limited dynamics',
            'decision_support': 'Helpful for cost planning' if has_analytics else 'Basic pricing only',
            'data_richness': f"Rich market data" if marketplace_apis_working else "Basic pricing data"
        }
        
        return {
            'scenario': 'UAT-03',
            'name': 'Real Marketplace Simulation',
            'success_rate': round(success_rate, 1),
            'target_success_rate': 80.0,
            'passed': success_rate >= 80.0,
            'checks': checks,
            'market_data': market_data,
            'user_feedback': user_feedback,
            'domains_tested': len(pricing_data),
            'endpoints_working': working_endpoints
        }
    
    async def scenario_4_end_to_end_workflow(self) -> Dict[str, Any]:
        """
        UAT-04: Complete End-to-End User Workflow
        
        User Story: As a cloud architect, I want to go from describing my workload
        to receiving cost-optimized recommendations with transparent calculations in a single workflow.
        
        Success Criteria:
        - Seamless workflow from description to recommendation
        - All components integrate correctly
        - Performance within acceptable limits
        - Complete transparency throughout
        """
        
        print("🔄 UAT-04: Complete End-to-End Workflow")
        print("---------------------------------------")
        
        start_time = datetime.now()
        workflow_steps = []
        
        # Define test workflow
        workload_description = (
            "I need to deploy a machine learning inference service that will serve "
            "real-time predictions for a computer vision model. The service needs to "
            "handle 1000 requests per minute with sub-200ms response times. "
            "It will run 24/7 with auto-scaling capabilities."
        )
        
        requirements = {
            "min_vcpu": 8,
            "max_vcpu": 32,
            "min_memory_gb": 32,
            "max_memory_gb": 128,
            "gpu_preferred": True,
            "max_budget_per_hour": 10.0,
            "duration_hours": 24
        }
        
        # Step 1: Workload Analysis
        step_start = datetime.now()
        async with aiohttp.ClientSession() as session:
            analysis_payload = {"workload_description": workload_description}
            async with session.post(
                f"{self.base_urls['unified_api']}/marketplace/analyze-workload",
                json=analysis_payload
            ) as response:
                analysis_time = (datetime.now() - step_start).total_seconds() * 1000
                if response.status == 200:
                    analysis_result = await response.json()
                    analysis_success = True
                else:
                    analysis_result = {}
                    analysis_success = False
        
        workflow_steps.append({
            'step': 'Workload Analysis',
            'success': analysis_success,
            'response_time_ms': round(analysis_time, 2),
            'output': analysis_result.get('workload_type', 'unknown')
        })
        
        # Step 2: SCU Calculation
        if analysis_success:
            step_start = datetime.now()
            scu_config = {
                "vcpu": 16,
                "memory": 64,
                "workload_type": analysis_result.get('workload_type', 'inference'),
                "provider": "aws",
                "gpu_count": 1
            }
            
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.base_urls['scu_calculator']}/v1/calculate-scu",
                    json=scu_config
                ) as response:
                    scu_time = (datetime.now() - step_start).total_seconds() * 1000
                    if response.status == 200:
                        scu_result = await response.json()
                        scu_success = True
                    else:
                        scu_result = {}
                        scu_success = False
            
            workflow_steps.append({
                'step': 'SCU Calculation',
                'success': scu_success,
                'response_time_ms': round(scu_time, 2),
                'output': scu_result.get('effective_scu', 0)
            })
        
        # Step 3: Get Recommendations
        step_start = datetime.now()
        recommendation_payload = {
            "workload_description": workload_description,
            "requirements": requirements,
            "optimization_goal": "balanced"
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.base_urls['unified_api']}/marketplace/recommend",
                json=recommendation_payload
            ) as response:
                rec_time = (datetime.now() - step_start).total_seconds() * 1000
                if response.status == 200:
                    recommendation_result = await response.json()
                    rec_success = True
                else:
                    recommendation_result = {}
                    rec_success = False
        
        workflow_steps.append({
            'step': 'Recommendations',
            'success': rec_success,
            'response_time_ms': round(rec_time, 2),
            'output': len(recommendation_result.get('recommendations', []))
        })
        
        # Step 4: Pricing Information
        step_start = datetime.now()
        async with aiohttp.ClientSession() as session:
            domain = analysis_result.get('domain_classification', 'general')
            async with session.get(
                f"{self.base_urls['price_quote']}/v1/price-index",
                params={'domain': domain}
            ) as response:
                pricing_time = (datetime.now() - step_start).total_seconds() * 1000
                if response.status == 200:
                    pricing_result = await response.json()
                    pricing_success = True
                else:
                    pricing_result = {}
                    pricing_success = False
        
        workflow_steps.append({
            'step': 'Pricing Information',
            'success': pricing_success,
            'response_time_ms': round(pricing_time, 2),
            'output': pricing_result.get('spotIndexUsdPerScuH', 0)
        })
        
        total_time = (datetime.now() - start_time).total_seconds() * 1000
        
        # Evaluate workflow success
        checks = []
        
        # All steps successful
        all_steps_successful = all(step['success'] for step in workflow_steps)
        checks.append(('All workflow steps completed', all_steps_successful))
        
        # Performance requirements
        total_time_acceptable = total_time < 10000  # Under 10 seconds
        checks.append(('Total workflow time acceptable', total_time_acceptable))
        
        # Individual step performance
        for step in workflow_steps:
            step_fast_enough = step['response_time_ms'] < 2000  # Under 2 seconds each
            checks.append((f"{step['step']} performance", step_fast_enough))
        
        # Data quality
        if rec_success:
            has_recommendations = len(recommendation_result.get('recommendations', [])) >= 1
            has_explanation = bool(recommendation_result.get('reasoning_explanation'))
            checks.extend([
                ('Recommendations generated', has_recommendations),
                ('Explanation provided', has_explanation)
            ])
        
        # Transparency
        if scu_success:
            has_transparency = 'transparency' in scu_result
            checks.append(('SCU calculation transparency', has_transparency))
        
        # Calculate success rate
        passed_checks = sum(1 for _, passed in checks if passed)
        total_checks = len(checks)
        success_rate = (passed_checks / total_checks) * 100
        
        user_feedback = {
            'workflow_smoothness': 'Seamless' if all_steps_successful else 'Some issues encountered',
            'performance_satisfaction': 'Fast' if total_time_acceptable else 'Too slow',
            'information_completeness': 'Complete' if success_rate >= 85 else 'Missing some information',
            'overall_experience': 'Excellent' if success_rate >= 90 else 'Good' if success_rate >= 75 else 'Needs improvement'
        }
        
        return {
            'scenario': 'UAT-04',
            'name': 'Complete End-to-End Workflow',
            'success_rate': round(success_rate, 1),
            'target_success_rate': 85.0,
            'passed': success_rate >= 85.0,
            'total_time_ms': round(total_time, 2),
            'workflow_steps': workflow_steps,
            'checks': checks,
            'user_feedback': user_feedback
        }
    
    def _create_failure_result(self, scenario_id: str, name: str, reason: str, details: Dict[str, Any]) -> Dict[str, Any]:
        """Create a failure result for a scenario"""
        return {
            'scenario': scenario_id,
            'name': name,
            'success_rate': 0.0,
            'target_success_rate': 80.0,
            'passed': False,
            'failure_reason': reason,
            'details': details,
            'user_feedback': {
                'overall_experience': 'System unavailable'
            }
        }
    
    async def run_all_uat_scenarios(self) -> Dict[str, Any]:
        """Run all user acceptance test scenarios"""
        
        print("👥 Running User Acceptance Test Scenarios")
        print("=========================================")
        
        start_time = datetime.now()
        
        # Run all scenarios
        scenario_results = []
        
        try:
            result_1 = await self.scenario_1_transparent_scu_calculations()
            scenario_results.append(result_1)
            
            result_2 = await self.scenario_2_intelligent_workload_matching()
            scenario_results.append(result_2)
            
            result_3 = await self.scenario_3_real_marketplace_simulation()
            scenario_results.append(result_3)
            
            result_4 = await self.scenario_4_end_to_end_workflow()
            scenario_results.append(result_4)
            
        except Exception as e:
            print(f"Error running UAT scenarios: {e}")
            return {
                'error': str(e),
                'scenarios_completed': len(scenario_results)
            }
        
        end_time = datetime.now()
        total_duration = (end_time - start_time).total_seconds()
        
        # Calculate overall results
        passed_scenarios = sum(1 for result in scenario_results if result.get('passed', False))
        total_scenarios = len(scenario_results)
        overall_success = (passed_scenarios / total_scenarios) * 100 if total_scenarios > 0 else 0
        
        # Calculate average success rate
        avg_success_rate = sum(result.get('success_rate', 0) for result in scenario_results) / total_scenarios if total_scenarios > 0 else 0
        
        return {
            'uat_suite': 'SCU Explorer User Acceptance Testing',
            'timestamp': start_time.isoformat(),
            'total_duration_s': round(total_duration, 2),
            'scenarios': scenario_results,
            'summary': {
                'total_scenarios': total_scenarios,
                'passed_scenarios': passed_scenarios,
                'overall_success_rate': round(overall_success, 1),
                'average_success_rate': round(avg_success_rate, 1),
                'all_scenarios_passed': passed_scenarios == total_scenarios,
                'user_acceptance_achieved': overall_success >= 80.0
            },
            'user_satisfaction': {
                'transparency': sum(1 for r in scenario_results if 'transparent' in str(r.get('user_feedback', {})).lower()) / total_scenarios * 100,
                'performance': sum(1 for r in scenario_results if 'fast' in str(r.get('user_feedback', {})).lower()) / total_scenarios * 100,
                'functionality': sum(1 for r in scenario_results if 'excellent' in str(r.get('user_feedback', {})).lower()) / total_scenarios * 100
            }
        }
    
    def print_uat_results(self, results: Dict[str, Any]):
        """Print formatted UAT results"""
        
        print("\n👥 User Acceptance Test Results")
        print("=" * 35)
        
        if 'error' in results:
            print(f"❌ UAT execution failed: {results['error']}")
            return
        
        scenarios = results.get('scenarios', [])
        
        for scenario in scenarios:
            status = "✅ PASS" if scenario.get('passed') else "❌ FAIL"
            print(f"\n{scenario['scenario']}: {scenario['name']}: {status}")
            print(f"   Success Rate: {scenario.get('success_rate', 0)}% (target: ≥{scenario.get('target_success_rate', 80)}%)")
            
            # Print user feedback
            feedback = scenario.get('user_feedback', {})
            for key, value in feedback.items():
                print(f"   {key.replace('_', ' ').title()}: {value}")
        
        # Overall summary
        summary = results.get('summary', {})
        overall_status = "🎉 USER ACCEPTANCE ACHIEVED" if summary.get('user_acceptance_achieved') else "🚨 USER ACCEPTANCE NEEDS WORK"
        
        print(f"\n{overall_status}")
        print(f"Scenarios Passed: {summary.get('passed_scenarios')}/{summary.get('total_scenarios')}")
        print(f"Overall Success Rate: {summary.get('overall_success_rate')}%")
        print(f"Average Success Rate: {summary.get('average_success_rate')}%")
        
        # User satisfaction metrics
        satisfaction = results.get('user_satisfaction', {})
        print(f"\nUser Satisfaction Metrics:")
        print(f"Transparency: {satisfaction.get('transparency', 0):.1f}%")
        print(f"Performance: {satisfaction.get('performance', 0):.1f}%") 
        print(f"Functionality: {satisfaction.get('functionality', 0):.1f}%")
        
        print(f"\nTotal Duration: {results.get('total_duration_s', 0)}s")


async def main():
    """Main UAT execution"""
    
    uat = UATScenarios()
    
    try:
        results = await uat.run_all_uat_scenarios()
        uat.print_uat_results(results)
        
        # Save results to file
        results_file = Path(__file__).parent / f"uat_results_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(results_file, 'w') as f:
            json.dump(results, f, indent=2)
        
        print(f"\n💾 Results saved to: {results_file}")
        
        # Exit with appropriate code
        if results.get('summary', {}).get('user_acceptance_achieved', False):
            sys.exit(0)
        else:
            sys.exit(1)
            
    except KeyboardInterrupt:
        print("\n⏹️ UAT interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ UAT failed with error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())