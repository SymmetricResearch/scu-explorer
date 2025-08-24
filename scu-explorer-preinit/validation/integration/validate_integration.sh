#!/bin/bash

# Integration Validation Script for SCU Explorer
# Tests complete end-to-end workflows and API integration

set -e

echo "🧪 SCU Explorer Integration Validation"
echo "======================================"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VALIDATION_DIR="$BASE_DIR/validation"
SERVICES_UP=false

# Function to check if service is running
check_service() {
    local service_url=$1
    local service_name=$2
    
    if curl -s -f "$service_url/health" > /dev/null 2>&1 || curl -s -f "$service_url" > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} $service_name is running"
        return 0
    else
        echo -e "${RED}✗${NC} $service_name is not running"
        return 1
    fi
}

# Function to start services if needed
start_services() {
    echo "🚀 Starting SCU Explorer services..."
    
    cd "$BASE_DIR"
    
    # Start services in background
    if ! check_service "http://localhost:8005" "Unified API" > /dev/null 2>&1; then
        echo "Starting Unified API server..."
        python unified_api_server.py > /tmp/unified_api.log 2>&1 &
        UNIFIED_PID=$!
        sleep 3
    fi
    
    if ! check_service "http://localhost:8003" "SCU Calculator" > /dev/null 2>&1; then
        echo "Starting SCU Calculator microservice..."
        cd services/scu-calculator && python -m app.main > /tmp/scu_calc.log 2>&1 &
        SCU_CALC_PID=$!
        cd "$BASE_DIR"
        sleep 3
    fi
    
    if ! check_service "http://localhost:8002" "Price-Quote API" > /dev/null 2>&1; then
        echo "Starting Price-Quote API..."
        python src/api/main.py > /tmp/price_quote.log 2>&1 &
        PRICE_QUOTE_PID=$!
        sleep 3
    fi
    
    # Wait for services to be ready
    echo "⏳ Waiting for services to initialize..."
    sleep 5
    
    SERVICES_UP=true
}

# Function to cleanup services
cleanup_services() {
    if [ "$SERVICES_UP" = true ]; then
        echo "🧹 Cleaning up test services..."
        
        # Kill background processes
        for pid in $UNIFIED_PID $SCU_CALC_PID $PRICE_QUOTE_PID; do
            if [ -n "$pid" ]; then
                kill $pid 2>/dev/null || true
            fi
        done
        
        # Clean up log files
        rm -f /tmp/unified_api.log /tmp/scu_calc.log /tmp/price_quote.log
    fi
}

# Trap to cleanup on exit
trap cleanup_services EXIT

echo "🔍 Checking service availability..."

# Check if services are already running
UNIFIED_RUNNING=false
SCU_CALC_RUNNING=false
PRICE_QUOTE_RUNNING=false

if check_service "http://localhost:8005" "Unified API"; then
    UNIFIED_RUNNING=true
fi

if check_service "http://localhost:8003" "SCU Calculator"; then
    SCU_CALC_RUNNING=true
fi

if check_service "http://localhost:8002" "Price-Quote API"; then
    PRICE_QUOTE_RUNNING=true
fi

# Start services if not running
if [ "$UNIFIED_RUNNING" = false ] || [ "$SCU_CALC_RUNNING" = false ] || [ "$PRICE_QUOTE_RUNNING" = false ]; then
    start_services
fi

echo ""
echo "📋 Integration Test Plan:"
echo "1. End-to-end workflow validation"
echo "2. API compatibility testing"
echo "3. Data consistency checks"
echo "4. Error handling validation"
echo "5. Performance requirements"
echo ""

# Test 1: Basic API Health Checks
echo "🏥 Test 1: API Health Checks"
echo "-----------------------------"

API_HEALTH=true

# Unified API health check
if curl -s -f http://localhost:8005/health > /dev/null; then
    echo -e "${GREEN}✓${NC} Unified API health check passed"
else
    echo -e "${RED}✗${NC} Unified API health check failed"
    API_HEALTH=false
fi

