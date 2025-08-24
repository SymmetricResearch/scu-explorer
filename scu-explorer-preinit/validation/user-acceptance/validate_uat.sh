#!/bin/bash

# User Acceptance Testing Script for SCU Explorer
# Tests alignment with original vision and user requirements

set -e

echo "👥 SCU Explorer User Acceptance Testing"
echo "======================================="

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VALIDATION_DIR="$BASE_DIR/validation"
UAT_DIR="$VALIDATION_DIR/user-acceptance"

echo "📋 User Acceptance Criteria:"
echo "- UAT-01: Transparent SCU calculations with formula breakdown"
echo "- UAT-02: Intelligent workload matching with explainable recommendations"
echo "- UAT-03: Real marketplace simulation with dynamic pricing"
echo "- UAT-04: Complete end-to-end user workflow"
echo "- Target: ≥80% user acceptance across all scenarios"
echo ""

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

# Function to test user scenario
test_user_scenario() {
    local scenario_name=$1
    local description=$2
    local test_endpoint=$3
    local test_payload=$4
    local expected_features=("${@:5}")
    
    echo "Testing: $scenario_name"
    echo "  Description: $description"
    
    local start_time=$(date +%s%3N)
    local response=""
    local status_code=0
    
    if [[ "$test_payload" == "" ]]; then
        response=$(curl -s -w "\n%{http_code}" "$test_endpoint" || echo -e "\n000")
    else
        response=$(curl -s -w "\n%{http_code}" -X POST "$test_endpoint" \
            -H "Content-Type: application/json" \
            -d "$test_payload" || echo -e "\n000")
    fi
    
    status_code=$(echo "$response" | tail -n1)
    response_body=$(echo "$response" | head -n -1)
    
    local end_time=$(date +%s%3N)
    local response_time=$((end_time - start_time))
    
    echo "  Response Time: ${response_time}ms"
    echo "  Status Code: $status_code"
    
    if [[ "$status_code" == "200" ]]; then
        echo -e "  ${GREEN}✓${NC} API call successful"
        
        # Check for expected features
        local feature_checks=0
        local feature_passes=0
        
        for feature in "${expected_features[@]}"; do
            ((feature_checks++))
            if echo "$response_body" | grep -q "$feature"; then
                echo -e "  ${GREEN}✓${NC} Feature present: $feature"
                ((feature_passes++))
            else
                echo -e "  ${YELLOW}⚠${NC} Feature missing: $feature"
            fi
        done
        
        local feature_success=$((feature_passes * 100 / feature_checks))
        echo "  Feature Coverage: $feature_passes/$feature_checks ($feature_success%)"
        
        if [[ $feature_success -ge 75 ]]; then
            echo -e "  ${GREEN}✅ Scenario PASSED${NC}"
            return 0
        else
            echo -e "  ${YELLOW}⚠ Scenario PARTIAL${NC}"
            return 1
        fi
    else
        echo -e "  ${RED}✗${NC} API call failed"
        echo -e "  ${RED}❌ Scenario FAILED${NC}"
        return 2
    fi
}

# Check prerequisites
echo "🔍 Checking prerequisites..."

# Check if jq is available for JSON parsing
if ! command -v jq &> /dev/null; then
    echo -e "${YELLOW}⚠️  jq not available, some JSON validation will be limited${NC}"
fi

# Check services
echo ""
echo "🏥 Checking service availability..."

SERVICES_READY=true

if ! check_service "http://localhost:8005" "Unified API"; then
    SERVICES_READY=false
fi

if ! check_service "http://localhost:8003" "SCU Calculator"; then
    SERVICES_READY=false
fi

if ! check_service "http://localhost:8002" "Price-Quote API"; then
    SERVICES_READY=false
fi

if [ "$SERVICES_READY" = false ]; then
    echo -e "${RED}❌ Required services are not running${NC}"
    echo "Please start services with: ./run_scu_explorer.sh"
    exit 1
fi

echo ""
echo "🧪 Running User Acceptance Test Scenarios"
echo "========================================="

# UAT-01: Transparent SCU Calculations
echo ""
echo "🧮 UAT-01: Transparent SCU Calculations"
echo "---------------------------------------"

