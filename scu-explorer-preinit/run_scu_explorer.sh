#!/bin/bash

echo "🚀 SCU Explorer Quick Start Script"
echo "================================="
echo ""
echo "This script sets up the SCU Explorer with working API endpoints."
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}📋 Current Setup:${NC}"
echo "  - Frontend: http://localhost:8081 (static files from dist/)"
echo "  - Patch API: http://localhost:3004 (provides missing endpoints)"
echo "  - Main API: http://localhost:3001 (original server - has auth issues)"
echo ""

echo -e "${GREEN}✅ Services Running:${NC}"
echo "  - Static server on 8081: $(curl -s -o /dev/null -w "%{http_code}" http://localhost:8081/ 2>/dev/null)"
echo "  - Patch API on 3004: $(curl -s -o /dev/null -w "%{http_code}" http://localhost:3004/health 2>/dev/null)"
echo "  - Main API on 3001: $(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/health 2>/dev/null)"
echo ""

echo -e "${YELLOW}⚠️  Known Issues:${NC}"
echo "  1. The frontend calls localhost:3001 directly"
echo "  2. Main API returns 401 Unauthorized for SCU calculations"
echo "  3. SF curve params endpoint is missing from main API"
echo ""

echo -e "${GREEN}💡 Workaround:${NC}"
echo "  The patch API on port 3004 provides all missing endpoints."
echo "  You can test them directly:"
echo ""
echo "  # Test SF curve params:"
echo "  curl -X POST http://localhost:3004/v1/sf_curve_params \\"
echo "    -H 'Content-Type: application/json' \\"
echo "    -d '{\"workload_type\": \"training\"}'"
echo ""
echo "  # Test SCU breakdown:"
echo "  curl -X POST http://localhost:3004/v0.9/scu_breakdown \\"
echo "    -H 'Content-Type: application/json' \\"
echo "    -d '{\"vcpu\": 4, \"memory\": 16}'"
echo ""

echo -e "${RED}🔧 To fix the frontend connection issue:${NC}"
echo "  Option 1: Configure your browser to use a proxy that redirects"
echo "           localhost:3001 → localhost:3004"
echo ""
echo "  Option 2: Use browser DevTools to override fetch() calls"
echo ""
echo "  Option 3: Modify /etc/hosts or use local DNS to redirect"
echo ""

echo -e "${GREEN}📊 Open SCU Explorer:${NC}"
echo "  http://localhost:8081"
echo ""
echo "Note: The scaling curve analysis will still show errors until"
echo "      the frontend is configured to use the patch API."