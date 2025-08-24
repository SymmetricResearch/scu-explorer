#!/usr/bin/env python3
"""
Phased Deployment and Rollout Manager for SCU Explorer
Manages feature flags, gradual deployment, and rollback procedures
"""

import asyncio
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from pathlib import Path
import sys
import aiohttp

class DeploymentPhase:
    """Represents a deployment phase with validation criteria"""
    
    def __init__(self, name: str, description: str, duration_hours: int, 
                 user_percentage: int, validation_criteria: Dict[str, Any]):
        self.name = name
        self.description = description
        self.duration_hours = duration_hours
        self.user_percentage = user_percentage
        self.validation_criteria = validation_criteria
        self.start_time: Optional[datetime] = None
        self.status = "pending"  # pending, active, completed, failed
        self.metrics: Dict[str, Any] = {}

class FeatureFlag:
    """Feature flag management"""
    
    def __init__(self, name: str, description: str, default_enabled: bool = False):
        self.name = name
        self.description = description
        self.default_enabled = default_enabled
        self.enabled_percentage = 0 if not default_enabled else 100
        self.user_segments: List[str] = []
        self.rollback_ready = True

class RolloutManager:
    """Manages the phased rollout of SCU Explorer features"""
    
    def __init__(self, base_urls: Dict[str, str]):
        self.base_urls = base_urls
        self.phases: List[DeploymentPhase] = []
        self.feature_flags: Dict[str, FeatureFlag] = {}
        self.current_phase: Optional[DeploymentPhase] = None
        self.rollout_state = "not_started"  # not_started, in_progress, completed, rolled_back
        self.logger = self._setup_logging()
        
        self._initialize_phases()
        self._initialize_feature_flags()
    
    def _setup_logging(self) -> logging.Logger:
        """Setup logging for rollout operations"""
        logger = logging.getLogger('rollout_manager')
        logger.setLevel(logging.INFO)
        
        # Create file handler
        handler = logging.FileHandler(
            Path(__file__).parent / f"rollout_{datetime.now().strftime('%Y%m%d_%H%M%S')}.log"
        )
        formatter = logging.Formatter(
            '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
        )
        handler.setFormatter(formatter)
        logger.addHandler(handler)
        
        # Console handler
        console_handler = logging.StreamHandler()
        console_handler.setFormatter(formatter)
        logger.addHandler(console_handler)
        
        return logger
    
    def _initialize_phases(self):
        """Initialize deployment phases"""
        
        # Phase A: Internal Validation
        phase_a = DeploymentPhase(
            name="Phase A: Internal Validation",
            description="Internal team testing and validation",
            duration_hours=24,
            user_percentage=0,  # Internal only
            validation_criteria={
                "integration_tests_pass": True,
                "performance_tests_pass": True,
                "accuracy_tests_pass": True,
                "uat_scenarios_pass": True,
                "error_rate_threshold": 0.01,  # <1% error rate
                "response_time_p95": 200,  # <200ms P95
                "uptime_requirement": 99.9  # >99.9% uptime
            }
        )
        
        # Phase B: Beta Testing
        phase_b = DeploymentPhase(
            name="Phase B: Beta Testing",
            description="Limited beta user testing",
            duration_hours=72,
            user_percentage=5,  # 5% of users
            validation_criteria={
                "user_satisfaction": 85,  # >85% satisfaction
                "feature_adoption": 70,   # >70% feature adoption
                "error_rate_threshold": 0.005,  # <0.5% error rate
                "performance_degradation": 10,  # <10% degradation
                "support_tickets": 5,  # <5 critical tickets
                "rollback_triggers": {
                    "error_rate": 0.02,  # Rollback if >2% errors
                    "response_time": 1000,  # Rollback if >1s response
                    "uptime": 99.0  # Rollback if <99% uptime
                }
            }
        )
        
        # Phase C: Gradual Rollout
        phase_c = DeploymentPhase(
            name="Phase C: Gradual Rollout",
            description="Gradual rollout to all users",
            duration_hours=120,  # 5 days
            user_percentage=100,
            validation_criteria={
                "user_satisfaction": 80,  # >80% satisfaction
                "system_stability": True,
                "performance_maintained": True,
                "business_metrics_positive": True,
                "rollback_triggers": {
                    "error_rate": 0.01,
                    "response_time": 500,
                    "user_complaints": 10
                }
            }
        )
        
        self.phases = [phase_a, phase_b, phase_c]
    
    def _initialize_feature_flags(self):
        """Initialize feature flags for gradual feature rollout"""
        
        flags = [
            FeatureFlag(
                "transparent_scu_calculations",
                "Enable transparent SCU formula breakdown and mathematical transparency",
                default_enabled=False
            ),
            FeatureFlag(
                "intelligent_workload_matching", 
                "Enable AI-powered workload analysis and intelligent recommendations",
                default_enabled=False
            ),
            FeatureFlag(
                "marketplace_simulation",
                "Enable real-time marketplace simulation with supply/demand dynamics", 
                default_enabled=False
            ),
            FeatureFlag(
                "advanced_analytics",
                "Enable advanced marketplace analytics and trading features",
                default_enabled=False
            ),
            FeatureFlag(
                "recommendation_engine_v2",
                "Enable new transparent recommendation engine (vs legacy LLM approach)",
                default_enabled=False
            ),
            FeatureFlag(
                "confidence_intervals",
                "Show confidence intervals and uncertainty bounds in SCU calculations",
                default_enabled=False
            ),
            FeatureFlag(
                "futures_trading",
                "Enable futures contracts and forward pricing features",
                default_enabled=False
            )
        ]
        
        self.feature_flags = {flag.name: flag for flag in flags}
    
    async def validate_system_health(self) -> Dict[str, Any]:
        """Validate current system health and readiness"""
        
        self.logger.info("Validating system health...")
        
        health_checks = {
            "unified_api": False,
            "scu_calculator": False,
            "price_quote_api": False,
            "response_times": {},
            "error_rates": {},
            "uptime": {}
        }
        
        # Check service availability
        services = [
            ("unified_api", f"{self.base_urls.get('unified_api', 'http://localhost:8005')}/health"),
            ("scu_calculator", f"{self.base_urls.get('scu_calculator', 'http://localhost:8003')}/health"),
            ("price_quote_api", f"{self.base_urls.get('price_quote', 'http://localhost:8002')}/v1/health")
        ]
        
        async with aiohttp.ClientSession() as session:
            for service_name, health_url in services:
                try:
                    start_time = asyncio.get_event_loop().time()
                    async with session.get(health_url, timeout=aiohttp.ClientTimeout(total=5)) as response:
                        end_time = asyncio.get_event_loop().time()
                        
                        response_time_ms = (end_time - start_time) * 1000
                        health_checks["response_times"][service_name] = response_time_ms
                        
                        if response.status == 200:
                            health_checks[service_name] = True
                            health_checks["error_rates"][service_name] = 0.0
                            self.logger.info(f"✓ {service_name} healthy ({response_time_ms:.1f}ms)")
                        else:
                            health_checks["error_rates"][service_name] = 1.0
                            self.logger.warning(f"⚠ {service_name} unhealthy (status: {response.status})")
                            
                except Exception as e:
                    health_checks["error_rates"][service_name] = 1.0
                    health_checks["response_times"][service_name] = 9999
                    self.logger.error(f"✗ {service_name} unavailable: {e}")
        
        # Overall health score
        healthy_services = sum(1 for service in ["unified_api", "scu_calculator", "price_quote_api"] 
                              if health_checks[service])
        health_score = (healthy_services / 3) * 100
        
        health_checks["overall_health_score"] = health_score
        health_checks["ready_for_deployment"] = health_score >= 100  # All services must be healthy
        
        return health_checks
    
    async def run_validation_suite(self, phase: DeploymentPhase) -> Dict[str, Any]:
        """Run validation tests for a deployment phase"""
        
        self.logger.info(f"Running validation suite for {phase.name}...")
        
        validation_results = {
            "phase": phase.name,
            "timestamp": datetime.now().isoformat(),
            "tests": {},
            "overall_pass": False,
            "critical_issues": []
        }
        
        # Integration Tests
        try:
            integration_cmd = str(Path(__file__).parent.parent / "integration" / "validate_integration.sh")
            import subprocess
            result = subprocess.run([integration_cmd], capture_output=True, text=True, timeout=300)
            integration_pass = result.returncode == 0
            validation_results["tests"]["integration"] = {
                "passed": integration_pass,
                "output": result.stdout[-1000:] if result.stdout else "",  # Last 1000 chars
                "errors": result.stderr[-1000:] if result.stderr else ""
            }
            if not integration_pass:
                validation_results["critical_issues"].append("Integration tests failed")
        except Exception as e:
            validation_results["tests"]["integration"] = {"passed": False, "error": str(e)}
            validation_results["critical_issues"].append(f"Integration test execution failed: {e}")
        
        # Performance Tests
        try:
            performance_cmd = str(Path(__file__).parent.parent / "performance" / "validate_performance.sh")
            result = subprocess.run([performance_cmd], capture_output=True, text=True, timeout=600)
            performance_pass = result.returncode == 0
            validation_results["tests"]["performance"] = {
                "passed": performance_pass,
                "output": result.stdout[-1000:] if result.stdout else "",
                "errors": result.stderr[-1000:] if result.stderr else ""
            }
            if not performance_pass:
                validation_results["critical_issues"].append("Performance tests failed")
        except Exception as e:
            validation_results["tests"]["performance"] = {"passed": False, "error": str(e)}
            validation_results["critical_issues"].append(f"Performance test execution failed: {e}")
        
        # Accuracy Tests
        try:
            accuracy_cmd = str(Path(__file__).parent.parent / "accuracy" / "validate_accuracy.sh")
            result = subprocess.run([accuracy_cmd], capture_output=True, text=True, timeout=300)
            accuracy_pass = result.returncode == 0
            validation_results["tests"]["accuracy"] = {
                "passed": accuracy_pass,
                "output": result.stdout[-1000:] if result.stdout else "",
                "errors": result.stderr[-1000:] if result.stderr else ""
            }
            if not accuracy_pass:
                validation_results["critical_issues"].append("Accuracy tests failed")
        except Exception as e:
            validation_results["tests"]["accuracy"] = {"passed": False, "error": str(e)}
            validation_results["critical_issues"].append(f"Accuracy test execution failed: {e}")
        
        # UAT Tests (for later phases)
        if phase.user_percentage > 0:
            try:
                uat_cmd = str(Path(__file__).parent.parent / "user-acceptance" / "validate_uat.sh")
                result = subprocess.run([uat_cmd], capture_output=True, text=True, timeout=600)
                uat_pass = result.returncode == 0
                validation_results["tests"]["uat"] = {
                    "passed": uat_pass,
                    "output": result.stdout[-1000:] if result.stdout else "",
                    "errors": result.stderr[-1000:] if result.stderr else ""
                }
                if not uat_pass:
                    validation_results["critical_issues"].append("User acceptance tests failed")
            except Exception as e:
                validation_results["tests"]["uat"] = {"passed": False, "error": str(e)}
        
        # Overall validation result
        test_results = validation_results["tests"]
        required_tests = ["integration", "performance", "accuracy"]
        if phase.user_percentage > 0:
            required_tests.append("uat")
        
        all_tests_pass = all(
            test_results.get(test_name, {}).get("passed", False) 
            for test_name in required_tests
        )
        
        validation_results["overall_pass"] = all_tests_pass and len(validation_results["critical_issues"]) == 0
        
        return validation_results
    
    def update_feature_flag(self, flag_name: str, enabled_percentage: int, user_segments: List[str] = None):
        """Update a feature flag configuration"""
        
        if flag_name not in self.feature_flags:
            self.logger.error(f"Feature flag '{flag_name}' not found")
            return False
        
        flag = self.feature_flags[flag_name]
        old_percentage = flag.enabled_percentage
        
        flag.enabled_percentage = enabled_percentage
        if user_segments:
            flag.user_segments = user_segments
        
        self.logger.info(
            f"Feature flag '{flag_name}' updated: {old_percentage}% → {enabled_percentage}%"
        )
        
        return True
    
    async def start_phase(self, phase: DeploymentPhase) -> bool:
        """Start a deployment phase"""
        
        self.logger.info(f"Starting {phase.name}...")
        
        # Pre-phase validation
        health_check = await self.validate_system_health()
        if not health_check["ready_for_deployment"]:
            self.logger.error(f"System not ready for deployment: {health_check}")
            phase.status = "failed"
            return False
        
        # Run validation suite
        validation_results = await self.run_validation_suite(phase)
        if not validation_results["overall_pass"]:
            self.logger.error(f"Validation failed for {phase.name}: {validation_results['critical_issues']}")
            phase.status = "failed"
            return False
        
        # Enable feature flags based on phase
        self._configure_feature_flags_for_phase(phase)
        
        # Start phase
        phase.start_time = datetime.now()
        phase.status = "active"
        self.current_phase = phase
        
        self.logger.info(f"✓ {phase.name} started successfully")
        return True
    
    def _configure_feature_flags_for_phase(self, phase: DeploymentPhase):
        """Configure feature flags for a specific phase"""
        
        if phase.name.startswith("Phase A"):
            # Internal validation - enable core features
            self.update_feature_flag("transparent_scu_calculations", 100)
            self.update_feature_flag("intelligent_workload_matching", 100)
            
        elif phase.name.startswith("Phase B"):
            # Beta testing - enable more features
            self.update_feature_flag("transparent_scu_calculations", 100)
            self.update_feature_flag("intelligent_workload_matching", 100)
            self.update_feature_flag("marketplace_simulation", 50)  # 50% for beta
            self.update_feature_flag("recommendation_engine_v2", 100)
            
        elif phase.name.startswith("Phase C"):
            # Full rollout - enable all features
            for flag_name in self.feature_flags:
                self.update_feature_flag(flag_name, 100)
    
    async def monitor_phase(self, phase: DeploymentPhase) -> Dict[str, Any]:
        """Monitor a running phase for success/failure conditions"""
        
        if phase.status != "active":
            return {"status": "not_active"}
        
        # Calculate phase progress
        if not phase.start_time:
            return {"status": "error", "message": "Phase start time not set"}
        
        elapsed_time = datetime.now() - phase.start_time
        elapsed_hours = elapsed_time.total_seconds() / 3600
        progress_percentage = min((elapsed_hours / phase.duration_hours) * 100, 100)
        
        # Health check
        health_check = await self.validate_system_health()
        
        # Check rollback triggers
        rollback_needed = False
        rollback_reasons = []
        
        criteria = phase.validation_criteria
        if "rollback_triggers" in criteria:
            triggers = criteria["rollback_triggers"]
            
            # Error rate check
            if "error_rate" in triggers:
                current_error_rate = max(health_check["error_rates"].values()) if health_check["error_rates"] else 0
                if current_error_rate > triggers["error_rate"]:
                    rollback_needed = True
                    rollback_reasons.append(f"Error rate too high: {current_error_rate} > {triggers['error_rate']}")
            
            # Response time check
            if "response_time" in triggers:
                max_response_time = max(health_check["response_times"].values()) if health_check["response_times"] else 0
                if max_response_time > triggers["response_time"]:
                    rollback_needed = True
                    rollback_reasons.append(f"Response time too high: {max_response_time}ms > {triggers['response_time']}ms")
        
        monitoring_data = {
            "phase": phase.name,
            "status": phase.status,
            "progress_percentage": round(progress_percentage, 1),
            "elapsed_hours": round(elapsed_hours, 2),
            "remaining_hours": max(0, phase.duration_hours - elapsed_hours),
            "health_score": health_check["overall_health_score"],
            "rollback_needed": rollback_needed,
            "rollback_reasons": rollback_reasons,
            "system_health": health_check
        }
        
        # Update phase metrics
        phase.metrics = monitoring_data
        
        # Auto-rollback if needed
        if rollback_needed:
            self.logger.warning(f"Rollback triggered for {phase.name}: {rollback_reasons}")
            await self.rollback_phase(phase, rollback_reasons)
        
        # Complete phase if duration elapsed and no rollback needed
        elif elapsed_hours >= phase.duration_hours and not rollback_needed:
            await self.complete_phase(phase)
        
        return monitoring_data
    
    async def complete_phase(self, phase: DeploymentPhase):
        """Complete a deployment phase"""
        
        self.logger.info(f"Completing {phase.name}...")
        
        # Final validation
        validation_results = await self.run_validation_suite(phase)
        
        if validation_results["overall_pass"]:
            phase.status = "completed"
            self.logger.info(f"✓ {phase.name} completed successfully")
        else:
            phase.status = "failed"
            self.logger.error(f"✗ {phase.name} failed final validation")
            await self.rollback_phase(phase, ["Failed final validation"])
    
    async def rollback_phase(self, phase: DeploymentPhase, reasons: List[str]):
        """Rollback a deployment phase"""
        
        self.logger.warning(f"Rolling back {phase.name}...")
        self.logger.warning(f"Rollback reasons: {reasons}")
        
        # Disable all feature flags
        for flag_name in self.feature_flags:
            self.update_feature_flag(flag_name, 0)
        
        # Reset to previous stable state
        phase.status = "rolled_back"
        self.rollout_state = "rolled_back"
        
        # Log rollback details
        rollback_log = {
            "timestamp": datetime.now().isoformat(),
            "phase": phase.name,
            "reasons": reasons,
            "phase_duration": str(datetime.now() - phase.start_time) if phase.start_time else "unknown",
            "feature_flags_disabled": list(self.feature_flags.keys())
        }
        
        rollback_file = Path(__file__).parent / f"rollback_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(rollback_file, 'w') as f:
            json.dump(rollback_log, f, indent=2)
        
        self.logger.info(f"✓ Rollback completed. Details saved to: {rollback_file}")
    
    async def run_complete_rollout(self) -> Dict[str, Any]:
        """Run the complete phased rollout"""
        
        self.logger.info("🚀 Starting SCU Explorer Phased Rollout")
        self.logger.info("=" * 50)
        
        rollout_start = datetime.now()
        self.rollout_state = "in_progress"
        
        rollout_results = {
            "rollout_start": rollout_start.isoformat(),
            "phases": [],
            "overall_success": False,
            "rollback_occurred": False
        }
        
        try:
            for i, phase in enumerate(self.phases):
                self.logger.info(f"\n📅 Phase {i+1}/{len(self.phases)}: {phase.name}")
                self.logger.info(f"Description: {phase.description}")
                self.logger.info(f"Duration: {phase.duration_hours} hours")
                self.logger.info(f"User Percentage: {phase.user_percentage}%")
                
                # Start phase
                if not await self.start_phase(phase):
                    rollout_results["phases"].append({
                        "name": phase.name,
                        "status": "failed_to_start",
                        "duration": 0
                    })
                    break
                
                # Monitor phase
                phase_start = datetime.now()
                while phase.status == "active":
                    monitoring_data = await self.monitor_phase(phase)
                    
                    if monitoring_data.get("rollback_needed"):
                        rollout_results["rollback_occurred"] = True
                        break
                    
                    # Show progress
                    progress = monitoring_data.get("progress_percentage", 0)
                    remaining = monitoring_data.get("remaining_hours", 0)
                    self.logger.info(f"  Progress: {progress:.1f}% complete, {remaining:.1f}h remaining")
                    
                    # Wait before next check (1 minute in real deployment, shorter for testing)
                    await asyncio.sleep(10)  # 10 seconds for testing
                    
                    # For demonstration, complete phases quickly
                    if progress > 50:  # Complete after 50% for demo
                        await self.complete_phase(phase)
                        break
                
                # Record phase result
                phase_duration = (datetime.now() - phase_start).total_seconds() / 3600
                rollout_results["phases"].append({
                    "name": phase.name,
                    "status": phase.status,
                    "duration_hours": round(phase_duration, 2),
                    "metrics": phase.metrics
                })
                
                # Stop rollout if phase failed or was rolled back
                if phase.status in ["failed", "rolled_back"]:
                    self.logger.error(f"❌ Rollout stopped due to {phase.name} {phase.status}")
                    break
                
                self.logger.info(f"✅ {phase.name} completed successfully")
            
            # Check overall success
            all_phases_successful = all(
                phase_result["status"] == "completed" 
                for phase_result in rollout_results["phases"]
            )
            
            if all_phases_successful and not rollout_results["rollback_occurred"]:
                self.rollout_state = "completed"
                rollout_results["overall_success"] = True
                self.logger.info("🎉 SCU Explorer rollout completed successfully!")
            else:
                self.rollout_state = "failed"
                self.logger.error("❌ SCU Explorer rollout failed")
        
        except Exception as e:
            self.logger.error(f"❌ Rollout failed with exception: {e}")
            rollout_results["error"] = str(e)
            self.rollout_state = "failed"
        
        rollout_end = datetime.now()
        rollout_results["rollout_end"] = rollout_end.isoformat()
        rollout_results["total_duration_hours"] = (rollout_end - rollout_start).total_seconds() / 3600
        rollout_results["final_state"] = self.rollout_state
        
        return rollout_results
    
    def get_rollout_status(self) -> Dict[str, Any]:
        """Get current rollout status"""
        
        return {
            "rollout_state": self.rollout_state,
            "current_phase": self.current_phase.name if self.current_phase else None,
            "feature_flags": {
                name: {
                    "enabled_percentage": flag.enabled_percentage,
                    "description": flag.description
                }
                for name, flag in self.feature_flags.items()
            },
            "phases_status": [
                {
                    "name": phase.name,
                    "status": phase.status,
                    "metrics": phase.metrics
                }
                for phase in self.phases
            ]
        }


