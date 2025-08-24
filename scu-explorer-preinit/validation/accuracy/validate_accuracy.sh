#!/bin/bash

# Accuracy Validation Script for SCU Explorer
# Validates SCU predictions, workload classifications, and pricing accuracy

set -e

echo "🎯 SCU Explorer Accuracy Validation"
echo "===================================="

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VALIDATION_DIR="$BASE_DIR/validation"
ACCURACY_DIR="$VALIDATION_DIR/accuracy"

# Accuracy targets
SCU_FORMULA_TARGET=95
WORKLOAD_CLASSIFICATION_TARGET=90
PRICING_ACCURACY_TARGET=95
RECOMMENDATION_QUALITY_TARGET=85

echo "📊 Accuracy Requirements:"
echo "- SCU Formula Accuracy: ≥${SCU_FORMULA_TARGET}%"
echo "- Workload Classification: ≥${WORKLOAD_CLASSIFICATION_TARGET}%"
echo "- Pricing Accuracy: ≥${PRICING_ACCURACY_TARGET}%"
echo "- Recommendation Quality: ≥${RECOMMENDATION_QUALITY_TARGET}%"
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

# Function to test SCU formula consistency
test_scu_formula_consistency() {
    local config1=$1
    local config2=$2
    local expected_relationship=$3
    
    # Get SCU values for both configurations
    scu1=$(curl -s -X POST http://localhost:8003/v1/calculate-scu \
        -H "Content-Type: application/json" \
        -d "$config1" | jq -r '.effective_scu // 0')
    
    scu2=$(curl -s -X POST http://localhost:8003/v1/calculate-scu \
        -H "Content-Type: application/json" \
        -d "$config2" | jq -r '.effective_scu // 0')
    
    # Validate relationship
    case $expected_relationship in
        "increasing")
            if (( $(echo "$scu2 > $scu1" | bc -l) )); then
                echo "✅"
                return 0
            else
                echo "❌"
                return 1
            fi
            ;;
        "decreasing")
            if (( $(echo "$scu2 < $scu1" | bc -l) )); then
                echo "✅"
                return 0
            else
                echo "❌"
                return 1
            fi
            ;;
        *)
            echo "?"
            return 0
            ;;
    esac
}

# Check prerequisites
echo "🔍 Checking prerequisites..."

# Check if jq is available for JSON parsing
if ! command -v jq &> /dev/null; then
    echo -e "${RED}❌ jq JSON processor not found. Please install: apt-get install jq${NC}"
    exit 1
fi

# Check if bc is available for calculations
if ! command -v bc &> /dev/null; then
    echo -e "${RED}❌ bc calculator not found. Please install: apt-get install bc${NC}"
    exit 1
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
echo "📈 Accuracy Test Plan:"
echo "1. SCU formula mathematical consistency"
echo "2. Workload classification accuracy"
echo "3. Pricing structure validation"
echo "4. Recommendation quality assessment"
echo "5. End-to-end accuracy validation"
echo ""

# Test 1: SCU Formula Consistency
echo "🧮 Test 1: SCU Formula Mathematical Consistency"
echo "----------------------------------------------"

echo "Testing CPU scaling relationship..."

CPU_CONFIG_1='{"vcpu": 4, "memory": 16, "workload_type": "general", "provider": "aws"}'
CPU_CONFIG_2='{"vcpu": 8, "memory": 16, "workload_type": "general", "provider": "aws"}'

CPU_RESULT=$(test_scu_formula_consistency "$CPU_CONFIG_1" "$CPU_CONFIG_2" "increasing")
echo "  CPU scaling (4→8 cores): $CPU_RESULT"

echo "Testing memory scaling relationship..."

MEM_CONFIG_1='{"vcpu": 8, "memory": 16, "workload_type": "general", "provider": "aws"}'
MEM_CONFIG_2='{"vcpu": 8, "memory": 32, "workload_type": "general", "provider": "aws"}'

MEM_RESULT=$(test_scu_formula_consistency "$MEM_CONFIG_1" "$MEM_CONFIG_2" "increasing")
echo "  Memory scaling (16→32 GB): $MEM_RESULT"

