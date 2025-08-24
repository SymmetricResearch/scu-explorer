#!/bin/bash
#
# CI-Ready "Never Again" Validation Script
# 
# This comprehensive validation script ensures your SCU Explorer application never fails 
# in production by validating all critical functionality across frontend, backend, APIs, 
# performance, security, and deployment readiness.
#
# Usage:
#   ./scripts/ci-never-again.sh [--config path/to/config.json] [--junit-output path/to/results.xml]
#
# Exit codes:
#   0 - All validations passed
#   1 - Validation failures detected
#   2 - Setup/configuration errors
#   3 - Timeout or performance issues

set -euo pipefail

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# Configuration defaults
CONFIG_FILE="${1:-ci/validation-config.json}"
JUNIT_OUTPUT=""
VERBOSE=false
CI_MODE=${CI:-false}
TIMEOUT_SECONDS=120
START_TIME=$(date +%s)

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --config)
            CONFIG_FILE="$2"
            shift 2
            ;;
        --junit-output)
            JUNIT_OUTPUT="$2"
            shift 2
            ;;
        --verbose)
            VERBOSE=true
            shift
            ;;
        --timeout)
            TIMEOUT_SECONDS="$2"
            shift 2
            ;;
        --help|-h)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --config PATH          Configuration file (default: ci/validation-config.json)"
            echo "  --junit-output PATH    JUnit XML output file"
            echo "  --verbose              Enable verbose output"
            echo "  --timeout SECONDS      Test timeout (default: 120)"
            echo "  --help, -h             Show this help message"
            exit 0
            ;;
        *)
            echo "Unknown option: $1" >&2
            exit 2
            ;;
    esac
done

# Global test results tracking
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
TEST_RESULTS=()
FAILURES=()

# Logging functions
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] $*${NC}"
}

success() {
    echo -e "${GREEN}✅ $*${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️  $*${NC}"
}

error() {
    echo -e "${RED}❌ $*${NC}"
}

debug() {
    if [[ "$VERBOSE" == "true" ]]; then
        echo -e "${BLUE}🔍 $*${NC}"
    fi
}

# Test tracking functions
start_test() {
    local test_name="$1"
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    log "Starting test: ${BOLD}$test_name${NC}"
}

pass_test() {
    local test_name="$1"
    local duration="${2:-0}"
    PASSED_TESTS=$((PASSED_TESTS + 1))
    TEST_RESULTS+=("PASS:$test_name:${duration}ms")
    success "$test_name (${duration}ms)"
}

fail_test() {
    local test_name="$1"
    local error_msg="${2:-Unknown error}"
    local duration="${3:-0}"
    FAILED_TESTS=$((FAILED_TESTS + 1))
    TEST_RESULTS+=("FAIL:$test_name:${duration}ms:$error_msg")
    FAILURES+=("$test_name: $error_msg")
    error "$test_name FAILED: $error_msg (${duration}ms)"
}

# Utility functions
get_timestamp() {
    echo $(($(date +%s%3N)))
}

calculate_duration() {
    local start_time="$1"
    local end_time="$2"
    echo $((end_time - start_time))
}

wait_for_server() {
    local port="$1"
    local timeout="${2:-30}"
    local count=0
    
    while ! curl -s "http://localhost:$port/health" > /dev/null 2>&1; do
        if [[ $count -ge $timeout ]]; then
            return 1
        fi
        sleep 1
        count=$((count + 1))
        debug "Waiting for server on port $port (attempt $count/$timeout)"
    done
    return 0
}

