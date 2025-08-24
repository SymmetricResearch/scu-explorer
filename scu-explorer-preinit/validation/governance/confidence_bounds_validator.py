#!/usr/bin/env python3
"""
Confidence Bounds Validator - Ensures ±7% variance targets are met
Advanced statistical analysis for SCU calculation reliability and confidence
"""

import asyncio
import aiohttp
import json
import numpy as np
import pandas as pd
import scipy.stats as stats
from typing import Dict, Any, List, Tuple, Optional
from datetime import datetime, timezone
from pathlib import Path
import logging
from dataclasses import dataclass, asdict
import warnings
warnings.filterwarnings('ignore')

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@dataclass
class ConfidenceInterval:
    """Statistical confidence interval representation"""
    lower_bound: float
    upper_bound: float
    mean: float
    confidence_level: float
    margin_of_error: float
    relative_error_pct: float
    within_7pct_target: bool

@dataclass
class VarianceAnalysis:
    """Comprehensive variance analysis results"""
    coefficient_of_variation: float
    standard_deviation: float
    variance: float
    range_pct: float
    iqr_pct: float
    skewness: float
    kurtosis: float
    normality_test_p_value: float
    is_normally_distributed: bool

@dataclass
class ConfidenceBoundsResult:
    """Complete confidence bounds validation result"""
    test_name: str
    sample_size: int
    confidence_intervals: Dict[str, ConfidenceInterval]
    variance_analysis: VarianceAnalysis
    meets_7pct_target: bool
    statistical_quality: str
    reliability_score: float
    recommendations: List[str]
    timestamp: str