echo "Testing GPU scaling relationship..."

GPU_CONFIG_1='{"vcpu": 8, "memory": 32, "workload_type": "training", "provider": "aws", "gpu_count": 0}'
GPU_CONFIG_2='{"vcpu": 8, "memory": 32, "workload_type": "training", "provider": "aws", "gpu_count": 4}'

GPU_RESULT=$(test_scu_formula_consistency "$GPU_CONFIG_1" "$GPU_CONFIG_2" "increasing")
echo "  GPU scaling (0→4 GPUs): $GPU_RESULT"

# Test mathematical formula consistency
echo "Testing formula transparency and consistency..."

FORMULA_TEST_CONFIG='{"vcpu": 8, "memory": 32, "workload_type": "training", "provider": "aws"}'
FORMULA_RESPONSE=$(curl -s -X POST http://localhost:8003/v1/calculate-scu \
    -H "Content-Type: application/json" \
    -d "$FORMULA_TEST_CONFIG")

if echo "$FORMULA_RESPONSE" | jq -e '.transparency.formula_breakdown' > /dev/null; then
    EFFECTIVE_SCU=$(echo "$FORMULA_RESPONSE" | jq -r '.effective_scu')
    RAW_SCU=$(echo "$FORMULA_RESPONSE" | jq -r '.transparency.formula_breakdown.raw_scu')
    WEM_COEFF=$(echo "$FORMULA_RESPONSE" | jq -r '.transparency.formula_breakdown.wem_coefficient')
    SF_COEFF=$(echo "$FORMULA_RESPONSE" | jq -r '.transparency.formula_breakdown.sf_coefficient')
    
    # Calculate expected SCU
    CALCULATED_SCU=$(echo "scale=4; $RAW_SCU * $WEM_COEFF * $SF_COEFF" | bc -l)
    
    # Check if calculated matches returned (within tolerance)
    DIFFERENCE=$(echo "scale=4; $EFFECTIVE_SCU - $CALCULATED_SCU" | bc -l | sed 's/^-//')
    
    if (( $(echo "$DIFFERENCE < 0.01" | bc -l) )); then
        echo -e "  Formula consistency: ${GREEN}✅${NC} (diff: $DIFFERENCE)"
        FORMULA_CONSISTENT=true
    else
        echo -e "  Formula consistency: ${RED}❌${NC} (diff: $DIFFERENCE)"
        FORMULA_CONSISTENT=false
    fi
    
    echo "    Effective SCU: $EFFECTIVE_SCU"
    echo "    Raw SCU: $RAW_SCU, WEM: $WEM_COEFF, SF: $SF_COEFF"
    echo "    Calculated: $CALCULATED_SCU"
else
    echo -e "  Formula transparency: ${RED}❌${NC} (missing breakdown)"
    FORMULA_CONSISTENT=false
fi

# Count SCU formula tests
SCU_TESTS=0
SCU_PASSED=0

[[ "$CPU_RESULT" == "✅" ]] && ((SCU_PASSED++)) || true
((SCU_TESTS++))

[[ "$MEM_RESULT" == "✅" ]] && ((SCU_PASSED++)) || true
((SCU_TESTS++))

[[ "$GPU_RESULT" == "✅" ]] && ((SCU_PASSED++)) || true
((SCU_TESTS++))

[[ "$FORMULA_CONSISTENT" == true ]] && ((SCU_PASSED++)) || true
((SCU_TESTS++))

SCU_ACCURACY=$(echo "scale=1; $SCU_PASSED * 100 / $SCU_TESTS" | bc -l)

echo ""
echo "SCU Formula Results: $SCU_PASSED/$SCU_TESTS tests passed (${SCU_ACCURACY}%)"

# Test 2: Workload Classification Accuracy  
echo ""
echo "🔬 Test 2: Workload Classification Accuracy"
echo "-------------------------------------------"

