"""
Load tests for SCU Price-Quote Index API to validate 150ms P95 response time requirement
"""
import time
import random
from locust import HttpUser, task, between
from locust.stats import stats_history
import logging

logger = logging.getLogger(__name__)


class PriceIndexUser(HttpUser):
    """Simulated user for Price-Quote Index API load testing"""
    
    wait_time = between(1, 3)  # Wait 1-3 seconds between requests
    
    def on_start(self):
        """Setup for each user session"""
        # Use test API key
        self.headers = {
            "Authorization": "Bearer scu-test-key-789",
            "Accept": "application/json"
        }
        
        # Warm up the service
        self.client.get("/v1/health")
    
    @task(40)  # 40% of requests
    def get_price_index_general(self):
        """Get price index for general domain"""
        self.client.get(
            "/v1/price-index?domain=general",
            headers=self.headers,
            name="/v1/price-index (general)"
        )
    
    @task(25)  # 25% of requests
    def get_price_index_ml_training(self):
        """Get price index for ML training domain"""
        self.client.get(
            "/v1/price-index?domain=ml-training",
            headers=self.headers,
            name="/v1/price-index (ml-training)"
        )
    
    @task(20)  # 20% of requests
    def get_price_index_hpc(self):
        """Get price index for HPC domain"""
        self.client.get(
            "/v1/price-index?domain=hpc",
            headers=self.headers,
            name="/v1/price-index (hpc)"
        )
    
    @task(10)  # 10% of requests
    def get_price_index_with_filters(self):
        """Get price index with various filters"""
        domains = ["ml-training", "hpc", "web-service", "general"]
        regions = ["us-east-1", "us-west-2", "eu-west-1"]
        providers = ["aws,azure,gcp", "aws", "azure,gcp"]
        
        domain = random.choice(domains)
        region = random.choice(regions)
        provider = random.choice(providers)
        
        self.client.get(
            f"/v1/price-index?domain={domain}&region={region}&providers={provider}",
            headers=self.headers,
            name="/v1/price-index (filtered)"
        )
    
    @task(3)  # 3% of requests
    def get_quote_history(self):
        """Get quote history"""
        granularities = ["5min", "15min", "1hour"]
        hours_back_options = [1, 6, 24, 72]
        
        granularity = random.choice(granularities)
        hours_back = random.choice(hours_back_options)
        
        self.client.get(
            f"/v1/quote-history?granularity={granularity}&hours_back={hours_back}",
            headers=self.headers,
            name="/v1/quote-history"
        )
    
    @task(1)  # 1% of requests
    def get_health_check(self):
        """Health check"""
        self.client.get(
            "/v1/health",
            name="/v1/health"
        )
    
    @task(1)  # 1% of requests  
    def get_metrics(self):
        """Get metrics"""
        self.client.get(
            "/v1/metrics",
            headers=self.headers,
            name="/v1/metrics"
        )


class HighLoadUser(HttpUser):
    """High load user for stress testing"""
    
    wait_time = between(0.1, 0.5)  # More aggressive load
    
    def on_start(self):
        self.headers = {
            "Authorization": "Bearer scu-test-key-789",
            "Accept": "application/json"
        }
    
    @task(80)
    def rapid_price_index_requests(self):
        """Rapid fire price index requests"""
        domains = ["general", "ml-training", "hpc", "web-service"]
        domain = random.choice(domains)
        
        self.client.get(
            f"/v1/price-index?domain={domain}",
            headers=self.headers,
            name="/v1/price-index (high-load)"
        )
    
    @task(20)
    def concurrent_cache_tests(self):
        """Test concurrent cache access"""
        # Same request to test cache efficiency
        self.client.get(
            "/v1/price-index?domain=general&region=us-east-1",
            headers=self.headers,
            name="/v1/price-index (cache-test)"
        )


class CacheWarmupUser(HttpUser):
    """User to warm up the cache before load testing"""
    
    wait_time = between(0.1, 0.2)
    
    def on_start(self):
        self.headers = {
            "Authorization": "Bearer scu-test-key-789",
            "Accept": "application/json"
        }
        
        # Warm up cache with common requests
        domains = ["general", "ml-training", "hpc", "web-service"]
        regions = ["us-east-1", "us-west-2", "eu-west-1"]
        
        for domain in domains:
            self.client.get(
                f"/v1/price-index?domain={domain}",
                headers=self.headers
            )
            
            for region in regions:
                self.client.get(
                    f"/v1/price-index?domain={domain}&region={region}",
                    headers=self.headers
                )
        
        # Stop this user after warmup
        self.environment.runner.quit()
    
    @task
    def warmup_task(self):
        """Warmup task - will be stopped after on_start"""
        pass