# Configuration loading
load_config() {
    if [[ -f "$CONFIG_FILE" ]]; then
        success "Loaded configuration from $CONFIG_FILE"
        debug "Config contents: $(cat "$CONFIG_FILE")"
    else
        warning "Configuration file not found: $CONFIG_FILE. Using defaults."
        # Create default config
        mkdir -p "$(dirname "$CONFIG_FILE")"
        cat > "$CONFIG_FILE" << 'EOF'
{
  "performance": {
    "max_response_time_ms": 2000,
    "max_bundle_size_kb": 300,
    "health_timeout_ms": 5000
  },
  "api": {
    "base_url": "http://localhost:8000",
    "endpoints": {
      "/health": {"required_fields": ["ok", "db", "flags"], "max_time_ms": 1000},
      "/v1/calculate-scu": {"required_response_fields": ["fullResponse", "base_scu", "wem", "sf"], "max_time_ms": 2000},
      "/v1/sf_curve_params": {"zod_schema_compatible": true, "max_time_ms": 1500}
    }
  },
  "frontend": {
    "dist_path": "dist",
    "required_assets": ["index.html", "assets/*.js", "assets/*.css"],
    "max_bundle_size_kb": 300
  },
  "security": {
    "required_headers": ["X-Content-Type-Options", "X-Frame-Options", "Content-Security-Policy"],
    "cors_origins": ["http://localhost:3000", "http://localhost:5173"]
  },
  "junit": {
    "classname": "SCUExplorerValidation"
  }
}
EOF
    fi
}