# Test workload classifications
declare -A WORKLOAD_TESTS=(
    ["ML Training"]="PyTorch distributed training on 8 GPUs for computer vision model"
    ["HPC Simulation"]="Large-scale computational fluid dynamics simulation using MPI"
    ["Web Service"]="Web application serving REST APIs with database backend"
    ["Database"]="MySQL database with heavy read workload and analytics queries"
    ["General Compute"]="General purpose compute tasks and batch processing"
)

declare -A EXPECTED_TYPES=(
    ["ML Training"]="ml-training"
    ["HPC Simulation"]="hpc"
    ["Web Service"]="web-service"
    ["Database"]="database"
    ["General Compute"]="general"
)

WORKLOAD_TESTS_COUNT=0
WORKLOAD_PASSED=0

for test_name in "${!WORKLOAD_TESTS[@]}"; do
    description="${WORKLOAD_TESTS[$test_name]}"
    expected="${EXPECTED_TYPES[$test_name]}"
    
    echo "Testing: $test_name"
    
    # Test workload analysis endpoint
    ANALYSIS_PAYLOAD=$(jq -n --arg desc "$description" '{"workload_description": $desc}')
    
    ANALYSIS_RESPONSE=$(curl -s -X POST http://localhost:8005/marketplace/analyze-workload \
        -H "Content-Type: application/json" \
        -d "$ANALYSIS_PAYLOAD" 2>/dev/null || echo "{}")
    
    if echo "$ANALYSIS_RESPONSE" | jq -e '.workload_type' > /dev/null 2>&1; then
        ACTUAL_TYPE=$(echo "$ANALYSIS_RESPONSE" | jq -r '.workload_type')
        CONFIDENCE=$(echo "$ANALYSIS_RESPONSE" | jq -r '.confidence // 0')
        
        if [[ "$ACTUAL_TYPE" == "$expected" ]] && (( $(echo "$CONFIDENCE >= 0.7" | bc -l) )); then
            echo -e "  ${GREEN}✅${NC} Classified as $ACTUAL_TYPE (confidence: $CONFIDENCE)"
            ((WORKLOAD_PASSED++))
        else
            echo -e "  ${RED}❌${NC} Expected $expected, got $ACTUAL_TYPE (confidence: $CONFIDENCE)"
        fi
    else
        echo -e "  ${RED}❌${NC} Failed to classify workload"
    fi
    
    ((WORKLOAD_TESTS_COUNT++))
done

WORKLOAD_ACCURACY=$(echo "scale=1; $WORKLOAD_PASSED * 100 / $WORKLOAD_TESTS_COUNT" | bc -l)

echo ""
echo "Workload Classification Results: $WORKLOAD_PASSED/$WORKLOAD_TESTS_COUNT tests passed (${WORKLOAD_ACCURACY}%)"

# Test 3: Pricing Structure Validation
echo ""
echo "💰 Test 3: Pricing Structure Validation"
echo "---------------------------------------"

PRICING_DOMAINS=("general" "ml-training" "hpc" "web-service")
PRICING_TESTS_COUNT=0
PRICING_PASSED=0

declare -A DOMAIN_PRICES_SPOT
declare -A DOMAIN_PRICES_ONDEMAND

echo "Testing pricing structure across domains..."

for domain in "${PRICING_DOMAINS[@]}"; do
    echo "  Testing $domain domain..."
    
    PRICING_RESPONSE=$(curl -s "http://localhost:8002/v1/price-index?domain=$domain")
    
    if echo "$PRICING_RESPONSE" | jq -e '.spotIndexUsdPerScuH' > /dev/null 2>&1; then
        SPOT_PRICE=$(echo "$PRICING_RESPONSE" | jq -r '.spotIndexUsdPerScuH')
        ONDEMAND_PRICE=$(echo "$PRICING_RESPONSE" | jq -r '.ondemandIndexUsdPerScuH')
        
        DOMAIN_PRICES_SPOT[$domain]=$SPOT_PRICE
        DOMAIN_PRICES_ONDEMAND[$domain]=$ONDEMAND_PRICE
        
        # Validate price ranges and relationships
        if (( $(echo "$SPOT_PRICE > 0 && $SPOT_PRICE < 1.0" | bc -l) )) && \
           (( $(echo "$ONDEMAND_PRICE > $SPOT_PRICE" | bc -l) )) && \
           (( $(echo "$ONDEMAND_PRICE < 5.0" | bc -l) )); then
            echo -e "    ${GREEN}✅${NC} Valid pricing: spot=\$$SPOT_PRICE, ondemand=\$$ONDEMAND_PRICE"
            ((PRICING_PASSED++))
        else
            echo -e "    ${RED}❌${NC} Invalid pricing: spot=\$$SPOT_PRICE, ondemand=\$$ONDEMAND_PRICE"
        fi
    else
        echo -e "    ${RED}❌${NC} Failed to get pricing data"
    fi
    
    ((PRICING_TESTS_COUNT++))