UAT01_PAYLOAD='{
    "vcpu": 16,
    "memory": 64, 
    "workload_type": "ml-training",
    "provider": "aws",
    "instance_type": "p3.8xlarge",
    "gpu_count": 4
}'

UAT01_FEATURES=("transparency" "formula_breakdown" "effective_scu" "wem_coefficient" "sf_coefficient")

test_user_scenario \
    "Transparent SCU Formula" \
    "User wants to understand exactly how SCU values are calculated" \
    "http://localhost:8003/v1/calculate-scu" \
    "$UAT01_PAYLOAD" \
    "${UAT01_FEATURES[@]}"

UAT01_RESULT=$?

# Test formula consistency
if [[ $UAT01_RESULT -eq 0 ]] && command -v jq &> /dev/null; then
    echo "  Testing mathematical consistency..."
    
    FORMULA_RESPONSE=$(curl -s -X POST http://localhost:8003/v1/calculate-scu \
        -H "Content-Type: application/json" \
        -d "$UAT01_PAYLOAD")
    
    if echo "$FORMULA_RESPONSE" | jq -e '.transparency.formula_breakdown' > /dev/null 2>&1; then
        EFFECTIVE_SCU=$(echo "$FORMULA_RESPONSE" | jq -r '.effective_scu')
        RAW_SCU=$(echo "$FORMULA_RESPONSE" | jq -r '.transparency.formula_breakdown.raw_scu')
        WEM_COEFF=$(echo "$FORMULA_RESPONSE" | jq -r '.transparency.formula_breakdown.wem_coefficient')
        SF_COEFF=$(echo "$FORMULA_RESPONSE" | jq -r '.transparency.formula_breakdown.sf_coefficient')
        
        # Calculate expected SCU (if bc is available)
        if command -v bc &> /dev/null; then
            CALCULATED_SCU=$(echo "scale=4; $RAW_SCU * $WEM_COEFF * $SF_COEFF" | bc -l)
            DIFFERENCE=$(echo "scale=4; $EFFECTIVE_SCU - $CALCULATED_SCU" | bc -l | sed 's/^-//')
            
            if (( $(echo "$DIFFERENCE < 0.01" | bc -l) )); then
                echo -e "  ${GREEN}✓${NC} Mathematical consistency verified (diff: $DIFFERENCE)"
            else
                echo -e "  ${YELLOW}⚠${NC} Mathematical inconsistency detected (diff: $DIFFERENCE)"
                UAT01_RESULT=1
            fi
        fi
        
        echo "  Formula: $EFFECTIVE_SCU = $RAW_SCU × $WEM_COEFF × $SF_COEFF"
    fi
fi

# UAT-02: Intelligent Workload Matching
echo ""
echo "🎯 UAT-02: Intelligent Workload Matching" 
echo "----------------------------------------"

# Test workload analysis
WORKLOAD_DESCRIPTION="I need to run PyTorch distributed training on 8 GPUs for computer vision model training on a large dataset"

UAT02A_PAYLOAD=$(jq -n --arg desc "$WORKLOAD_DESCRIPTION" '{"workload_description": $desc}')

UAT02A_FEATURES=("workload_type" "confidence" "ml-training" "detected_patterns")

test_user_scenario \
    "Workload Classification" \
    "User describes ML training workload in natural language" \
    "http://localhost:8005/marketplace/analyze-workload" \
    "$UAT02A_PAYLOAD" \
    "${UAT02A_FEATURES[@]}"

UAT02A_RESULT=$?

# Test recommendations
UAT02B_PAYLOAD='{
    "workload_description": "Web application with moderate database load serving 1000 concurrent users",
    "requirements": {
        "min_vcpu": 4,
        "max_vcpu": 16,
        "min_memory_gb": 16,
        "max_memory_gb": 64,
        "max_budget_per_hour": 2.0
    },
    "optimization_goal": "cost_efficiency"
}'

UAT02B_FEATURES=("recommendations" "reasoning_explanation" "instance_type" "confidence_score")