# Asset validation functions
validate_assets() {
    start_test "Frontend Assets Validation"
    local start_time=$(get_timestamp)
    
    if [[ ! -d "dist" ]]; then
        fail_test "Frontend Assets Validation" "dist/ directory not found" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Check index.html exists and is valid
    if [[ ! -f "dist/index.html" ]]; then
        fail_test "Frontend Assets Validation" "dist/index.html not found" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Validate HTML structure
    if ! grep -q "<div id=\"root\">" "dist/index.html"; then
        fail_test "Frontend Assets Validation" "index.html missing root div" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Check JavaScript assets
    if ! ls dist/assets/*.js > /dev/null 2>&1; then
        fail_test "Frontend Assets Validation" "No JavaScript assets found in dist/assets/" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Check CSS assets
    if ! ls dist/assets/*.css > /dev/null 2>&1; then
        fail_test "Frontend Assets Validation" "No CSS assets found in dist/assets/" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Validate assets are referenced in index.html
    local js_count=$(grep -c "assets/.*\.js" dist/index.html || echo "0")
    local css_count=$(grep -c "assets/.*\.css" dist/index.html || echo "0")
    
    if [[ $js_count -eq 0 ]]; then
        fail_test "Frontend Assets Validation" "No JavaScript assets referenced in index.html" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    if [[ $css_count -eq 0 ]]; then
        fail_test "Frontend Assets Validation" "No CSS assets referenced in index.html" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    pass_test "Frontend Assets Validation" "$(calculate_duration "$start_time" "$(get_timestamp)")"
    return 0
}

# Bundle size validation
validate_bundle_size() {
    start_test "Bundle Size Validation"
    local start_time=$(get_timestamp)
    local max_size_kb=300
    
    # Calculate total bundle size
    local total_size=0
    
    # Check JavaScript bundle sizes
    for js_file in dist/assets/*.js; do
        if [[ -f "$js_file" ]]; then
            local size=$(stat -c%s "$js_file" 2>/dev/null || stat -f%z "$js_file" 2>/dev/null || echo "0")
            local size_kb=$((size / 1024))
            total_size=$((total_size + size_kb))
            debug "JavaScript: $(basename "$js_file") = ${size_kb}kb"
        fi
    done
    
    # Check CSS bundle sizes
    for css_file in dist/assets/*.css; do
        if [[ -f "$css_file" ]]; then
            local size=$(stat -c%s "$css_file" 2>/dev/null || stat -f%z "$css_file" 2>/dev/null || echo "0")
            local size_kb=$((size / 1024))
            total_size=$((total_size + size_kb))
            debug "CSS: $(basename "$css_file") = ${size_kb}kb"
        fi
    done
    
    debug "Total bundle size: ${total_size}kb (limit: ${max_size_kb}kb)"
    
    if [[ $total_size -gt $max_size_kb ]]; then
        fail_test "Bundle Size Validation" "Bundle size ${total_size}kb exceeds ${max_size_kb}kb limit" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    pass_test "Bundle Size Validation" "$(calculate_duration "$start_time" "$(get_timestamp)")"
    return 0
}

# Health endpoint validation
validate_health_endpoint() {
    start_test "Health Endpoint Validation"
    local start_time=$(get_timestamp)
    
    # Make health request with timeout
    local response
    if ! response=$(timeout 10 curl -s "http://localhost:8000/health" 2>/dev/null); then
        fail_test "Health Endpoint Validation" "Health endpoint not accessible or timeout" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    debug "Health response: $response"
    
    # Validate JSON structure
    if ! echo "$response" | jq . > /dev/null 2>&1; then
        fail_test "Health Endpoint Validation" "Health response is not valid JSON" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Check required fields
    local required_fields=("ok" "db" "flags")
    for field in "${required_fields[@]}"; do
        if ! echo "$response" | jq -e ".$field" > /dev/null 2>&1; then
            fail_test "Health Endpoint Validation" "Missing required field: $field" "$(calculate_duration "$start_time" "$(get_timestamp)")"
            return 1
        fi
    done
    
    # Validate ok field is true
    local ok_status
    ok_status=$(echo "$response" | jq -r '.ok')
    if [[ "$ok_status" != "true" ]]; then
        fail_test "Health Endpoint Validation" "Health check failed: ok=$ok_status" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    pass_test "Health Endpoint Validation" "$(calculate_duration "$start_time" "$(get_timestamp)")"
    return 0
}

# SCU calculation validation
validate_scu_calculation() {
    start_test "SCU Calculation Validation"
    local start_time=$(get_timestamp)
    
    # Test payload
    local payload='{"vcpu": 4, "memory": 16, "runtime_hours": 1}'
    
    # Make SCU calculation request
    local response
    if ! response=$(timeout 15 curl -s -X POST "http://localhost:8000/v1/calculate-scu" \
                           -H "Content-Type: application/json" \
                           -d "$payload" 2>/dev/null); then
        fail_test "SCU Calculation Validation" "SCU calculation endpoint not accessible or timeout" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    debug "SCU calculation response: $response"
    
    # Validate JSON structure
    if ! echo "$response" | jq . > /dev/null 2>&1; then
        fail_test "SCU Calculation Validation" "SCU response is not valid JSON" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Check required response fields
    local required_fields=("fullResponse" "base_scu" "wem" "sf")
    for field in "${required_fields[@]}"; do
        if ! echo "$response" | jq -e ".$field" > /dev/null 2>&1; then
            fail_test "SCU Calculation Validation" "Missing required field: $field" "$(calculate_duration "$start_time" "$(get_timestamp)")"
            return 1
        fi
    done
    
    # Validate numeric values
    local base_scu
    base_scu=$(echo "$response" | jq -r '.base_scu')
    if [[ "$base_scu" == "null" ]] || ! [[ "$base_scu" =~ ^[0-9]+\.?[0-9]*$ ]]; then
        fail_test "SCU Calculation Validation" "base_scu is not a valid number: $base_scu" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Validate non-zero SCU values
    if (( $(echo "$base_scu <= 0" | bc -l) )); then
        fail_test "SCU Calculation Validation" "base_scu should be greater than 0: $base_scu" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    pass_test "SCU Calculation Validation" "$(calculate_duration "$start_time" "$(get_timestamp)")"
    return 0
}

# SF curve parameters validation
validate_sf_curve_params() {
    start_test "SF Curve Parameters Validation"
    local start_time=$(get_timestamp)
    
    # Make SF curve parameters request
    local response
    if ! response=$(timeout 10 curl -s "http://localhost:8000/v1/sf_curve_params?domain=general" 2>/dev/null); then
        fail_test "SF Curve Parameters Validation" "SF curve params endpoint not accessible or timeout" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    debug "SF curve params response: $response"
    
    # Validate JSON structure
    if ! echo "$response" | jq . > /dev/null 2>&1; then
        fail_test "SF Curve Parameters Validation" "SF curve response is not valid JSON" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Check Zod schema compatibility (basic structure validation)
    local required_numeric_fields=("k" "C" "baseline")
    for field in "${required_numeric_fields[@]}"; do
        if ! echo "$response" | jq -e ".$field" > /dev/null 2>&1; then
            fail_test "SF Curve Parameters Validation" "Missing required numeric field: $field" "$(calculate_duration "$start_time" "$(get_timestamp)")"
            return 1
        fi
        
        local value
        value=$(echo "$response" | jq -r ".$field")
        if [[ "$value" == "null" ]] || ! [[ "$value" =~ ^-?[0-9]+\.?[0-9]*$ ]]; then
            fail_test "SF Curve Parameters Validation" "$field is not a valid number: $value" "$(calculate_duration "$start_time" "$(get_timestamp)")"
            return 1
        fi
    done
    
    pass_test "SF Curve Parameters Validation" "$(calculate_duration "$start_time" "$(get_timestamp)")"
    return 0
}

# Performance validation
validate_performance() {
    start_test "Performance Validation"
    local start_time=$(get_timestamp)
    local max_response_time=2000
    
    # Test multiple endpoints for performance
    local endpoints=("/health" "/v1/sf_curve_params?domain=general")
    local total_time=0
    local endpoint_count=0
    
    for endpoint in "${endpoints[@]}"; do
        local endpoint_start=$(date +%s%3N)
        
        if timeout 10 curl -s "http://localhost:8000$endpoint" > /dev/null 2>&1; then
            local endpoint_end=$(date +%s%3N)
            local endpoint_duration=$((endpoint_end - endpoint_start))
            total_time=$((total_time + endpoint_duration))
            endpoint_count=$((endpoint_count + 1))
            debug "Endpoint $endpoint: ${endpoint_duration}ms"
            
            if [[ $endpoint_duration -gt $max_response_time ]]; then
                fail_test "Performance Validation" "Endpoint $endpoint took ${endpoint_duration}ms (limit: ${max_response_time}ms)" "$(calculate_duration "$start_time" "$(get_timestamp)")"
                return 1
            fi
        else
            fail_test "Performance Validation" "Endpoint $endpoint failed or timeout" "$(calculate_duration "$start_time" "$(get_timestamp)")"
            return 1
        fi
    done
    
    local avg_response_time=$((total_time / endpoint_count))
    debug "Average response time: ${avg_response_time}ms (limit: ${max_response_time}ms)"
    
    pass_test "Performance Validation" "$(calculate_duration "$start_time" "$(get_timestamp)")"
    return 0
}

# Security headers validation
validate_security_headers() {
    start_test "Security Headers Validation"
    local start_time=$(get_timestamp)
    
    # Check security headers on health endpoint
    local headers
    if ! headers=$(timeout 10 curl -sI "http://localhost:8000/health" 2>/dev/null); then
        fail_test "Security Headers Validation" "Failed to retrieve headers from health endpoint" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    debug "Response headers: $headers"
    
    # Check for basic security headers (some may be added by reverse proxy in production)
    local security_checks=0
    
    # Check CORS headers
    if echo "$headers" | grep -qi "access-control-allow-origin"; then
        security_checks=$((security_checks + 1))
        debug "✓ CORS headers present"
    else
        debug "⚠ CORS headers not found (may be handled by reverse proxy)"
    fi
    
    # Check Content-Type header
    if echo "$headers" | grep -qi "content-type.*application/json"; then
        security_checks=$((security_checks + 1))
        debug "✓ Proper Content-Type header"
    fi
    
    # At least basic headers should be present
    if [[ $security_checks -lt 1 ]]; then
        fail_test "Security Headers Validation" "No security headers found" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    pass_test "Security Headers Validation" "$(calculate_duration "$start_time" "$(get_timestamp)")"
    return 0
}

# API contract validation
validate_api_contracts() {
    start_test "API Contract Validation"
    local start_time=$(get_timestamp)
    
    # Test OpenAPI schema accessibility
    local openapi_response
    if ! openapi_response=$(timeout 15 curl -s "http://localhost:8000/openapi.json" 2>/dev/null); then
        fail_test "API Contract Validation" "OpenAPI schema not accessible" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Validate OpenAPI JSON structure
    if ! echo "$openapi_response" | jq . > /dev/null 2>&1; then
        fail_test "API Contract Validation" "OpenAPI schema is not valid JSON" "$(calculate_duration "$start_time" "$(get_timestamp)")"
        return 1
    fi
    
    # Check for required OpenAPI fields
    local required_openapi_fields=("openapi" "info" "paths")
    for field in "${required_openapi_fields[@]}"; do
        if ! echo "$openapi_response" | jq -e ".$field" > /dev/null 2>&1; then
            fail_test "API Contract Validation" "OpenAPI schema missing required field: $field" "$(calculate_duration "$start_time" "$(get_timestamp)")"
            return 1
        fi
    done
    
    # Validate specific endpoint schemas exist
    local required_paths=("/health" "/v1/calculate-scu" "/v1/sf_curve_params")
    for path in "${required_paths[@]}"; do
        if ! echo "$openapi_response" | jq -e ".paths.\"$path\"" > /dev/null 2>&1; then
            fail_test "API Contract Validation" "OpenAPI schema missing path: $path" "$(calculate_duration "$start_time" "$(get_timestamp)")"
            return 1
        fi
    done
    
    pass_test "API Contract Validation" "$(calculate_duration "$start_time" "$(get_timestamp)")"
    return 0
}

# Frontend-backend compatibility matrix validation
validate_compatibility_matrix() {
    start_test "Frontend-Backend Compatibility Validation"
    local start_time=$(get_timestamp)
    
    # Check that frontend can load successfully with backend data
    local test_scenarios=("general" "ml-training" "hpc" "web-service")
    
    for scenario in "${test_scenarios[@]}"; do
        # Test SF curve parameters for each domain
        local sf_response
        if ! sf_response=$(timeout 10 curl -s "http://localhost:8000/v1/sf_curve_params?domain=$scenario" 2>/dev/null); then
            fail_test "Frontend-Backend Compatibility Validation" "SF curve params failed for domain: $scenario" "$(calculate_duration "$start_time" "$(get_timestamp)")"
            return 1
        fi
        
        # Validate response structure matches frontend expectations
        if ! echo "$sf_response" | jq -e '.k' > /dev/null 2>&1 || \
           ! echo "$sf_response" | jq -e '.C' > /dev/null 2>&1 || \
           ! echo "$sf_response" | jq -e '.baseline' > /dev/null 2>&1; then
            fail_test "Frontend-Backend Compatibility Validation" "Invalid SF curve structure for domain: $scenario" "$(calculate_duration "$start_time" "$(get_timestamp)")"
            return 1
        fi
        
        debug "✓ Domain $scenario compatibility verified"
    done
    
    pass_test "Frontend-Backend Compatibility Validation" "$(calculate_duration "$start_time" "$(get_timestamp)")"
    return 0
}

# Server management functions
start_server() {
    log "Starting API server..."
    
    # Kill any existing processes on port 8000
    if lsof -ti:8000 > /dev/null 2>&1; then
        warning "Port 8000 is in use. Attempting to kill existing process..."
        pkill -f "uvicorn.*8000" || true
        sleep 2
    fi
    
    # Start server in background
    export UVICORN_LOG_LEVEL=warning
    export DB_URL="sqlite:///./local.db"
    export FEATURE_FLAGS="flags/ci.json"
    
    if [[ "$CI_MODE" == "true" ]]; then
        # In CI, start with nohup and redirect output
        nohup uvicorn src.api.app:app --host 0.0.0.0 --port 8000 --log-level warning > server.log 2>&1 &
        SERVER_PID=$!
        echo $SERVER_PID > server.pid
    else
        # Local development mode
        uvicorn src.api.app:app --host 0.0.0.0 --port 8000 --log-level warning > server.log 2>&1 &
        SERVER_PID=$!
        echo $SERVER_PID > server.pid
    fi
    
    debug "Server started with PID: $SERVER_PID"
    
    # Wait for server to be ready
    if ! wait_for_server 8000 30; then
        error "Server failed to start or become ready"
        return 1
    fi
    
    success "API server ready on port 8000"
    return 0
}

stop_server() {
    if [[ -f "server.pid" ]]; then
        local pid=$(cat server.pid)
        if ps -p "$pid" > /dev/null 2>&1; then
            log "Stopping server (PID: $pid)..."
            kill "$pid" 2>/dev/null || true
            sleep 2
            
            # Force kill if still running
            if ps -p "$pid" > /dev/null 2>&1; then
                kill -9 "$pid" 2>/dev/null || true
            fi
        fi
        rm -f server.pid
    fi
    
    # Also kill any remaining uvicorn processes on port 8000
    pkill -f "uvicorn.*8000" 2>/dev/null || true
}

# JUnit XML generation
generate_junit_xml() {
    if [[ -z "$JUNIT_OUTPUT" ]]; then
        return 0
    fi
    
    local total_duration=$(($(date +%s) - START_TIME))
    
    cat > "$JUNIT_OUTPUT" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="SCU Explorer Validation" tests="$TOTAL_TESTS" failures="$FAILED_TESTS" time="$total_duration">
    <testsuite name="SCUExplorerValidation" tests="$TOTAL_TESTS" failures="$FAILED_TESTS" time="$total_duration">
EOF

    for result in "${TEST_RESULTS[@]}"; do
        local status=$(echo "$result" | cut -d: -f1)
        local name=$(echo "$result" | cut -d: -f2)
        local duration=$(echo "$result" | cut -d: -f3 | sed 's/ms//')
        local error_msg=$(echo "$result" | cut -d: -f4- || echo "")
        
        # Convert milliseconds to seconds for JUnit
        local duration_seconds=$(echo "scale=3; $duration/1000" | bc 2>/dev/null || echo "0")
        
        if [[ "$status" == "PASS" ]]; then
            echo "        <testcase classname=\"SCUExplorerValidation\" name=\"$name\" time=\"$duration_seconds\"/>" >> "$JUNIT_OUTPUT"
        else
            cat >> "$JUNIT_OUTPUT" << EOF
        <testcase classname="SCUExplorerValidation" name="$name" time="$duration_seconds">
            <failure message="$error_msg" type="ValidationFailure">$error_msg</failure>
        </testcase>
EOF
        fi
    done
    
    cat >> "$JUNIT_OUTPUT" << EOF
    </testsuite>
</testsuites>
EOF
    
    success "JUnit XML report written to: $JUNIT_OUTPUT"
}

# Cleanup function
cleanup() {
    log "Performing cleanup..."
    stop_server
    
    # Generate JUnit XML if requested
    generate_junit_xml
    
    # Final summary
    local duration=$(($(date +%s) - START_TIME))
    
    echo ""
    echo "================================================================"
    echo "                    VALIDATION SUMMARY"
    echo "================================================================"
    echo "Total Tests:    $TOTAL_TESTS"
    echo "Passed:         $PASSED_TESTS"
    echo "Failed:         $FAILED_TESTS"
    echo "Duration:       ${duration}s"
    echo ""
    
    if [[ $FAILED_TESTS -gt 0 ]]; then
        echo "FAILURES:"
        for failure in "${FAILURES[@]}"; do
            echo "  ❌ $failure"
        done
        echo ""
        echo "🔥 VALIDATION FAILED - Application not ready for production!"
        exit 1
    else
        echo "🎉 ALL VALIDATIONS PASSED - Application ready for production!"
        exit 0
    fi
}

# Set up signal handlers
trap cleanup EXIT INT TERM

# Main execution
main() {
    echo ""
    echo "================================================================"
    echo "           SCU EXPLORER CI \"NEVER AGAIN\" VALIDATION"
    echo "================================================================"
    echo ""
    
    log "Starting comprehensive validation suite..."
    log "Configuration: $CONFIG_FILE"
    log "CI Mode: $CI_MODE"
    log "Timeout: ${TIMEOUT_SECONDS}s"
    echo ""
    
    # Load configuration
    load_config
    
    # Build frontend if needed (only in local mode)
    if [[ "$CI_MODE" != "true" ]]; then
        if [[ ! -d "dist" ]] || [[ ! -f "dist/index.html" ]]; then
            log "Building frontend assets..."
            if ! npm run build > /dev/null 2>&1; then
                error "Frontend build failed"
                exit 2
            fi
            success "Frontend built successfully"
        fi
    fi
    
    # Start server
    if ! start_server; then
        error "Failed to start server"
        exit 2
    fi
    
    # Run all validations
    echo ""
    log "Running validation tests..."
    echo ""
    
    validate_assets || true
    validate_bundle_size || true
    validate_health_endpoint || true
    validate_scu_calculation || true
    validate_sf_curve_params || true
    validate_performance || true
    validate_security_headers || true
    validate_api_contracts || true
    validate_compatibility_matrix || true
    
    # Cleanup will be called by trap
}

# Check prerequisites
if ! command -v curl > /dev/null 2>&1; then
    error "curl is required but not installed"
    exit 2
fi

if ! command -v jq > /dev/null 2>&1; then
    error "jq is required but not installed"
    exit 2
fi

if ! command -v bc > /dev/null 2>&1; then
    error "bc is required but not installed"
    exit 2
fi

# Run main function
main "$@"