async def main():
    """Main rollout execution"""
    
    base_urls = {
        'unified_api': 'http://localhost:8005',
        'scu_calculator': 'http://localhost:8003', 
        'price_quote': 'http://localhost:8002'
    }
    
    manager = RolloutManager(base_urls)
    
    try:
        # Run complete rollout
        results = await manager.run_complete_rollout()
        
        # Print summary
        print("\n📊 Rollout Results Summary")
        print("=" * 30)
        print(f"Overall Success: {'✅ YES' if results['overall_success'] else '❌ NO'}")
        print(f"Total Duration: {results.get('total_duration_hours', 0):.2f} hours")
        print(f"Phases Completed: {len([p for p in results['phases'] if p['status'] == 'completed'])}/{len(results['phases'])}")
        print(f"Rollback Occurred: {'Yes' if results.get('rollback_occurred') else 'No'}")
        
        # Save results
        results_file = Path(__file__).parent / f"rollout_results_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(results_file, 'w') as f:
            json.dump(results, f, indent=2)
        
        print(f"\n💾 Detailed results saved to: {results_file}")
        
        # Exit code based on success
        sys.exit(0 if results['overall_success'] else 1)
        
    except KeyboardInterrupt:
        print("\n⏹️ Rollout interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Rollout failed: {e}")
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())