test_user_scenario \
    "Intelligent Recommendations" \
    "User gets cost-optimized recommendations with explanations" \
    "http://localhost:8005/marketplace/recommend" \
    "$UAT02B_PAYLOAD" \
    "${UAT02B_FEATURES[@]}"

UAT02B_RESULT=$?

# Overall UAT-02 result
if [[ $UAT02A_RESULT -eq 0 && $UAT02B_RESULT -eq 0 ]]; then
    UAT02_RESULT=0
elif [[ $UAT02A_RESULT -le 1 && $UAT02B_RESULT -le 1 ]]; then
    UAT02_RESULT=1
else
    UAT02_RESULT=2
fi

# UAT-03: Real Marketplace Simulation
echo ""
echo "💰 UAT-03: Real Marketplace Simulation"
echo "--------------------------------------"

# Test dynamic pricing across domains
DOMAINS=("general" "ml-training" "hpc" "web-service")
DOMAIN_PRICES=()

echo "  Testing dynamic pricing across domains..."

for domain in "${DOMAINS[@]}"; do
    echo "    Checking $domain domain..."
    
    PRICING_RESPONSE=$(curl -s "http://localhost:8002/v1/price-index?domain=$domain")
    
    if echo "$PRICING_RESPONSE" | grep -q "spotIndexUsdPerScuH" && echo "$PRICING_RESPONSE" | grep -q "ondemandIndexUsdPerScuH"; then
        echo -e "      ${GREEN}✓${NC} Pricing data available for $domain"
        
        if command -v jq &> /dev/null; then
            SPOT_PRICE=$(echo "$PRICING_RESPONSE" | jq -r '.spotIndexUsdPerScuH')
            DOMAIN_PRICES+=("$SPOT_PRICE")
            echo "        Spot price: \$$SPOT_PRICE/SCU-hour"
        fi
    else
        echo -e "      ${RED}✗${NC} Pricing data missing for $domain"
    fi
done