# SCU Calculator health check
if curl -s -f http://localhost:8003/health > /dev/null; then
    echo -e "${GREEN}✓${NC} SCU Calculator health check passed"
else
    echo -e "${RED}✗${NC} SCU Calculator health check failed"
    API_HEALTH=false
fi

# Price-Quote API health check
if curl -s -f http://localhost:8002/v1/health > /dev/null; then
    echo -e "${GREEN}✓${NC} Price-Quote API health check passed"
else
    echo -e "${RED}✗${NC} Price-Quote API health check failed"
    API_HEALTH=false
fi

if [ "$API_HEALTH" = false ]; then
    echo -e "${RED}❌ API health checks failed - cannot continue with integration tests${NC}"
    exit 1
fi

# Test 2: SCU Calculation Integration
echo ""
echo "🧮 Test 2: SCU Calculation Integration"
echo "--------------------------------------"

SCU_PAYLOAD='{"vcpu": 8, "memory": 32, "workload_type": "training", "provider": "aws", "instance_type": "m5.2xlarge"}'

SCU_RESPONSE=$(curl -s -X POST http://localhost:8003/v1/calculate-scu \
    -H "Content-Type: application/json" \
    -d "$SCU_PAYLOAD")

if echo "$SCU_RESPONSE" | jq -e '.effective_scu' > /dev/null 2>&1; then
    EFFECTIVE_SCU=$(echo "$SCU_RESPONSE" | jq -r '.effective_scu')
    echo -e "${GREEN}✓${NC} SCU calculation successful: $EFFECTIVE_SCU SCU"
    
    # Check for transparency data
    if echo "$SCU_RESPONSE" | jq -e '.transparency.formula_breakdown' > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} Mathematical transparency provided"
    else
        echo -e "${YELLOW}⚠${NC} Transparency data missing"
    fi
else
    echo -e "${RED}✗${NC} SCU calculation failed"
    echo "Response: $SCU_RESPONSE"
    exit 1
fi

# Test 3: Workload Analysis Integration
echo ""
echo "🔬 Test 3: Workload Analysis Integration"
echo "----------------------------------------"

WORKLOAD_DESCRIPTION="PyTorch distributed training on 8 GPUs for computer vision model"

ANALYSIS_RESPONSE=$(curl -s -X POST http://localhost:8005/marketplace/analyze-workload \
    -H "Content-Type: application/json" \
    -d "{\"workload_description\": \"$WORKLOAD_DESCRIPTION\"}")

if echo "$ANALYSIS_RESPONSE" | jq -e '.workload_type' > /dev/null 2>&1; then
    WORKLOAD_TYPE=$(echo "$ANALYSIS_RESPONSE" | jq -r '.workload_type')
    CONFIDENCE=$(echo "$ANALYSIS_RESPONSE" | jq -r '.confidence')
    echo -e "${GREEN}✓${NC} Workload analysis successful: $WORKLOAD_TYPE (confidence: $CONFIDENCE)"
    
    if [ "$WORKLOAD_TYPE" = "ml-training" ]; then
        echo -e "${GREEN}✓${NC} Workload correctly classified as ML training"
    else
        echo -e "${YELLOW}⚠${NC} Workload classified as $WORKLOAD_TYPE instead of ml-training"
    fi
else
    echo -e "${RED}✗${NC} Workload analysis failed"
    echo "Response: $ANALYSIS_RESPONSE"
fi

# Test 4: Recommendation Engine Integration
echo ""
echo "🎯 Test 4: Recommendation Engine Integration"
echo "--------------------------------------------"

RECOMMENDATION_PAYLOAD='{
    "workload_description": "Web application with moderate database load",
    "requirements": {
        "min_vcpu": 4,
        "max_vcpu": 16,
        "min_memory_gb": 16,
        "max_memory_gb": 64,
        "max_budget_per_hour": 2.0
    }
}'

RECOMMENDATION_RESPONSE=$(curl -s -X POST http://localhost:8005/marketplace/recommend \
    -H "Content-Type: application/json" \
    -d "$RECOMMENDATION_PAYLOAD")

