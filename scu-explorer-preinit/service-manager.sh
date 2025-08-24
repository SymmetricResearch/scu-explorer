#!/bin/bash

# SCU Explorer Service Manager
# Provides unified service management for the SCU Explorer application

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICE_NAME="SCU Explorer API"
PORT=8005
PID_FILE="/tmp/scu-explorer.pid"
LOG_FILE="/tmp/scu-api-live.log"
API_SCRIPT="simple_unified_api.py"

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Check if service is running
is_running() {
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if ps -p "$PID" > /dev/null 2>&1; then
            return 0
        else
            rm -f "$PID_FILE"
            return 1
        fi
    fi
    
    # Check if port is in use
    if ss -ltn | grep -q ":$PORT"; then
        return 0
    fi
    
    return 1
}

# Get process PID
get_pid() {
    if [ -f "$PID_FILE" ]; then
        cat "$PID_FILE"
    else
        # Try to find by port
        local pid=$(ss -lptn 2>/dev/null | grep ":$PORT" | grep -oP '(?<=pid=)\d+' | head -1)
        echo "${pid:-}"
    fi
}

# Start the service
start_service() {
    print_status "Starting $SERVICE_NAME..."
    
    if is_running; then
        print_warning "Service is already running (PID: $(get_pid))"
        return 1
    fi
    
    # Clean up any stale processes
    pkill -f "$API_SCRIPT" 2>/dev/null || true
    sleep 1
    
    # Build frontend if needed
    if [ ! -d "$SCRIPT_DIR/dist" ] || [ "$1" == "--rebuild" ]; then
        print_status "Building frontend..."
        cd "$SCRIPT_DIR"
        npm run build > /dev/null 2>&1
        print_success "Frontend built successfully"
    fi
    
    # Start the service
    cd "$SCRIPT_DIR"
    export VITE_API_BASE_URL="http://localhost:$PORT"
    nohup python3 "$API_SCRIPT" > "$LOG_FILE" 2>&1 &
    local PID=$!
    echo $PID > "$PID_FILE"
    
    # Wait for service to be ready
    print_status "Waiting for service to be ready..."
    local count=0
    while [ $count -lt 30 ]; do
        if curl -s "http://localhost:$PORT/health" | grep -q '"ok":true'; then
            print_success "Service started successfully (PID: $PID)"
            print_status "Service URL: http://localhost:$PORT"
            print_status "Log file: $LOG_FILE"
            return 0
        fi
        sleep 1
        count=$((count + 1))
    done
    
    print_error "Service failed to start. Check logs: $LOG_FILE"
    tail -20 "$LOG_FILE"
    return 1
}

# Stop the service
stop_service() {
    print_status "Stopping $SERVICE_NAME..."
    
    if ! is_running; then
        print_warning "Service is not running"
        return 0
    fi
    
    local PID=$(get_pid)
    if [ -n "$PID" ]; then
        kill "$PID" 2>/dev/null || true
        
        # Wait for process to stop
        local count=0
        while [ $count -lt 10 ] && kill -0 "$PID" 2>/dev/null; do
            sleep 1
            count=$((count + 1))
        done
        
        # Force kill if still running
        if kill -0 "$PID" 2>/dev/null; then
            print_warning "Service didn't stop gracefully, forcing..."
            kill -9 "$PID" 2>/dev/null || true
        fi
    fi
    
    # Clean up any remaining processes
    pkill -f "$API_SCRIPT" 2>/dev/null || true
    
    rm -f "$PID_FILE"
    print_success "Service stopped"
}

# Restart the service
restart_service() {
    print_status "Restarting $SERVICE_NAME..."
    stop_service
    sleep 2
    start_service "$@"
}

# Show service status
show_status() {
    echo "=================================="
    echo "   $SERVICE_NAME Status"
    echo "=================================="
    
    if is_running; then
        local PID=$(get_pid)
        print_success "Service is RUNNING (PID: $PID)"
        
        # Show process info
        echo ""
        echo "Process details:"
        ps -fp "$PID" 2>/dev/null || echo "  Unable to get process details"
        
        # Show port binding
        echo ""
        echo "Port binding:"
        ss -lptn | grep ":$PORT" || echo "  No port binding found"
        
        # Test endpoints
        echo ""
        echo "Endpoint health:"
        
        # Health check
        if curl -s "http://localhost:$PORT/health" | grep -q '"ok":true'; then
            echo "  ✅ Health endpoint: OK"
        else
            echo "  ❌ Health endpoint: Failed"
        fi
        
        # Frontend check
        if curl -s -I "http://localhost:$PORT/" | grep -q "200 OK"; then
            echo "  ✅ Frontend: OK"
        else
            echo "  ❌ Frontend: Failed"
        fi
        
        # API check
        if curl -s "http://localhost:$PORT/v1/marketplace/price-ticker?domains=general" | grep -q '"spot_index"'; then
            echo "  ✅ Price API: OK"
        else
            echo "  ❌ Price API: Failed"
        fi
        
        # Intent classification check
        if curl -s -X POST "http://localhost:$PORT/api/v1/classify-intent" \
            -H "Content-Type: application/json" \
            -d '{"text":"train a model"}' | grep -q '"domain"'; then
            echo "  ✅ Intent API: OK"
        else
            echo "  ❌ Intent API: Failed"
        fi
        
    else
        print_error "Service is NOT RUNNING"
        
        # Check if port is blocked
        if ss -ltn | grep -q ":$PORT"; then
            print_warning "Port $PORT is in use by another process:"
            ss -lptn | grep ":$PORT"
        fi
    fi
    
    echo ""
    echo "Service URLs:"
    echo "  Main: http://localhost:$PORT"
    echo "  Health: http://localhost:$PORT/health"
    echo "  Metrics: http://localhost:$PORT/metrics"
    echo "  API Docs: http://localhost:$PORT/docs"
    echo ""
    echo "Log file: $LOG_FILE"
    echo "PID file: $PID_FILE"
}