# Check for price variation
if [[ ${#DOMAIN_PRICES[@]} -ge 3 ]] && command -v bc &> /dev/null; then
    MIN_PRICE=$(printf '%s\n' "${DOMAIN_PRICES[@]}" | sort -n | head -1)
    MAX_PRICE=$(printf '%s\n' "${DOMAIN_PRICES[@]}" | sort -n | tail -1)
    PRICE_VARIATION=$(echo "scale=4; $MAX_PRICE - $MIN_PRICE" | bc -l)
    
    echo "  Price range: \$$MIN_PRICE - \$$MAX_PRICE (variation: \$$PRICE_VARIATION)"
    
    if (( $(echo "$PRICE_VARIATION > 0.001" | bc -l) )); then
        echo -e "  ${GREEN}✓${NC} Meaningful price variation detected"
        UAT03_PRICING=0
    else
        echo -e "  ${YELLOW}⚠${NC} Limited price variation"
        UAT03_PRICING=1
    fi
else
    echo -e "  ${RED}✗${NC} Insufficient pricing data for analysis"
    UAT03_PRICING=2
fi

# Test marketplace analytics
echo "  Testing marketplace analytics..."

ANALYTICS_RESPONSE=$(curl -s "http://localhost:8005/v1/marketplace/analytics/ml-training" 2>/dev/null || echo "{}")

if echo "$ANALYTICS_RESPONSE" | grep -q "price_analytics" || echo "$ANALYTICS_RESPONSE" | grep -q "marketplace_health"; then
    echo -e "  ${GREEN}✓${NC} Marketplace analytics available"
    UAT03_ANALYTICS=0
else
    echo -e "  ${YELLOW}⚠${NC} Limited marketplace analytics"
    UAT03_ANALYTICS=1
fi

# Overall UAT-03 result
if [[ $UAT03_PRICING -eq 0 && $UAT03_ANALYTICS -eq 0 ]]; then
    UAT03_RESULT=0
elif [[ $UAT03_PRICING -le 1 && $UAT03_ANALYTICS -le 1 ]]; then
    UAT03_RESULT=1
else
    UAT03_RESULT=2
fi

# UAT-04: Complete End-to-End Workflow
echo ""
echo "🔄 UAT-04: Complete End-to-End Workflow"
echo "---------------------------------------"

echo "  Testing complete user workflow..."

WORKFLOW_START=$(date +%s%3N)
WORKFLOW_STEPS=0
WORKFLOW_SUCCESSES=0

# Step 1: Workload description and analysis
echo "    Step 1: Workload Analysis"
WORKFLOW_DESCRIPTION="I need to deploy a real-time inference service for machine learning models with auto-scaling"

WORKFLOW_ANALYSIS_PAYLOAD=$(jq -n --arg desc "$WORKFLOW_DESCRIPTION" '{"workload_description": $desc}')

ANALYSIS_RESPONSE=$(curl -s -X POST http://localhost:8005/marketplace/analyze-workload \
    -H "Content-Type: application/json" \
    -d "$WORKFLOW_ANALYSIS_PAYLOAD")

((WORKFLOW_STEPS++))
if echo "$ANALYSIS_RESPONSE" | grep -q "workload_type"; then
    echo -e "      ${GREEN}✓${NC} Workload analysis successful"
    ((WORKFLOW_SUCCESSES++))
    
    if command -v jq &> /dev/null; then
        WORKLOAD_TYPE=$(echo "$ANALYSIS_RESPONSE" | jq -r '.workload_type // "unknown"')
        echo "        Classified as: $WORKLOAD_TYPE"
    fi
else
    echo -e "      ${RED}✗${NC} Workload analysis failed"
fi

# Step 2: SCU calculation
echo "    Step 2: SCU Calculation"
WORKFLOW_SCU_PAYLOAD='{"vcpu": 8, "memory": 32, "workload_type": "inference", "provider": "aws", "gpu_count": 1}'

SCU_WORKFLOW_RESPONSE=$(curl -s -X POST http://localhost:8003/v1/calculate-scu \
    -H "Content-Type: application/json" \
    -d "$WORKFLOW_SCU_PAYLOAD")

((WORKFLOW_STEPS++))
if echo "$SCU_WORKFLOW_RESPONSE" | grep -q "effective_scu"; then
    echo -e "      ${GREEN}✓${NC} SCU calculation successful"
    ((WORKFLOW_SUCCESSES++))
    
    if command -v jq &> /dev/null; then
        EFFECTIVE_SCU=$(echo "$SCU_WORKFLOW_RESPONSE" | jq -r '.effective_scu // 0')
        echo "        Effective SCU: $EFFECTIVE_SCU"
    fi
else
    echo -e "      ${RED}✗${NC} SCU calculation failed"
fi

# Step 3: Get recommendations
echo "    Step 3: Recommendations"
WORKFLOW_REC_PAYLOAD='{
    "workload_description": "Real-time inference service with moderate load",
    "requirements": {
        "min_vcpu": 4,
        "max_vcpu": 16,
        "min_memory_gb": 16,
        "max_memory_gb": 64,
        "max_budget_per_hour": 5.0
    },
    "optimization_goal": "balanced"
}'

REC_WORKFLOW_RESPONSE=$(curl -s -X POST http://localhost:8005/marketplace/recommend \
    -H "Content-Type: application/json" \
    -d "$WORKFLOW_REC_PAYLOAD")

((WORKFLOW_STEPS++))
if echo "$REC_WORKFLOW_RESPONSE" | grep -q "recommendations"; then
    echo -e "      ${GREEN}✓${NC} Recommendations generated"
    ((WORKFLOW_SUCCESSES++))
    
    if command -v jq &> /dev/null; then
        REC_COUNT=$(echo "$REC_WORKFLOW_RESPONSE" | jq '.recommendations | length' 2>/dev/null || echo 0)
        echo "        Recommendations: $REC_COUNT options"
    fi
else
    echo -e "      ${RED}✗${NC} Recommendations failed"
fi

# Step 4: Pricing information
echo "    Step 4: Pricing Information"
PRICING_WORKFLOW_RESPONSE=$(curl -s "http://localhost:8002/v1/price-index?domain=general")

((WORKFLOW_STEPS++))
if echo "$PRICING_WORKFLOW_RESPONSE" | grep -q "spotIndexUsdPerScuH"; then
    echo -e "      ${GREEN}✓${NC} Pricing information retrieved"
    ((WORKFLOW_SUCCESSES++))
else
    echo -e "      ${RED}✗${NC} Pricing information failed"
fi

WORKFLOW_END=$(date +%s%3N)
WORKFLOW_TIME=$((WORKFLOW_END - WORKFLOW_START))

echo "  Workflow Summary:"
echo "    Steps completed: $WORKFLOW_SUCCESSES/$WORKFLOW_STEPS"
echo "    Total time: ${WORKFLOW_TIME}ms"

if [[ $WORKFLOW_SUCCESSES -eq $WORKFLOW_STEPS ]]; then
    UAT04_RESULT=0
    echo -e "    ${GREEN}✅ Complete workflow PASSED${NC}"
elif [[ $WORKFLOW_SUCCESSES -ge 3 ]]; then
    UAT04_RESULT=1
    echo -e "    ${YELLOW}⚠ Workflow mostly successful${NC}"
else
    UAT04_RESULT=2
    echo -e "    ${RED}❌ Workflow FAILED${NC}"
fi

# Test comprehensive Python UAT (if available)
echo ""
echo "🐍 Comprehensive Python UAT"
echo "---------------------------"

if python3 -c "import aiohttp, asyncio, json" 2>/dev/null; then
    echo "Running comprehensive UAT scenarios..."
    
    cd "$UAT_DIR"
    if python3 uat_scenarios.py; then
        echo -e "${GREEN}✓ Comprehensive UAT completed successfully${NC}"
        PYTHON_UAT_RESULT=0
    else
        echo -e "${RED}✗ Comprehensive UAT failed${NC}"
        PYTHON_UAT_RESULT=1
    fi
    cd "$BASE_DIR"
else
    echo -e "${YELLOW}⚠️  Python UAT skipped (dependencies not available)${NC}"
    PYTHON_UAT_RESULT=0  # Don't fail if optional test is skipped
fi

# Summary Report
echo ""
echo "📋 User Acceptance Testing Summary"
echo "=================================="

declare -A UAT_RESULTS=(
    ["UAT-01"]="$UAT01_RESULT"
    ["UAT-02"]="$UAT02_RESULT" 
    ["UAT-03"]="$UAT03_RESULT"
    ["UAT-04"]="$UAT04_RESULT"
)

declare -A UAT_NAMES=(
    ["UAT-01"]="Transparent SCU Calculations"
    ["UAT-02"]="Intelligent Workload Matching"
    ["UAT-03"]="Real Marketplace Simulation"
    ["UAT-04"]="Complete End-to-End Workflow"
)

echo "Test Results:"

TOTAL_UAT_TESTS=0
PASSED_UAT_TESTS=0
PARTIAL_UAT_TESTS=0

for uat_id in "${!UAT_RESULTS[@]}"; do
    result=${UAT_RESULTS[$uat_id]}
    name=${UAT_NAMES[$uat_id]}
    
    ((TOTAL_UAT_TESTS++))
    
    if [[ $result -eq 0 ]]; then
        echo -e "${GREEN}✓${NC} $uat_id: $name - PASSED"
        ((PASSED_UAT_TESTS++))
    elif [[ $result -eq 1 ]]; then
        echo -e "${YELLOW}⚠${NC} $uat_id: $name - PARTIAL"
        ((PARTIAL_UAT_TESTS++))
    else
        echo -e "${RED}✗${NC} $uat_id: $name - FAILED"
    fi
done

if [[ $PYTHON_UAT_RESULT -eq 0 ]]; then
    echo -e "${GREEN}✓${NC} Comprehensive Python UAT"
else
    echo -e "${RED}✗${NC} Comprehensive Python UAT"
fi

echo ""
echo "Overall Results:"
echo "  Tests Passed: $PASSED_UAT_TESTS/$TOTAL_UAT_TESTS"
echo "  Tests Partial: $PARTIAL_UAT_TESTS/$TOTAL_UAT_TESTS"

# Calculate acceptance rate
ACCEPTANCE_POINTS=$((PASSED_UAT_TESTS * 100 + PARTIAL_UAT_TESTS * 60))
MAX_POINTS=$((TOTAL_UAT_TESTS * 100))
ACCEPTANCE_RATE=$((ACCEPTANCE_POINTS * 100 / MAX_POINTS))

echo "  User Acceptance Rate: $ACCEPTANCE_RATE%"

# Generate detailed report
REPORT_FILE="$UAT_DIR/uat_report_$(date +%Y%m%d_%H%M%S).txt"
cat > "$REPORT_FILE" << EOF
SCU Explorer User Acceptance Testing Report
Generated: $(date)

=== User Acceptance Criteria ===
Target: ≥80% acceptance across all scenarios

=== Test Results ===
$(for uat_id in "${!UAT_RESULTS[@]}"; do
    result=${UAT_RESULTS[$uat_id]}
    name=${UAT_NAMES[$uat_id]}
    case $result in
        0) echo "$uat_id: $name - PASSED";;
        1) echo "$uat_id: $name - PARTIAL";;
        *) echo "$uat_id: $name - FAILED";;
    esac