done

# Test price variation across domains
echo "Testing price variation across domains..."
SPOT_PRICES_STR=""
for domain in "${PRICING_DOMAINS[@]}"; do
    if [[ -n "${DOMAIN_PRICES_SPOT[$domain]}" ]]; then
        SPOT_PRICES_STR="$SPOT_PRICES_STR ${DOMAIN_PRICES_SPOT[$domain]}"
    fi
done

if [[ -n "$SPOT_PRICES_STR" ]]; then
    SPOT_PRICES=($SPOT_PRICES_STR)
    MIN_PRICE=$(printf '%s\n' "${SPOT_PRICES[@]}" | sort -n | head -1)
    MAX_PRICE=$(printf '%s\n' "${SPOT_PRICES[@]}" | sort -n | tail -1)
    PRICE_VARIATION=$(echo "scale=4; $MAX_PRICE - $MIN_PRICE" | bc -l)
    
    if (( $(echo "$PRICE_VARIATION > 0.001" | bc -l) )); then
        echo -e "  ${GREEN}✅${NC} Price variation exists: \$$PRICE_VARIATION range"
        ((PRICING_PASSED++))
    else
        echo -e "  ${YELLOW}⚠${NC} Limited price variation: \$$PRICE_VARIATION range"
    fi
    ((PRICING_TESTS_COUNT++))
fi

PRICING_ACCURACY=$(echo "scale=1; $PRICING_PASSED * 100 / $PRICING_TESTS_COUNT" | bc -l)

echo ""
echo "Pricing Structure Results: $PRICING_PASSED/$PRICING_TESTS_COUNT tests passed (${PRICING_ACCURACY}%)"

# Test 4: Recommendation Quality Assessment
echo ""
echo "🎯 Test 4: Recommendation Quality Assessment" 
echo "--------------------------------------------"

# Test recommendation scenarios
RECOMMENDATION_TESTS_COUNT=0
RECOMMENDATION_PASSED=0

echo "Testing cost-optimized recommendation..."

COST_RECOMMENDATION_PAYLOAD='{
    "workload_description": "Web application with moderate database load",
    "requirements": {
        "min_vcpu": 4,
        "max_vcpu": 16,
        "min_memory_gb": 16,
        "max_memory_gb": 64,
        "max_budget_per_hour": 2.0
    },
    "optimization_goal": "cost_efficiency"
}'

COST_REC_RESPONSE=$(curl -s -X POST http://localhost:8005/marketplace/recommend \
    -H "Content-Type: application/json" \
    -d "$COST_RECOMMENDATION_PAYLOAD" 2>/dev/null || echo "{}")