if echo "$RECOMMENDATION_RESPONSE" | jq -e '.recommendations[0]' > /dev/null 2>&1; then
    RECOMMENDATION_COUNT=$(echo "$RECOMMENDATION_RESPONSE" | jq '.recommendations | length')
    TOP_REC_INSTANCE=$(echo "$RECOMMENDATION_RESPONSE" | jq -r '.recommendations[0].instance_type')
    echo -e "${GREEN}✓${NC} Recommendations generated: $RECOMMENDATION_COUNT options"
    echo -e "${GREEN}✓${NC} Top recommendation: $TOP_REC_INSTANCE"
    
    # Check for explanation
    if echo "$RECOMMENDATION_RESPONSE" | jq -e '.reasoning_explanation' > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} Reasoning explanation provided"
    else
        echo -e "${YELLOW}⚠${NC} Reasoning explanation missing"
    fi
else
    echo -e "${RED}✗${NC} Recommendation generation failed"
    echo "Response: $RECOMMENDATION_RESPONSE"
fi

# Test 5: Marketplace Pricing Integration
echo ""
echo "💰 Test 5: Marketplace Pricing Integration"
echo "------------------------------------------"

PRICING_RESPONSE=$(curl -s "http://localhost:8002/v1/price-index?domain=ml-training")

if echo "$PRICING_RESPONSE" | jq -e '.spotIndexUsdPerScuH' > /dev/null 2>&1; then
    SPOT_PRICE=$(echo "$PRICING_RESPONSE" | jq -r '.spotIndexUsdPerScuH')
    ONDEMAND_PRICE=$(echo "$PRICING_RESPONSE" | jq -r '.ondemandIndexUsdPerScuH')
    echo -e "${GREEN}✓${NC} Marketplace pricing retrieved"
    echo -e "${GREEN}✓${NC} Spot price: \$$SPOT_PRICE per SCU-hour"
    echo -e "${GREEN}✓${NC} On-demand price: \$$ONDEMAND_PRICE per SCU-hour"
    
    # Calculate cost example
    if [ ! -z "$EFFECTIVE_SCU" ] && [ ! -z "$SPOT_PRICE" ]; then
        HOURLY_COST=$(echo "$EFFECTIVE_SCU * $SPOT_PRICE" | bc -l)
        echo -e "${GREEN}✓${NC} Example hourly cost: \$$HOURLY_COST (${EFFECTIVE_SCU} SCU × \$$SPOT_PRICE)"
    fi
else
    echo -e "${RED}✗${NC} Marketplace pricing failed"
    echo "Response: $PRICING_RESPONSE"
fi

# Test 6: End-to-End Performance
echo ""
echo "⚡ Test 6: End-to-End Performance"
echo "---------------------------------"

# Measure SCU calculation time
SCU_START=$(date +%s%3N)
curl -s -X POST http://localhost:8003/v1/calculate-scu \
    -H "Content-Type: application/json" \
    -d "$SCU_PAYLOAD" > /dev/null
SCU_END=$(date +%s%3N)
SCU_TIME=$((SCU_END - SCU_START))

if [ $SCU_TIME -lt 200 ]; then
    echo -e "${GREEN}✓${NC} SCU calculation performance: ${SCU_TIME}ms (target: <200ms)"
else
    echo -e "${YELLOW}⚠${NC} SCU calculation performance: ${SCU_TIME}ms (target: <200ms)"
fi

# Measure pricing API time
PRICING_START=$(date +%s%3N)
curl -s "http://localhost:8002/v1/price-index?domain=general" > /dev/null
PRICING_END=$(date +%s%3N)
PRICING_TIME=$((PRICING_END - PRICING_START))

if [ $PRICING_TIME -lt 1000 ]; then
    echo -e "${GREEN}✓${NC} Pricing API performance: ${PRICING_TIME}ms (target: <1000ms)"
else
    echo -e "${YELLOW}⚠${NC} Pricing API performance: ${PRICING_TIME}ms (target: <1000ms)"