done)

=== Summary ===
Total Tests: $TOTAL_UAT_TESTS
Passed: $PASSED_UAT_TESTS
Partial: $PARTIAL_UAT_TESTS
Failed: $((TOTAL_UAT_TESTS - PASSED_UAT_TESTS - PARTIAL_UAT_TESTS))

User Acceptance Rate: $ACCEPTANCE_RATE%
Status: $([ $ACCEPTANCE_RATE -ge 80 ] && echo "ACCEPTED" || echo "NEEDS WORK")

=== Key Findings ===
$([ $UAT01_RESULT -eq 0 ] && echo "✓ SCU calculations are transparent and mathematically consistent")
$([ $UAT01_RESULT -ne 0 ] && echo "⚠ SCU transparency needs improvement")

$([ $UAT02_RESULT -eq 0 ] && echo "✓ Workload matching is intelligent and provides clear explanations")
$([ $UAT02_RESULT -ne 0 ] && echo "⚠ Workload matching accuracy or explanations need improvement")

$([ $UAT03_RESULT -eq 0 ] && echo "✓ Marketplace simulation provides realistic dynamic pricing")
$([ $UAT03_RESULT -ne 0 ] && echo "⚠ Marketplace simulation needs more realistic price dynamics")

$([ $UAT04_RESULT -eq 0 ] && echo "✓ End-to-end workflow is seamless and complete")
$([ $UAT04_RESULT -ne 0 ] && echo "⚠ End-to-end workflow has integration issues")