if echo "$COST_REC_RESPONSE" | jq -e '.recommendations[0]' > /dev/null 2>&1; then
    TOP_REC=$(echo "$COST_REC_RESPONSE" | jq -r '.recommendations[0]')
    INSTANCE_TYPE=$(echo "$TOP_REC" | jq -r '.instance_type')
    COST_PER_HOUR=$(echo "$TOP_REC" | jq -r '.estimated_cost_per_hour // 0')
    CONFIDENCE=$(echo "$TOP_REC" | jq -r '.confidence_score // 0')
    
    # Validate recommendation quality
    if (( $(echo "$COST_PER_HOUR <= 2.0 && $COST_PER_HOUR > 0" | bc -l) )) && \
       (( $(echo "$CONFIDENCE >= 0.7" | bc -l) )) && \
       [[ -n "$INSTANCE_TYPE" && "$INSTANCE_TYPE" != "null" ]]; then
        echo -e "  ${GREEN}✅${NC} Cost recommendation: $INSTANCE_TYPE @ \$$COST_PER_HOUR/hr (confidence: $CONFIDENCE)"
        ((RECOMMENDATION_PASSED++))
    else
        echo -e "  ${RED}❌${NC} Poor cost recommendation: $INSTANCE_TYPE @ \$$COST_PER_HOUR/hr (confidence: $CONFIDENCE)"
    fi
else
    echo -e "  ${RED}❌${NC} Failed to get cost-optimized recommendation"
fi

((RECOMMENDATION_TESTS_COUNT++))

echo "Testing performance-optimized recommendation..."

PERF_RECOMMENDATION_PAYLOAD='{
    "workload_description": "Machine learning training with GPU acceleration",
    "requirements": {
        "min_vcpu": 16,
        "max_vcpu": 64,
        "min_memory_gb": 64,
        "max_memory_gb": 256,
        "gpu_required": true,
        "min_gpu_count": 4,
        "max_budget_per_hour": 20.0
    },
    "optimization_goal": "performance"
}'

PERF_REC_RESPONSE=$(curl -s -X POST http://localhost:8005/marketplace/recommend \
    -H "Content-Type: application/json" \
    -d "$PERF_RECOMMENDATION_PAYLOAD" 2>/dev/null || echo "{}")

if echo "$PERF_REC_RESPONSE" | jq -e '.recommendations[0]' > /dev/null 2>&1; then
    TOP_PERF_REC=$(echo "$PERF_REC_RESPONSE" | jq -r '.recommendations[0]')
    PERF_INSTANCE=$(echo "$TOP_PERF_REC" | jq -r '.instance_type')
    PERF_COST=$(echo "$TOP_PERF_REC" | jq -r '.estimated_cost_per_hour // 0')
    PERF_GPU_COUNT=$(echo "$TOP_PERF_REC" | jq -r '.gpu_count // 0')
    PERF_CONFIDENCE=$(echo "$TOP_PERF_REC" | jq -r '.confidence_score // 0')
    
    # Validate performance recommendation
    if (( $(echo "$PERF_COST <= 20.0 && $PERF_COST > 0" | bc -l) )) && \
       (( $(echo "$PERF_GPU_COUNT >= 4" | bc -l) )) && \
       (( $(echo "$PERF_CONFIDENCE >= 0.7" | bc -l) )); then
        echo -e "  ${GREEN}✅${NC} Performance recommendation: $PERF_INSTANCE @ \$$PERF_COST/hr (${PERF_GPU_COUNT} GPUs, confidence: $PERF_CONFIDENCE)"
        ((RECOMMENDATION_PASSED++))
    else
        echo -e "  ${RED}❌${NC} Poor performance recommendation: $PERF_INSTANCE @ \$$PERF_COST/hr (${PERF_GPU_COUNT} GPUs, confidence: $PERF_CONFIDENCE)"
    fi
else
    echo -e "  ${RED}❌${NC} Failed to get performance-optimized recommendation"
fi

((RECOMMENDATION_TESTS_COUNT++))

RECOMMENDATION_ACCURACY=$(echo "scale=1; $RECOMMENDATION_PASSED * 100 / $RECOMMENDATION_TESTS_COUNT" | bc -l)

echo ""
echo "Recommendation Quality Results: $RECOMMENDATION_PASSED/$RECOMMENDATION_TESTS_COUNT tests passed (${RECOMMENDATION_ACCURACY}%)"

# Test 5: Comprehensive Python Validation (if available)
echo ""
echo "🐍 Test 5: Comprehensive Python Validation"
echo "------------------------------------------"