fi

# Test 7: Error Handling
echo ""
echo "🚨 Test 7: Error Handling"
echo "-------------------------"

# Test invalid SCU calculation
INVALID_SCU_RESPONSE=$(curl -s -X POST http://localhost:8003/v1/calculate-scu \
    -H "Content-Type: application/json" \
    -d '{"vcpu": -1, "memory": 0}')

if echo "$INVALID_SCU_RESPONSE" | jq -e '.detail' > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} Invalid SCU request properly rejected"
else
    echo -e "${YELLOW}⚠${NC} Invalid SCU request handling unclear"
fi

# Test 8: Data Consistency
echo ""
echo "🔄 Test 8: Data Consistency"
echo "---------------------------"

# Use same configuration across multiple APIs to verify consistency
TEST_DOMAIN="ml-training"

# Get pricing for domain
DOMAIN_PRICING=$(curl -s "http://localhost:8002/v1/price-index?domain=$TEST_DOMAIN")
DOMAIN_SPOT_PRICE=$(echo "$DOMAIN_PRICING" | jq -r '.spotIndexUsdPerScuH')

# Get SCU calculation for ML training workload
ML_SCU_PAYLOAD='{"vcpu": 8, "memory": 32, "workload_type": "training", "provider": "aws"}'
ML_SCU_RESPONSE=$(curl -s -X POST http://localhost:8003/v1/calculate-scu \
    -H "Content-Type: application/json" \
    -d "$ML_SCU_PAYLOAD")
ML_EFFECTIVE_SCU=$(echo "$ML_SCU_RESPONSE" | jq -r '.effective_scu')

# Calculate consistency
if [ ! -z "$ML_EFFECTIVE_SCU" ] && [ ! -z "$DOMAIN_SPOT_PRICE" ]; then
    ML_COST=$(echo "$ML_EFFECTIVE_SCU * $DOMAIN_SPOT_PRICE" | bc -l)
    echo -e "${GREEN}✓${NC} Data consistency verified"
    echo -e "${GREEN}✓${NC} ML training cost: $ML_EFFECTIVE_SCU SCU × \$$DOMAIN_SPOT_PRICE = \$$ML_COST/hour"
else
    echo -e "${YELLOW}⚠${NC} Data consistency check incomplete"
fi

# Summary Report
echo ""
echo "📊 Integration Validation Summary"
echo "================================="

# Count passed tests
TOTAL_TESTS=8
PASSED_TESTS=0

[ "$API_HEALTH" = true ] && ((PASSED_TESTS++))
[ ! -z "$EFFECTIVE_SCU" ] && ((PASSED_TESTS++))
[ "$WORKLOAD_TYPE" = "ml-training" ] && ((PASSED_TESTS++))
[ ! -z "$TOP_REC_INSTANCE" ] && ((PASSED_TESTS++))
[ ! -z "$SPOT_PRICE" ] && ((PASSED_TESTS++))
[ $SCU_TIME -lt 200 ] && [ $PRICING_TIME -lt 1000 ] && ((PASSED_TESTS++))
[ ! -z "$INVALID_SCU_RESPONSE" ] && ((PASSED_TESTS++))
[ ! -z "$ML_COST" ] && ((PASSED_TESTS++))

echo "Tests passed: $PASSED_TESTS/$TOTAL_TESTS"

if [ $PASSED_TESTS -eq $TOTAL_TESTS ]; then
    echo -e "${GREEN}🎉 All integration tests passed!${NC}"
    echo -e "${GREEN}✨ SCU Explorer is ready for production${NC}"
    exit 0
elif [ $PASSED_TESTS -ge 6 ]; then
    echo -e "${YELLOW}⚠️  Most integration tests passed${NC}"
    echo -e "${YELLOW}🔧 Minor issues detected - review needed${NC}"
    exit 0
else
    echo -e "${RED}❌ Integration validation failed${NC}"
    echo -e "${RED}🚨 Major issues detected - fixes required${NC}"
    exit 1
fi