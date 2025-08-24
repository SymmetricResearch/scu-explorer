#!/bin/bash
# Generate OpenAPI snapshot with hash verification
# Part of SCU Explorer v0.9.6-t1-demo comprehensive testing (D1)

set -euo pipefail

# Configuration
API_BASE_URL=${API_BASE_URL:-"http://localhost:8005"}
SNAPSHOT_FILE="tests/contracts/openapi_snapshot.json"
HASH_FILE="tests/contracts/openapi-hash.txt"
TIMEOUT=10

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "🔍 Generating OpenAPI snapshot for SCU Explorer v0.9.6-t1-demo"

# Check if API server is running
echo "⚡ Checking API server availability at ${API_BASE_URL}..."
if ! curl -s --max-time ${TIMEOUT} "${API_BASE_URL}/health" > /dev/null; then
    echo -e "${RED}❌ Error: API server not responding at ${API_BASE_URL}${NC}"
    echo "   Please ensure the server is running with: python3 unified_api_server.py"
    exit 1
fi

echo -e "${GREEN}✅ API server is responsive${NC}"

# Create directories if they don't exist
mkdir -p tests/contracts

# Fetch OpenAPI schema
echo "📥 Fetching OpenAPI schema from ${API_BASE_URL}/openapi.json..."
if ! curl -s --max-time ${TIMEOUT} "${API_BASE_URL}/openapi.json" > "${SNAPSHOT_FILE}.tmp"; then
    echo -e "${RED}❌ Error: Failed to fetch OpenAPI schema${NC}"
    exit 1
fi

# Validate JSON format
if ! python3 -m json.tool "${SNAPSHOT_FILE}.tmp" > /dev/null; then
    echo -e "${RED}❌ Error: Invalid JSON returned from OpenAPI endpoint${NC}"
    rm -f "${SNAPSHOT_FILE}.tmp"
    exit 1
fi

# Pretty-format the JSON
python3 -m json.tool "${SNAPSHOT_FILE}.tmp" > "${SNAPSHOT_FILE}"
rm "${SNAPSHOT_FILE}.tmp"

# Generate SHA-256 hash
echo "🔐 Generating SHA-256 hash for schema verification..."
SCHEMA_HASH=$(sha256sum "${SNAPSHOT_FILE}" | cut -d' ' -f1)
echo "${SCHEMA_HASH}" > "${HASH_FILE}"

# Display summary
echo -e "${GREEN}✅ OpenAPI snapshot generated successfully${NC}"
echo "📄 Snapshot file: ${SNAPSHOT_FILE}"
echo "🔐 Hash file: ${HASH_FILE}"
echo "📊 Schema hash: ${SCHEMA_HASH}"

# Validate required endpoints
echo "🔍 Validating required endpoints are present..."
REQUIRED_ENDPOINTS=(
    "/v0.9/effective_scu"
    "/v1/wem_coefficients"
    "/v1/sf_curve_params"
    "/v1/price-index"
    "/v1/recommendation"
    "/health"
    "/metrics"
)

MISSING_ENDPOINTS=()
for endpoint in "${REQUIRED_ENDPOINTS[@]}"; do
    if ! grep -q "\"${endpoint}\"" "${SNAPSHOT_FILE}"; then
        MISSING_ENDPOINTS+=("${endpoint}")
    fi
done

if [ ${#MISSING_ENDPOINTS[@]} -ne 0 ]; then
    echo -e "${YELLOW}⚠️  Warning: Some expected endpoints are missing:${NC}"
    for endpoint in "${MISSING_ENDPOINTS[@]}"; do
        echo "   - ${endpoint}"
    done
else
    echo -e "${GREEN}✅ All required endpoints are present${NC}"
fi

# Display schema statistics
echo "📊 Schema statistics:"
echo "   - OpenAPI version: $(grep -o '"openapi":"[^"]*"' "${SNAPSHOT_FILE}" | cut -d'"' -f4)"
echo "   - Total endpoints: $(grep -c '"/' "${SNAPSHOT_FILE}" || echo "0")"
echo "   - Schema components: $(grep -c '"#/components/' "${SNAPSHOT_FILE}" || echo "0")"

echo -e "${GREEN}🎯 OpenAPI snapshot generation complete!${NC}"
echo "   Use this snapshot for contract testing and schema regression detection."

# Return success code
exit 0