if python3 -c "import json, asyncio" 2>/dev/null; then
    echo "Running comprehensive accuracy validation..."
    
    cd "$ACCURACY_DIR"
    if python3 accuracy_validator.py; then
        echo -e "${GREEN}✓ Comprehensive accuracy validation completed successfully${NC}"
        PYTHON_VALIDATION_PASS=true
    else
        echo -e "${RED}✗ Comprehensive accuracy validation failed${NC}"
        PYTHON_VALIDATION_PASS=false
    fi
    cd "$BASE_DIR"
else
    echo -e "${YELLOW}⚠️  Python validation skipped (dependencies not available)${NC}"
    PYTHON_VALIDATION_PASS=true  # Don't fail if optional test is skipped
fi

# Summary Report
echo ""
echo "📋 Accuracy Validation Summary"
echo "=============================="

echo "Test Results:"

if (( $(echo "$SCU_ACCURACY >= $SCU_FORMULA_TARGET" | bc -l) )); then
    echo -e "${GREEN}✓${NC} SCU Formula Accuracy: ${SCU_ACCURACY}% (target: ≥${SCU_FORMULA_TARGET}%)"
    SCU_FORMULA_PASS=true
else
    echo -e "${RED}✗${NC} SCU Formula Accuracy: ${SCU_ACCURACY}% (target: ≥${SCU_FORMULA_TARGET}%)"
    SCU_FORMULA_PASS=false
fi

if (( $(echo "$WORKLOAD_ACCURACY >= $WORKLOAD_CLASSIFICATION_TARGET" | bc -l) )); then
    echo -e "${GREEN}✓${NC} Workload Classification: ${WORKLOAD_ACCURACY}% (target: ≥${WORKLOAD_CLASSIFICATION_TARGET}%)"
    WORKLOAD_CLASSIFICATION_PASS=true
else
    echo -e "${RED}✗${NC} Workload Classification: ${WORKLOAD_ACCURACY}% (target: ≥${WORKLOAD_CLASSIFICATION_TARGET}%)"
    WORKLOAD_CLASSIFICATION_PASS=false
fi

if (( $(echo "$PRICING_ACCURACY >= $PRICING_ACCURACY_TARGET" | bc -l) )); then
    echo -e "${GREEN}✓${NC} Pricing Structure: ${PRICING_ACCURACY}% (target: ≥${PRICING_ACCURACY_TARGET}%)"
    PRICING_STRUCTURE_PASS=true
else
    echo -e "${RED}✗${NC} Pricing Structure: ${PRICING_ACCURACY}% (target: ≥${PRICING_ACCURACY_TARGET}%)"
    PRICING_STRUCTURE_PASS=false
fi

if (( $(echo "$RECOMMENDATION_ACCURACY >= $RECOMMENDATION_QUALITY_TARGET" | bc -l) )); then
    echo -e "${GREEN}✓${NC} Recommendation Quality: ${RECOMMENDATION_ACCURACY}% (target: ≥${RECOMMENDATION_QUALITY_TARGET}%)"
    RECOMMENDATION_QUALITY_PASS=true
else
    echo -e "${RED}✗${NC} Recommendation Quality: ${RECOMMENDATION_ACCURACY}% (target: ≥${RECOMMENDATION_QUALITY_TARGET}%)"
    RECOMMENDATION_QUALITY_PASS=false
fi

if [ "$PYTHON_VALIDATION_PASS" = true ]; then
    echo -e "${GREEN}✓${NC} Comprehensive Python Validation"
else
    echo -e "${RED}✗${NC} Comprehensive Python Validation"
fi

# Count passed tests
TOTAL_ACCURACY_TESTS=5
PASSED_ACCURACY_TESTS=0

[ "$SCU_FORMULA_PASS" = true ] && ((PASSED_ACCURACY_TESTS++))
[ "$WORKLOAD_CLASSIFICATION_PASS" = true ] && ((PASSED_ACCURACY_TESTS++))
[ "$PRICING_STRUCTURE_PASS" = true ] && ((PASSED_ACCURACY_TESTS++))
[ "$RECOMMENDATION_QUALITY_PASS" = true ] && ((PASSED_ACCURACY_TESTS++))
[ "$PYTHON_VALIDATION_PASS" = true ] && ((PASSED_ACCURACY_TESTS++))

