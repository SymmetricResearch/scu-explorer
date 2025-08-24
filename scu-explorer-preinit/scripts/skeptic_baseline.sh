#!/bin/bash

# Skeptic Gate Baseline Verification Script
# Requirements: B1 - proper exit codes, error handling, machine-readable output
# Specifically designed to test our src.api.app:app implementation

set -euo pipefail  # Exit on error, undefined vars, pipe failures

# Global variables
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
BASELINE_JSON="$PROJECT_DIR/baseline.json"
SERVER_PID=""
SERVER_PORT=8007
SERVER_URL="http://localhost:$SERVER_PORT"
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
TEST_RESULTS=()
START_TIME=$(date +%s%3N)

# Error trap
trap 'handle_error $? $LINENO' ERR
trap 'cleanup' EXIT

handle_error() {
    local exit_code=$1
    local line_number=$2
    echo "FAIL"
    echo "❌ ERROR: Script failed with exit code $exit_code at line $line_number" >&2
    cleanup
    generate_baseline_json "fail"
    exit $exit_code
}

cleanup() {
    if [[ -n "$SERVER_PID" ]]; then
        echo "🛑 Stopping server (PID: $SERVER_PID)"
        kill $SERVER_PID 2>/dev/null || true
        wait $SERVER_PID 2>/dev/null || true
    fi
}

log_info() {
    echo "ℹ️  $1"
}

log_success() {
    echo "✅ $1"
}

log_error() {
    echo "❌ $1" >&2
}

# Test framework functions
run_test() {
    local test_name="$1"
    local test_function="$2"
    local start_time=$(date +%s%3N)
    
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    
    log_info "Running test: $test_name"
    
    if $test_function; then
        local end_time=$(date +%s%3N)
        local duration=$((end_time - start_time))
        
        PASSED_TESTS=$((PASSED_TESTS + 1))
        TEST_RESULTS+=("{\"name\": \"$test_name\", \"status\": \"pass\", \"response_time_ms\": $duration}")
        log_success "PASS: $test_name (${duration}ms)"
        return 0
    else
        local end_time=$(date +%s%3N)
        local duration=$((end_time - start_time))
        
        FAILED_TESTS=$((FAILED_TESTS + 1))
        TEST_RESULTS+=("{\"name\": \"$test_name\", \"status\": \"fail\", \"response_time_ms\": $duration}")
        log_error "FAIL: $test_name (${duration}ms)"
        return 1
    fi
}

# HTTP request helper
make_request() {
    local method="$1"
    local endpoint="$2"
    local data="${3:-}"
    local expected_status="${4:-200}"
    
    if [[ "$method" == "POST" && -n "$data" ]]; then
        response=$(curl -s -w "\n%{http_code}" -X "$method" \
            -H "Content-Type: application/json" \
            -d "$data" \
            "$SERVER_URL$endpoint" 2>/dev/null)
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" \
            "$SERVER_URL$endpoint" 2>/dev/null)
    fi
    
    # Split response and status code
    status_code=$(echo "$response" | tail -n1)
    response_body=$(echo "$response" | head -n -1)
    
    if [[ "$status_code" != "$expected_status" ]]; then
        log_error "Expected status $expected_status, got $status_code"
        log_error "Response: $response_body"
        return 1
    fi
    
    echo "$response_body"
}

# Test functions specific to our app
test_health_check() {
    local response
    response=$(make_request "GET" "/health" "" "200")
    
    # Validate our specific JSON structure
    if ! echo "$response" | jq -e '.ok == true' >/dev/null 2>&1; then
        log_error "Health check response missing 'ok: true'"
        log_error "Response was: $response"
        return 1
    fi
    
    if ! echo "$response" | jq -e '.db == "ready"' >/dev/null 2>&1; then
        log_error "Health check response missing 'db: ready'"
        return 1
    fi
    
    if ! echo "$response" | jq -e '.flags' >/dev/null 2>&1; then
        log_error "Health check response missing 'flags' field"
        return 1
    fi
    
    if ! echo "$response" | jq -e '.build_sha' >/dev/null 2>&1; then
        log_error "Health check response missing 'build_sha' field"
        return 1
    fi
    
    return 0
}