# Custom performance validator
class PerformanceValidator:
    """Validates performance requirements during load test"""
    
    def __init__(self):
        self.p95_target_ms = 150
        self.avg_target_ms = 75
        self.error_rate_threshold = 0.01  # 1%
        
    def check_performance_requirements(self, stats):
        """Check if performance requirements are met"""
        results = {
            "p95_requirement_met": True,
            "avg_requirement_met": True,
            "error_rate_acceptable": True,
            "details": {}
        }
        
        for endpoint, stat in stats.items():
            if "/v1/price-index" in endpoint:
                p95_ms = stat.get_response_time_percentile(0.95)
                avg_ms = stat.avg_response_time
                error_rate = stat.num_failures / (stat.num_requests + stat.num_failures) if (stat.num_requests + stat.num_failures) > 0 else 0
                
                endpoint_results = {
                    "p95_ms": p95_ms,
                    "avg_ms": avg_ms,
                    "error_rate": error_rate,
                    "p95_meets_target": p95_ms <= self.p95_target_ms,
                    "avg_meets_target": avg_ms <= self.avg_target_ms,
                    "error_rate_acceptable": error_rate <= self.error_rate_threshold
                }
                
                results["details"][endpoint] = endpoint_results
                
                if not endpoint_results["p95_meets_target"]:
                    results["p95_requirement_met"] = False
                    
                if not endpoint_results["avg_meets_target"]:
                    results["avg_requirement_met"] = False
                    
                if not endpoint_results["error_rate_acceptable"]:
                    results["error_rate_acceptable"] = False
        
        return results


# Event listeners for custom metrics
from locust import events

performance_validator = PerformanceValidator()

@events.test_stop.add_listener
def on_test_stop(environment, **kwargs):
    """Validate performance requirements when test stops"""
    stats = environment.stats.entries
    results = performance_validator.check_performance_requirements(stats)
    
    logger.info("Performance Test Results:")
    logger.info(f"P95 Requirement (≤150ms): {'✅ PASSED' if results['p95_requirement_met'] else '❌ FAILED'}")
    logger.info(f"Average Requirement (≤75ms): {'✅ PASSED' if results['avg_requirement_met'] else '❌ FAILED'}")
    logger.info(f"Error Rate (≤1%): {'✅ PASSED' if results['error_rate_acceptable'] else '❌ FAILED'}")
    
    for endpoint, details in results["details"].items():
        logger.info(f"\n{endpoint}:")
        logger.info(f"  P95: {details['p95_ms']:.1f}ms (target: ≤150ms)")
        logger.info(f"  Avg: {details['avg_ms']:.1f}ms (target: ≤75ms)")
        logger.info(f"  Error Rate: {details['error_rate']:.2%} (target: ≤1%)")
    
    # Fail the test if requirements not met
    if not all([results["p95_requirement_met"], results["avg_requirement_met"], results["error_rate_acceptable"]]):
        logger.error("❌ Performance requirements not met!")
        environment.process_exit_code = 1
    else:
        logger.info("✅ All performance requirements met!")


if __name__ == "__main__":
    # Example of how to run the load test programmatically
    import subprocess
    import sys
    
    # Run cache warmup first
    print("🔥 Warming up cache...")
    warmup_cmd = [
        "locust", "-f", "tests/load_test.py",
        "--host", "http://localhost:8000",
        "--users", "1",
        "--spawn-rate", "1",
        "--run-time", "30s",
        "--headless",
        "CacheWarmupUser"
    ]
    
    subprocess.run(warmup_cmd)
    
    # Run main load test
    print("🚀 Starting main load test...")
    load_test_cmd = [
        "locust", "-f", "tests/load_test.py", 
        "--host", "http://localhost:8000",
        "--users", "50",
        "--spawn-rate", "5", 
        "--run-time", "5m",
        "--headless",
        "PriceIndexUser"
    ]
    
    result = subprocess.run(load_test_cmd)
    
    # Run stress test
    print("💥 Running stress test...")
    stress_test_cmd = [
        "locust", "-f", "tests/load_test.py",
        "--host", "http://localhost:8000", 
        "--users", "100",
        "--spawn-rate", "10",
        "--run-time", "2m",
        "--headless",
        "HighLoadUser"
    ]
    
    stress_result = subprocess.run(stress_test_cmd)
    
    if result.returncode != 0 or stress_result.returncode != 0:
        print("❌ Load tests failed!")
        sys.exit(1)
    else:
        print("✅ All load tests passed!")
        sys.exit(0)