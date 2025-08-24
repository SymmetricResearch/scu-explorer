#!/bin/bash
# Never-again guard: Verify assets referenced by index.html are fetchable from the server
# This prevents the 404 asset serving bug from recurring

set -e

SERVER_URL=${1:-http://localhost:8005}
DIST_DIR=${2:-dist}

echo "🔍 Verifying asset serving from $SERVER_URL..."

# Check if server is responding
if ! curl -sf "$SERVER_URL/health" >/dev/null; then
    echo "❌ Server not responding at $SERVER_URL/health"
    exit 1
fi

# Extract assets from index.html
if [[ ! -f "$DIST_DIR/index.html" ]]; then
    echo "❌ $DIST_DIR/index.html not found"
    exit 1
fi

ASSETS=$(grep -oE '/assets/[^"]+' "$DIST_DIR/index.html" | sort -u)
FAIL=0

echo "📦 Checking assets..."
for a in $ASSETS; do
    if curl -sfI "$SERVER_URL$a" >/dev/null; then
        echo "  ✅ $a"
    else
        echo "  ❌ missing $a"
        FAIL=1
    fi
done

echo "🎨 Checking favicon..."
if curl -sfI "$SERVER_URL/favicon.svg" >/dev/null; then
    echo "  ✅ /favicon.svg"
else
    echo "  ❌ missing /favicon.svg"
    FAIL=1
fi

# Check API endpoints still work
echo "🔧 Checking API endpoints..."
if curl -s "$SERVER_URL/health" | jq -e '.ok==true' >/dev/null; then
    echo "  ✅ /health"
else
    echo "  ❌ /health endpoint failed"
    FAIL=1
fi

if curl -sf -X POST "$SERVER_URL/v0.9/effective_scu" \
    -H 'Content-Type: application/json' \
    -d '{"vcpu":4,"memory":16}' | jq -e '.effective_scu>0' >/dev/null; then
    echo "  ✅ /v0.9/effective_scu"
else
    echo "  ❌ /v0.9/effective_scu endpoint failed"
    FAIL=1
fi

if [ $FAIL -eq 0 ]; then
    echo "🎉 All assets and API endpoints verified successfully!"
    exit 0
else
    echo "💥 Asset serving verification failed!"
    exit 1
fi