# Show service logs
show_logs() {
    if [ ! -f "$LOG_FILE" ]; then
        print_error "Log file not found: $LOG_FILE"
        return 1
    fi
    
    if [ "$1" == "--follow" ] || [ "$1" == "-f" ]; then
        print_status "Following logs (Ctrl+C to stop)..."
        tail -f "$LOG_FILE"
    else
        print_status "Last 50 lines of logs:"
        tail -50 "$LOG_FILE"
    fi
}

# Test all endpoints
test_endpoints() {
    print_status "Testing all endpoints..."
    echo ""
    
    local BASE_URL="http://localhost:$PORT"
    local FAILED=0
    
    # Test health
    echo -n "Health endpoint: "
    if curl -s "$BASE_URL/health" | grep -q '"ok":true'; then
        print_success "PASS"
    else
        print_error "FAIL"
        FAILED=$((FAILED + 1))
    fi
    
    # Test frontend
    echo -n "Frontend (index.html): "
    if curl -s -I "$BASE_URL/" | grep -q "200 OK"; then
        print_success "PASS"
    else
        print_error "FAIL"
        FAILED=$((FAILED + 1))
    fi
    
    # Test config.js
    echo -n "Runtime config: "
    if curl -s "$BASE_URL/config.js" | grep -q "window.__SCU_CONFIG__"; then
        print_success "PASS"
    else
        print_error "FAIL"
        FAILED=$((FAILED + 1))
    fi
    
    # Test metrics
    echo -n "Metrics endpoint: "
    if curl -s "$BASE_URL/metrics" | grep -q "scu_api_requests_total"; then
        print_success "PASS"
    else
        print_error "FAIL"
        FAILED=$((FAILED + 1))
    fi
    
    # Test price ticker
    echo -n "Price ticker API: "
    if curl -s "$BASE_URL/v1/marketplace/price-ticker?domains=general" | jq -e '.data[0].spot_index' > /dev/null 2>&1; then
        print_success "PASS"
    else
        print_error "FAIL"
        FAILED=$((FAILED + 1))
    fi
    
    # Test intent classification
    echo -n "Intent classification API: "
    if curl -s -X POST "$BASE_URL/api/v1/classify-intent" \
        -H "Content-Type: application/json" \
        -d '{"text":"train a neural network"}' | jq -e '.domain' > /dev/null 2>&1; then
        print_success "PASS"
    else
        print_error "FAIL"
        FAILED=$((FAILED + 1))
    fi
    
    # Test SCU calculation
    echo -n "SCU calculation API: "
    if curl -s -X POST "$BASE_URL/v0.9/effective_scu" \
        -H "Content-Type: application/json" \
        -d '{"vcpu":4,"memory":16}' | jq -e '.effective_scu' > /dev/null 2>&1; then
        print_success "PASS"
    else
        print_error "FAIL"
        FAILED=$((FAILED + 1))
    fi
    
    # Test WEM coefficients
    echo -n "WEM coefficients API: "
    if curl -s "$BASE_URL/v1/wem_coefficients?domain=general" | jq -e '.coefficients.IE' > /dev/null 2>&1; then
        print_success "PASS"
    else
        print_error "FAIL"
        FAILED=$((FAILED + 1))
    fi
    
    echo ""
    if [ $FAILED -eq 0 ]; then
        print_success "All tests passed!"
    else
        print_error "$FAILED tests failed"
        return 1
    fi
}

# Clean up stale processes and files
cleanup() {
    print_status "Cleaning up..."
    
    # Stop service if running
    if is_running; then
        stop_service
    fi
    
    # Kill any remaining processes
    pkill -f "$API_SCRIPT" 2>/dev/null || true
    
    # Remove files
    rm -f "$PID_FILE"
    
    print_success "Cleanup complete"
}

# Main command handler
case "${1:-}" in
    start)
        start_service "${2:-}"
        ;;
    stop)
        stop_service
        ;;
    restart)
        restart_service "${2:-}"
        ;;
    status)
        show_status
        ;;
    logs)
        show_logs "${2:-}"
        ;;
    test)
        if ! is_running; then
            print_error "Service is not running. Start it first with: $0 start"
            exit 1
        fi
        test_endpoints
        ;;
    cleanup)
        cleanup
        ;;
    *)
        echo "SCU Explorer Service Manager"
        echo ""
        echo "Usage: $0 {start|stop|restart|status|logs|test|cleanup} [options]"
        echo ""
        echo "Commands:"
        echo "  start [--rebuild]  Start the service (optionally rebuild frontend)"
        echo "  stop               Stop the service"
        echo "  restart            Restart the service"
        echo "  status             Show service status and health"
        echo "  logs [-f]          Show logs (use -f to follow)"
        echo "  test               Test all API endpoints"
        echo "  cleanup            Clean up all processes and files"
        echo ""
        echo "Examples:"
        echo "  $0 start           # Start the service"
        echo "  $0 start --rebuild # Rebuild frontend and start"
        echo "  $0 status          # Check if service is running"
        echo "  $0 logs -f         # Follow live logs"
        echo "  $0 test            # Test all endpoints"
        exit 1
        ;;
esac