test_scu_breakdown() {
    local request_data='{"vcpu": 4, "memory": 16, "workload_type": "general", "gpu_count": 0}'
    local response
    response=$(make_request "POST" "/v0.9/scu_breakdown" "$request_data" "200")
    
    # Validate fullResponse field exists
    if ! echo "$response" | jq -e '.fullResponse' >/dev/null 2>&1; then
        log_error "SCU breakdown response missing 'fullResponse' field"
        log_error "Response was: $response"
        return 1
    fi
    
    # Validate effective_scu is not zero
    local effective_scu
    effective_scu=$(echo "$response" | jq -r '.effective_scu // 0')
    if (( $(echo "$effective_scu == 0" | bc -l) )); then
        log_error "SCU breakdown returned zero effective_scu"
        return 1
    fi
    
    return 0
}

test_sf_curve_params() {
    local response
    response=$(make_request "GET" "/v1/sf_curve_params?workload_type=general" "" "200")
    
    # Validate numeric parameters
    if ! echo "$response" | jq -e '.k | type == "number"' >/dev/null 2>&1; then
        log_error "SF curve params missing numeric 'k' parameter"
        return 1
    fi
    
    if ! echo "$response" | jq -e '.C | type == "number"' >/dev/null 2>&1; then
        log_error "SF curve params missing numeric 'C' parameter"
        return 1
    fi
    
    if ! echo "$response" | jq -e '.baseline | type == "number"' >/dev/null 2>&1; then
        log_error "SF curve params missing numeric 'baseline' parameter"
        return 1
    fi
    
    if ! echo "$response" | jq -e '.fullResponse' >/dev/null 2>&1; then
        log_error "SF curve params missing 'fullResponse' field"
        return 1
    fi
    
    return 0
}

test_wem_coefficients() {
    local response
    response=$(make_request "GET" "/v1/wem_coefficients?domain=general" "" "200")
    
    # Validate WEM coefficients are ≤ 1
    local ie ae me oe
    ie=$(echo "$response" | jq -r '.coefficients.IE // 0')
    ae=$(echo "$response" | jq -r '.coefficients.AE // 0')
    me=$(echo "$response" | jq -r '.coefficients.ME // 0')
    oe=$(echo "$response" | jq -r '.coefficients.OE // 0')
    
    if (( $(echo "$ie > 1" | bc -l) )); then
        log_error "WEM coefficient IE ($ie) exceeds bound of 1.0"
        return 1
    fi
    
    if (( $(echo "$ae > 1" | bc -l) )); then
        log_error "WEM coefficient AE ($ae) exceeds bound of 1.0"
        return 1
    fi
    
    if (( $(echo "$me > 1" | bc -l) )); then
        log_error "WEM coefficient ME ($me) exceeds bound of 1.0"
        return 1
    fi
    
    if (( $(echo "$oe > 1" | bc -l) )); then
        log_error "WEM coefficient OE ($oe) exceeds bound of 1.0"
        return 1
    fi
    
    return 0
}

test_price_index_ci_mode() {
    # Test price-index endpoint with CI_MODE stubs
    local response
    response=$(make_request "GET" "/v1/price-index?domain=general" "" "200")
    
    # Validate provider structure
    if ! echo "$response" | jq -e '.providers' >/dev/null 2>&1; then
        log_error "Price index response missing 'providers' field"
        return 1
    fi
    
    # In CI mode, should have deterministic data
    if ! echo "$response" | jq -e '.providers.aws' >/dev/null 2>&1; then
        log_error "Price index response missing AWS provider"
        return 1
    fi
    
    # Verify CI mode flag
    local ci_mode
    ci_mode=$(echo "$response" | jq -r '.ci_mode // false')
    if [[ "$ci_mode" != "true" ]]; then
        log_error "Price index not in CI mode (ci_mode: $ci_mode)"
        return 1
    fi
    
    return 0
}

test_openapi_schema() {
    local response
    response=$(make_request "GET" "/openapi.json" "" "200")
    
    # Validate OpenAPI schema structure
    if ! echo "$response" | jq -e '.openapi' >/dev/null 2>&1; then
        log_error "OpenAPI schema missing 'openapi' field"
        return 1
    fi
    
    if ! echo "$response" | jq -e '.info.title' >/dev/null 2>&1; then
        log_error "OpenAPI schema missing 'info.title' field"
        return 1
    fi
    
    return 0
}

test_metrics_endpoint() {
    local response
    response=$(make_request "GET" "/metrics" "" "200")
    
    # Validate metrics format (should contain counter metrics)
    if ! echo "$response" | grep -q "wem_coefficient_requests_total"; then
        log_error "Metrics endpoint missing 'wem_coefficient_requests_total'"
        return 1
    fi
    
    if ! echo "$response" | grep -q "api_requests_total"; then
        log_error "Metrics endpoint missing 'api_requests_total'"
        return 1
    fi
    
    return 0
}