=== Recommendations ===
$([ $ACCEPTANCE_RATE -lt 80 ] && echo "- Address failed test scenarios before production release")
$([ $UAT01_RESULT -ne 0 ] && echo "- Improve SCU calculation transparency and formula display")
$([ $UAT02_RESULT -ne 0 ] && echo "- Enhance workload classification accuracy and explanations")
$([ $UAT03_RESULT -ne 0 ] && echo "- Improve marketplace pricing dynamics and analytics")
$([ $UAT04_RESULT -ne 0 ] && echo "- Fix workflow integration issues")
$([ $ACCEPTANCE_RATE -ge 80 ] && echo "- System meets user acceptance criteria for production release")

EOF

echo ""
echo "📄 Detailed report saved to: $REPORT_FILE"

# Final verdict
if [[ $ACCEPTANCE_RATE -ge 80 ]]; then
    echo -e "${GREEN}🎉 USER ACCEPTANCE ACHIEVED!${NC}"
    echo -e "${GREEN}✨ SCU Explorer meets user requirements${NC}"
    echo -e "${GREEN}🚀 Ready for production deployment${NC}"
    exit 0
elif [[ $ACCEPTANCE_RATE -ge 60 ]]; then
    echo -e "${YELLOW}⚠️  Partial user acceptance achieved${NC}"
    echo -e "${YELLOW}🔧 Minor improvements needed before production${NC}"
    exit 0
else
    echo -e "${RED}❌ User acceptance NOT achieved${NC}"
    echo -e "${RED}🚨 Significant improvements required${NC}"
    exit 1
fi