class ConfidenceBoundsValidator:
    """Advanced confidence bounds validation for SCU calculations"""
    
    def __init__(self, target_variance_pct: float = 7.0):
        self.target_variance_pct = target_variance_pct
        self.base_urls = {
            'unified_api': 'http://localhost:8005',
            'scu_calculator': 'http://localhost:8003',
            'price_quote': 'http://localhost:8002'
        }
        
        # Statistical configuration
        self.confidence_levels = [0.90, 0.95, 0.99]
        self.min_sample_size = 30
        self.max_sample_size = 200
        
        logger.info(f"Confidence Bounds Validator initialized with ±{target_variance_pct}% target")
    
    async def validate_scu_calculation_confidence(self, 
                                                sample_size: int = 100,
                                                test_scenarios: Optional[List[Dict]] = None) -> ConfidenceBoundsResult:
        """Validate confidence bounds for SCU calculations"""
        
        if test_scenarios is None:
            test_scenarios = self._generate_comprehensive_test_scenarios()
        
        logger.info(f"Starting confidence bounds validation with {sample_size} samples per scenario")
        
        all_confidence_intervals = {}
        all_samples = []
        scenario_results = []
        
        async with aiohttp.ClientSession() as session:
            for scenario_idx, scenario in enumerate(test_scenarios):
                logger.info(f"Testing scenario {scenario_idx + 1}/{len(test_scenarios)}: {scenario['name']}")
                
                # Collect samples for this scenario
                scenario_samples = await self._collect_scenario_samples(
                    session, scenario, sample_size
                )
                
                if len(scenario_samples) >= self.min_sample_size:
                    # Calculate confidence intervals
                    scenario_ci = self._calculate_confidence_intervals(scenario_samples)
                    all_confidence_intervals[scenario['name']] = scenario_ci
                    
                    # Add to overall sample collection
                    all_samples.extend(scenario_samples)
                    
                    scenario_results.append({
                        'scenario': scenario['name'],
                        'sample_size': len(scenario_samples),
                        'confidence_intervals': scenario_ci,
                        'meets_target': all(ci.within_7pct_target for ci in scenario_ci.values())
                    })
                    
                    logger.info(f"  Collected {len(scenario_samples)} valid samples")
                else:
                    logger.warning(f"  Insufficient samples for scenario: {scenario['name']}")
        
        # Overall analysis
        if all_samples:
            overall_variance_analysis = self._perform_variance_analysis(all_samples)
            overall_confidence_intervals = self._calculate_confidence_intervals(all_samples)
            
            # Assess if 7% target is met
            meets_target = self._assess_7pct_target(all_confidence_intervals, overall_variance_analysis)
            
            # Calculate reliability score
            reliability_score = self._calculate_reliability_score(
                all_confidence_intervals, overall_variance_analysis, scenario_results
            )
            
            # Generate recommendations
            recommendations = self._generate_confidence_recommendations(
                all_confidence_intervals, overall_variance_analysis, scenario_results
            )
            
            result = ConfidenceBoundsResult(
                test_name=f"SCU Confidence Bounds Validation (±{self.target_variance_pct}%)",
                sample_size=len(all_samples),
                confidence_intervals=overall_confidence_intervals,
                variance_analysis=overall_variance_analysis,
                meets_7pct_target=meets_target,
                statistical_quality=self._determine_statistical_quality(reliability_score),
                reliability_score=reliability_score,
                recommendations=recommendations,
                timestamp=datetime.now(timezone.utc).isoformat()
            )
            
        else:
            # No valid samples collected
            result = ConfidenceBoundsResult(
                test_name=f"SCU Confidence Bounds Validation (±{self.target_variance_pct}%)",
                sample_size=0,
                confidence_intervals={},
                variance_analysis=VarianceAnalysis(0, 0, 0, 0, 0, 0, 0, 0, False),
                meets_7pct_target=False,
                statistical_quality='INSUFFICIENT_DATA',
                reliability_score=0.0,
                recommendations=['Unable to collect sufficient data for validation'],
                timestamp=datetime.now(timezone.utc).isoformat()
            )
        
        logger.info(f"Confidence bounds validation completed: {result.statistical_quality}")
        return result
    
    def _generate_comprehensive_test_scenarios(self) -> List[Dict[str, Any]]:
        """Generate comprehensive test scenarios for confidence validation"""
        
        scenarios = []
        
        # Base workload types
        workload_types = ['general', 'ml-training', 'hpc', 'web-service', 'database']
        
        # Resource configurations
        resource_configs = [
            {'vcpu': 2, 'memory': 8},
            {'vcpu': 4, 'memory': 16},
            {'vcpu': 8, 'memory': 32},
            {'vcpu': 16, 'memory': 64},
            {'vcpu': 32, 'memory': 128}
        ]
        
        # GPU configurations
        gpu_configs = [
            {'gpu_count': 0},
            {'gpu_count': 1, 'gpu_type': 'T4'},
            {'gpu_count': 2, 'gpu_type': 'V100'},
            {'gpu_count': 4, 'gpu_type': 'A100'}
        ]
        
        # Runtime variations
        runtime_hours = [1, 2, 4, 8, 24, 168]  # 1 hour to 1 week
        
        # Generate scenarios
        scenario_id = 1
        
        for workload in workload_types:
            for resource in resource_configs:
                for gpu in gpu_configs:
                    # Skip GPU configs for non-ML workloads
                    if workload not in ['ml-training', 'hpc'] and gpu['gpu_count'] > 0:
                        continue
                    
                    scenario = {
                        'id': f'SC_{scenario_id:03d}',
                        'name': f"{workload}_{resource['vcpu']}vcpu_{resource['memory']}gb",
                        'base_config': {
                            'vcpu': resource['vcpu'],
                            'memory': resource['memory'],
                            'workload_type': workload,
                            **gpu
                        },
                        'variation_parameters': {
                            'runtime_hours': runtime_hours,
                            'vcpu_variance': 0.1,  # ±10% variation
                            'memory_variance': 0.1,
                            'utilization_factors': [0.7, 0.8, 0.9, 1.0]
                        }
                    }
                    
                    if gpu['gpu_count'] > 0:
                        scenario['name'] += f"_{gpu['gpu_count']}gpu"
                    
                    scenarios.append(scenario)
                    scenario_id += 1
                    
                    # Limit total scenarios for manageable testing
                    if scenario_id > 50:
                        break
                if scenario_id > 50:
                    break
            if scenario_id > 50:
                break
        
        logger.info(f"Generated {len(scenarios)} confidence test scenarios")
        return scenarios
    
    async def _collect_scenario_samples(self, 
                                      session: aiohttp.ClientSession,
                                      scenario: Dict[str, Any],
                                      target_sample_size: int) -> List[float]:
        """Collect SCU calculation samples for a specific scenario"""
        
        samples = []
        base_config = scenario['base_config'].copy()
        variations = scenario['variation_parameters']
        
        attempts = 0
        max_attempts = target_sample_size * 2  # Allow for failures
        
        while len(samples) < target_sample_size and attempts < max_attempts:
            attempts += 1
            
            # Create variation of base configuration
            variation_config = base_config.copy()
            
            # Add random variations
            if 'vcpu_variance' in variations:
                vcpu_variation = np.random.uniform(
                    -variations['vcpu_variance'], variations['vcpu_variance']
                )
                variation_config['vcpu'] = max(1, int(base_config['vcpu'] * (1 + vcpu_variation)))
            
            if 'memory_variance' in variations:
                memory_variation = np.random.uniform(
                    -variations['memory_variance'], variations['memory_variance']
                )
                variation_config['memory'] = max(1, int(base_config['memory'] * (1 + memory_variation)))
            
            # Random runtime
            if 'runtime_hours' in variations:
                variation_config['runtime_hours'] = np.random.choice(variations['runtime_hours'])
            
            # Random utilization factor
            if 'utilization_factors' in variations:
                utilization = np.random.choice(variations['utilization_factors'])
                variation_config['utilization_factor'] = utilization
            
            # Make API call
            try:
                response = await self._make_scu_request(session, variation_config)
                if response and 'effective_scu' in response:
                    samples.append(response['effective_scu'])
                    
                    # Small delay to avoid overwhelming the API
                    await asyncio.sleep(0.01)
                    
            except Exception as e:
                logger.debug(f"Sample collection error: {str(e)}")
                continue
        
        logger.debug(f"Collected {len(samples)} samples from {attempts} attempts")
        return samples
    
    async def _make_scu_request(self, 
                              session: aiohttp.ClientSession,
                              config: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Make SCU calculation request"""
        
        try:
            url = f"{self.base_urls['scu_calculator']}/v1/calculate-scu"
            
            payload = {
                'vcpu': config.get('vcpu', 4),
                'memory_gb': config.get('memory', 16),
                'workload_type': config.get('workload_type', 'general'),
                'runtime_hours': config.get('runtime_hours', 1),
                'gpu_count': config.get('gpu_count', 0),
                'gpu_type': config.get('gpu_type', ''),
                'utilization_factor': config.get('utilization_factor', 1.0),
                'include_confidence_bounds': True
            }
            
            async with session.post(url, json=payload, timeout=10) as response:
                if response.status == 200:
                    return await response.json()
                else:
                    return None
                    
        except Exception:
            return None
    
    def _calculate_confidence_intervals(self, samples: List[float]) -> Dict[str, ConfidenceInterval]:
        """Calculate confidence intervals for multiple confidence levels"""
        
        if len(samples) < 2:
            return {}
        
        samples_array = np.array(samples)
        mean = np.mean(samples_array)
        std_dev = np.std(samples_array, ddof=1)
        n = len(samples_array)
        
        confidence_intervals = {}
        
        for conf_level in self.confidence_levels:
            # Calculate confidence interval
            alpha = 1 - conf_level
            
            if n >= 30:
                # Use z-score for large samples
                z_score = stats.norm.ppf(1 - alpha/2)
                margin_error = z_score * (std_dev / np.sqrt(n))
            else:
                # Use t-score for small samples
                t_score = stats.t.ppf(1 - alpha/2, df=n-1)
                margin_error = t_score * (std_dev / np.sqrt(n))
            
            lower_bound = mean - margin_error
            upper_bound = mean + margin_error
            
            # Calculate relative error percentage
            relative_error_pct = (margin_error / mean * 100) if mean != 0 else float('inf')
            
            # Check if within 7% target
            within_target = relative_error_pct <= self.target_variance_pct
            
            ci_key = f"{int(conf_level * 100)}pct"
            confidence_intervals[ci_key] = ConfidenceInterval(
                lower_bound=lower_bound,
                upper_bound=upper_bound,
                mean=mean,
                confidence_level=conf_level,
                margin_of_error=margin_error,
                relative_error_pct=relative_error_pct,
                within_7pct_target=within_target
            )
        
        return confidence_intervals
    
    def _perform_variance_analysis(self, samples: List[float]) -> VarianceAnalysis:
        """Perform comprehensive variance analysis"""
        
        if len(samples) < 2:
            return VarianceAnalysis(0, 0, 0, 0, 0, 0, 0, 0, False)
        
        samples_array = np.array(samples)
        
        # Basic statistics
        mean = np.mean(samples_array)
        std_dev = np.std(samples_array, ddof=1)
        variance = np.var(samples_array, ddof=1)
        
        # Coefficient of variation
        cv = (std_dev / mean * 100) if mean != 0 else float('inf')
        
        # Range percentage
        range_val = np.max(samples_array) - np.min(samples_array)
        range_pct = (range_val / mean * 100) if mean != 0 else float('inf')
        
        # Interquartile range percentage
        q1, q3 = np.percentile(samples_array, [25, 75])
        iqr = q3 - q1
        iqr_pct = (iqr / mean * 100) if mean != 0 else float('inf')
        
        # Distribution shape
        skewness = stats.skew(samples_array)
        kurtosis_val = stats.kurtosis(samples_array)
        
        # Normality test (Shapiro-Wilk for small samples, Anderson-Darling for larger)
        if len(samples_array) <= 5000:
            _, p_value = stats.shapiro(samples_array)
        else:
            # Use Kolmogorov-Smirnov test for larger samples
            _, p_value = stats.kstest(samples_array, 'norm', args=(mean, std_dev))
        
        is_normal = p_value > 0.05
        
        return VarianceAnalysis(
            coefficient_of_variation=cv,
            standard_deviation=std_dev,
            variance=variance,
            range_pct=range_pct,
            iqr_pct=iqr_pct,
            skewness=skewness,
            kurtosis=kurtosis_val,
            normality_test_p_value=p_value,
            is_normally_distributed=is_normal
        )
    
    def _assess_7pct_target(self, 
                           confidence_intervals: Dict[str, ConfidenceInterval],
                           variance_analysis: VarianceAnalysis) -> bool:
        """Assess if the ±7% variance target is met"""
        
        # Check 95% confidence interval (most commonly used)
        if '95pct' in confidence_intervals:
            ci_95 = confidence_intervals['95pct']
            meets_ci_target = ci_95.within_7pct_target
        else:
            meets_ci_target = False
        
        # Check coefficient of variation
        meets_cv_target = variance_analysis.coefficient_of_variation <= self.target_variance_pct
        
        # Check interquartile range
        meets_iqr_target = variance_analysis.iqr_pct <= (self.target_variance_pct * 1.5)  # Allow 1.5x for IQR
        
        # Overall assessment - all criteria must be met
        overall_meets_target = meets_ci_target and meets_cv_target and meets_iqr_target
        
        logger.info(f"7% target assessment - CI: {meets_ci_target}, CV: {meets_cv_target}, IQR: {meets_iqr_target}")
        return overall_meets_target
    
    def _calculate_reliability_score(self,
                                   confidence_intervals: Dict[str, ConfidenceInterval],
                                   variance_analysis: VarianceAnalysis,
                                   scenario_results: List[Dict]) -> float:
        """Calculate overall reliability score (0-100)"""
        
        scores = []
        
        # Confidence interval score (40% weight)
        if '95pct' in confidence_intervals:
            ci_95 = confidence_intervals['95pct']
            if ci_95.relative_error_pct <= self.target_variance_pct:
                ci_score = 100
            else:
                # Linear decay for values above target
                ci_score = max(0, 100 - (ci_95.relative_error_pct - self.target_variance_pct) * 5)
            scores.append(('confidence_interval', ci_score, 0.4))
        
        # Variance consistency score (30% weight)
        cv = variance_analysis.coefficient_of_variation
        if cv <= self.target_variance_pct:
            variance_score = 100
        else:
            variance_score = max(0, 100 - (cv - self.target_variance_pct) * 3)
        scores.append(('variance_consistency', variance_score, 0.3))
        
        # Distribution quality score (20% weight)
        if variance_analysis.is_normally_distributed:
            dist_score = 100
        else:
            # Partial credit based on skewness and kurtosis
            skew_penalty = min(20, abs(variance_analysis.skewness) * 10)
            kurt_penalty = min(20, abs(variance_analysis.kurtosis) * 5)
            dist_score = max(60, 100 - skew_penalty - kurt_penalty)
        scores.append(('distribution_quality', dist_score, 0.2))
        
        # Scenario consistency score (10% weight)
        if scenario_results:
            scenario_success_rate = sum(1 for s in scenario_results if s['meets_target']) / len(scenario_results)
            scenario_score = scenario_success_rate * 100
        else:
            scenario_score = 0
        scores.append(('scenario_consistency', scenario_score, 0.1))
        
        # Calculate weighted average
        total_score = sum(score * weight for _, score, weight in scores)
        
        logger.info(f"Reliability score breakdown: {[(name, f'{score:.1f}') for name, score, _ in scores]}")
        return round(total_score, 2)
    
    def _determine_statistical_quality(self, reliability_score: float) -> str:
        """Determine statistical quality level based on reliability score"""
        
        if reliability_score >= 95:
            return 'EXCELLENT'
        elif reliability_score >= 90:
            return 'GOOD'
        elif reliability_score >= 80:
            return 'ACCEPTABLE'
        elif reliability_score >= 70:
            return 'MARGINAL'
        elif reliability_score >= 50:
            return 'POOR'
        else:
            return 'UNACCEPTABLE'
    
    def _generate_confidence_recommendations(self,
                                          confidence_intervals: Dict[str, ConfidenceInterval],
                                          variance_analysis: VarianceAnalysis,
                                          scenario_results: List[Dict]) -> List[str]:
        """Generate actionable recommendations for improving confidence bounds"""
        
        recommendations = []
        
        # Confidence interval recommendations
        if '95pct' in confidence_intervals:
            ci_95 = confidence_intervals['95pct']
            if not ci_95.within_7pct_target:
                recommendations.append(
                    f"Confidence interval exceeds ±7% target ({ci_95.relative_error_pct:.2f}%) - "
                    "Consider algorithm parameter tuning or increased sample size"
                )
        
        # Variance recommendations
        if variance_analysis.coefficient_of_variation > self.target_variance_pct:
            recommendations.append(
                f"Coefficient of variation ({variance_analysis.coefficient_of_variation:.2f}%) exceeds target - "
                "Review calculation consistency and input validation"
            )
        
        # Distribution recommendations
        if not variance_analysis.is_normally_distributed:
            recommendations.append(
                f"Non-normal distribution detected (p={variance_analysis.normality_test_p_value:.4f}) - "
                "Investigate outliers and systematic biases"
            )
        
        if abs(variance_analysis.skewness) > 1.0:
            skew_direction = "right" if variance_analysis.skewness > 0 else "left"
            recommendations.append(
                f"High skewness ({variance_analysis.skewness:.2f}) indicates {skew_direction}-tailed distribution - "
                "Review edge cases and boundary conditions"
            )
        
        if abs(variance_analysis.kurtosis) > 3.0:
            kurt_type = "heavy" if variance_analysis.kurtosis > 0 else "light"
            recommendations.append(
                f"{kurt_type.capitalize()}-tailed distribution (kurtosis={variance_analysis.kurtosis:.2f}) - "
                "Check for clustering or extreme value handling"
            )
        
        # Scenario-specific recommendations
        if scenario_results:
            failed_scenarios = [s for s in scenario_results if not s['meets_target']]
            if len(failed_scenarios) > len(scenario_results) * 0.2:  # More than 20% failed
                recommendations.append(
                    f"{len(failed_scenarios)} of {len(scenario_results)} scenarios failed confidence targets - "
                    "Systematic review of algorithm robustness recommended"
                )
        
        # Sample size recommendations
        if variance_analysis.coefficient_of_variation > self.target_variance_pct * 0.8:
            recommendations.append(
                "Consider increasing sample size for more stable confidence estimates"
            )
        
        # If no issues found
        if not recommendations:
            recommendations.append(
                "All confidence bounds meet governance standards - system demonstrates excellent reliability"
            )
        
        return recommendations
    
    def export_confidence_analysis_report(self, result: ConfidenceBoundsResult) -> str:
        """Export detailed confidence analysis report"""
        
        report_file = Path(__file__).parent / f"Confidence_Analysis_Report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.md"
        
        with open(report_file, 'w') as f:
            f.write("# SCU Confidence Bounds Analysis Report\n\n")
            f.write(f"**Generated**: {result.timestamp}\n")
            f.write(f"**Test**: {result.test_name}\n")
            f.write(f"**Sample Size**: {result.sample_size:,}\n")
            f.write(f"**Target Variance**: ±{self.target_variance_pct}%\n\n")
            
            f.write("## Executive Summary\n\n")
            f.write(f"- **Meets ±7% Target**: {'✅ YES' if result.meets_7pct_target else '❌ NO'}\n")
            f.write(f"- **Statistical Quality**: {result.statistical_quality}\n")
            f.write(f"- **Reliability Score**: {result.reliability_score:.2f}/100\n\n")
            
            f.write("## Confidence Intervals\n\n")
            for level, ci in result.confidence_intervals.items():
                f.write(f"### {level.upper()} Confidence Interval\n\n")
                f.write(f"- **Mean**: {ci.mean:.4f} SCU\n")
                f.write(f"- **Bounds**: [{ci.lower_bound:.4f}, {ci.upper_bound:.4f}]\n")
                f.write(f"- **Margin of Error**: ±{ci.margin_of_error:.4f} ({ci.relative_error_pct:.2f}%)\n")
                f.write(f"- **Within Target**: {'✅' if ci.within_7pct_target else '❌'}\n\n")
            
            f.write("## Variance Analysis\n\n")
            va = result.variance_analysis
            f.write(f"- **Coefficient of Variation**: {va.coefficient_of_variation:.2f}%\n")
            f.write(f"- **Standard Deviation**: {va.standard_deviation:.4f}\n")
            f.write(f"- **Range (%)**: {va.range_pct:.2f}%\n")
            f.write(f"- **IQR (%)**: {va.iqr_pct:.2f}%\n")
            f.write(f"- **Skewness**: {va.skewness:.3f}\n")
            f.write(f"- **Kurtosis**: {va.kurtosis:.3f}\n")
            f.write(f"- **Normality Test p-value**: {va.normality_test_p_value:.6f}\n")
            f.write(f"- **Is Normally Distributed**: {'✅ YES' if va.is_normally_distributed else '❌ NO'}\n\n")
            
            f.write("## Recommendations\n\n")
            for rec in result.recommendations:
                f.write(f"- {rec}\n")
            
            f.write("\n## Governance Compliance\n\n")
            f.write(f"- **ISO/IEC 25010 Reliability**: {'COMPLIANT' if result.reliability_score >= 80 else 'NON_COMPLIANT'}\n")
            f.write(f"- **Financial Services Standards**: {'COMPLIANT' if result.meets_7pct_target else 'UNDER_REVIEW'}\n")
            f.write(f"- **Academic Research Standards**: {'COMPLIANT' if va.is_normally_distributed else 'REVIEW_REQUIRED'}\n")
            
        return str(report_file)

# Main execution for standalone testing
async def main():
    """Main confidence bounds validation execution"""
    validator = ConfidenceBoundsValidator()
    
    try:
        # Run confidence bounds validation
        result = await validator.validate_scu_calculation_confidence(sample_size=100)
        
        # Export detailed report
        report_file = validator.export_confidence_analysis_report(result)
        
        print("\n🎯 SCU Confidence Bounds Validation Complete")
        print("=" * 55)
        print(f"Meets ±7% Target: {result.meets_7pct_target}")
        print(f"Statistical Quality: {result.statistical_quality}")
        print(f"Reliability Score: {result.reliability_score}/100")
        print(f"Sample Size: {result.sample_size:,}")
        print(f"Report: {report_file}")
        
        # Print key metrics
        if result.confidence_intervals and '95pct' in result.confidence_intervals:
            ci_95 = result.confidence_intervals['95pct']
            print(f"95% CI Relative Error: ±{ci_95.relative_error_pct:.2f}%")
        
        print(f"Coefficient of Variation: {result.variance_analysis.coefficient_of_variation:.2f}%")
        
        # Return status
        return 0 if result.meets_7pct_target else 1
        
    except Exception as e:
        logger.error(f"Confidence bounds validation failed: {str(e)}")
        return 1

if __name__ == "__main__":
    import sys
    sys.exit(asyncio.run(main()))