test_contract_validation() {
    # Test all endpoints respond within reasonable time (< 150ms P95)
    local start_time end_time duration
    
    start_time=$(date +%s%3N)
    make_request "GET" "/health" "" "200" >/dev/null
    end_time=$(date +%s%3N)
    duration=$((end_time - start_time))
    
    if (( duration > 150 )); then
        log_error "Health endpoint exceeded 150ms P95 target: ${duration}ms"
        return 1
    fi
    
    return 0
}

test_server_startup() {
    # Test that our specific server starts without import errors
    log_info "Testing server startup with uvicorn on our specific app"
    
    # Start server in background
    cd "$PROJECT_DIR"
    UVICORN_LOG_LEVEL=warning \
    FEATURE_FLAGS=flags/ci.json \
    DB_URL=sqlite:///./local.db \
    python3 -m uvicorn src.api.app:app --port $SERVER_PORT --timeout-keep-alive 5 &
    
    SERVER_PID=$!
    
    # Wait for server to start
    local attempts=0
    local max_attempts=20
    
    while (( attempts < max_attempts )); do
        if curl -s "$SERVER_URL/health" >/dev/null 2>&1; then
            # Verify it's our specific app by checking the response format
            local health_response
            health_response=$(curl -s "$SERVER_URL/health")
            if echo "$health_response" | jq -e '.ok' >/dev/null 2>&1; then
                log_success "Our server started successfully (PID: $SERVER_PID)"
                return 0
            fi
        fi
        
        if ! kill -0 $SERVER_PID 2>/dev/null; then
            log_error "Server process died during startup"
            return 1
        fi
        
        sleep 0.5
        attempts=$((attempts + 1))
    done
    
    log_error "Server failed to start within $(($max_attempts * 0.5)) seconds"
    return 1
}

generate_baseline_json() {
    local status="$1"
    local end_time=$(date +%s%3N)
    local duration=$((end_time - START_TIME))
    
    # Join test results array
    local tests_json=$(IFS=','; echo "${TEST_RESULTS[*]}")
    
    cat > "$BASELINE_JSON" << EOF
{
  "status": "$status",
  "total_tests": $TOTAL_TESTS,
  "passed": $PASSED_TESTS,
  "failed": $FAILED_TESTS,
  "duration_ms": $duration,
  "timestamp": "$(date -Iseconds)",
  "server_port": $SERVER_PORT,
  "api_version": "2.1.0-skeptic",
  "tests": [$tests_json]
}
EOF
    
    log_info "Generated baseline.json with $TOTAL_TESTS tests ($PASSED_TESTS passed, $FAILED_TESTS failed)"
}

# Main execution
main() {
    log_info "Starting SCU Explorer Skeptic Gate Baseline Verification"
    log_info "Project directory: $PROJECT_DIR"
    log_info "Server URL: $SERVER_URL"
    
    # Ensure we're in the right directory
    cd "$PROJECT_DIR"
    
    # Check dependencies
    if ! command -v curl &> /dev/null; then
        log_error "curl is required but not installed"
        exit 1
    fi
    
    if ! command -v jq &> /dev/null; then
        log_error "jq is required but not installed"  
        exit 1
    fi
    
    if ! command -v bc &> /dev/null; then
        log_error "bc is required but not installed"
        exit 1
    fi
    
    # Run all tests
    run_test "server_startup" test_server_startup
    run_test "health_check" test_health_check  
    run_test "scu_breakdown" test_scu_breakdown
    run_test "sf_curve_params" test_sf_curve_params
    run_test "wem_coefficients" test_wem_coefficients
    run_test "price_index_ci_mode" test_price_index_ci_mode
    run_test "openapi_schema" test_openapi_schema
    run_test "metrics_endpoint" test_metrics_endpoint
    run_test "contract_validation" test_contract_validation
    
    # Generate final report
    if (( FAILED_TESTS > 0 )); then
        generate_baseline_json "fail"
        log_error "Baseline verification FAILED: $FAILED_TESTS/$TOTAL_TESTS tests failed"
        exit 1
    else
        generate_baseline_json "pass"
        log_success "Baseline verification PASSED: $PASSED_TESTS/$TOTAL_TESTS tests passed"
        echo "PASS"
        exit 0
    fi
}

# Run main function
main "$@"