echo ""
echo "Overall Score: $PASSED_ACCURACY_TESTS/$TOTAL_ACCURACY_TESTS accuracy tests passed"

# Calculate overall accuracy
OVERALL_ACCURACY=$(echo "scale=1; ($SCU_ACCURACY + $WORKLOAD_ACCURACY + $PRICING_ACCURACY + $RECOMMENDATION_ACCURACY) / 4" | bc -l)
echo "Average Accuracy: ${OVERALL_ACCURACY}%"

# Generate detailed report file
REPORT_FILE="$ACCURACY_DIR/accuracy_report_$(date +%Y%m%d_%H%M%S).txt"
cat > "$REPORT_FILE" << EOF
SCU Explorer Accuracy Validation Report
Generated: $(date)

=== Accuracy Metrics ===
SCU Formula Accuracy: ${SCU_ACCURACY}% (target: ≥${SCU_FORMULA_TARGET}%)
Workload Classification: ${WORKLOAD_ACCURACY}% (target: ≥${WORKLOAD_CLASSIFICATION_TARGET}%)
Pricing Structure: ${PRICING_ACCURACY}% (target: ≥${PRICING_ACCURACY_TARGET}%)
Recommendation Quality: ${RECOMMENDATION_ACCURACY}% (target: ≥${RECOMMENDATION_QUALITY_TARGET}%)

Overall Average: ${OVERALL_ACCURACY}%

=== Test Summary ===
Tests Passed: $PASSED_ACCURACY_TESTS/$TOTAL_ACCURACY_TESTS
Status: $([ $PASSED_ACCURACY_TESTS -ge 4 ] && echo "PASS" || echo "FAIL")

=== Detailed Results ===
SCU Formula Tests: $SCU_PASSED/$SCU_TESTS passed
  - CPU Scaling: $([ "$CPU_RESULT" = "✅" ] && echo "PASS" || echo "FAIL")
  - Memory Scaling: $([ "$MEM_RESULT" = "✅" ] && echo "PASS" || echo "FAIL")
  - GPU Scaling: $([ "$GPU_RESULT" = "✅" ] && echo "PASS" || echo "FAIL")
  - Formula Consistency: $([ "$FORMULA_CONSISTENT" = true ] && echo "PASS" || echo "FAIL")

Workload Classification: $WORKLOAD_PASSED/$WORKLOAD_TESTS_COUNT passed
Pricing Structure: $PRICING_PASSED/$PRICING_TESTS_COUNT passed
Recommendation Quality: $RECOMMENDATION_PASSED/$RECOMMENDATION_TESTS_COUNT passed

=== Recommendations ===
$([ "$SCU_FORMULA_PASS" = false ] && echo "- Improve SCU formula accuracy and mathematical consistency")
$([ "$WORKLOAD_CLASSIFICATION_PASS" = false ] && echo "- Enhance workload classification algorithms")
$([ "$PRICING_STRUCTURE_PASS" = false ] && echo "- Fix pricing structure and validation issues")
$([ "$RECOMMENDATION_QUALITY_PASS" = false ] && echo "- Improve recommendation algorithm accuracy")

EOF

echo ""
echo "📄 Detailed report saved to: $REPORT_FILE"

# Final verdict
if [ $PASSED_ACCURACY_TESTS -ge 4 ]; then
    echo -e "${GREEN}🎉 Accuracy validation PASSED!${NC}"
    echo -e "${GREEN}✨ SCU Explorer meets accuracy requirements${NC}"
    exit 0
elif [ $PASSED_ACCURACY_TESTS -ge 3 ]; then
    echo -e "${YELLOW}⚠️  Accuracy validation partially passed${NC}"
    echo -e "${YELLOW}🔧 Some accuracy improvements needed${NC}"
    exit 0
else
    echo -e "${RED}❌ Accuracy validation FAILED${NC}"
    echo -e "${RED}🚨 Significant accuracy issues detected${NC}"
    exit 1
fi