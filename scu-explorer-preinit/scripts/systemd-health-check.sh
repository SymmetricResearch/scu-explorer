#!/bin/bash
#
# SCU Explorer Systemd Health Check Script
# Comprehensive health validation with systemd notify support
#
# Usage:
#   scripts/systemd-health-check.sh [pre-start|post-start|reload|pre-stop|runtime]
#
# Exit codes:
#   0 - All checks passed
#   1 - Critical failure (service should not start/continue)
#   2 - Warning (service can continue but needs attention)
#   3 - Configuration error
#   4 - Dependency failure

set -euo pipefail

# Script configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_FILE="/var/log/scu-explorer/health-check.log"
TIMEOUT=30
API_PORT="${UVICORN_PORT:-8005}"
API_HOST="${UVICORN_HOST:-localhost}"

# Health check phase
PHASE="${1:-runtime}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
log() {
    local level="$1"
    shift
    local message="$*"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    # Create log directory if it doesn't exist
    sudo mkdir -p "$(dirname "$LOG_FILE")" || mkdir -p "${PROJECT_ROOT}/logs"
    
    # Log to file (fallback to project logs if system log unavailable)
    if [ -w "$(dirname "$LOG_FILE")" ] 2>/dev/null; then
        echo "[$timestamp] [$level] [$$] $message" >> "$LOG_FILE"
    else
        echo "[$timestamp] [$level] [$$] $message" >> "${PROJECT_ROOT}/logs/health-check.log"
    fi
    
    # Log to console with colors
    case "$level" in
        "INFO")  echo -e "${GREEN}[INFO]${NC} $message" ;;
        "WARN")  echo -e "${YELLOW}[WARN]${NC} $message" ;;
        "ERROR") echo -e "${RED}[ERROR]${NC} $message" ;;
        "DEBUG") echo -e "${BLUE}[DEBUG]${NC} $message" ;;
    esac
}

# Systemd notify wrapper
notify_systemd() {
    local status="$1"
    local message="$2"
    
    if [ -n "${NOTIFY_SOCKET:-}" ] && command -v systemd-notify >/dev/null 2>&1; then
        systemd-notify "$status" || true
        log "INFO" "Systemd notify: $status - $message"
    fi
}

# Send watchdog keepalive
watchdog_ping() {
    if [ -n "${WATCHDOG_USEC:-}" ] && [ "${WATCHDOG_USEC}" -gt 0 ]; then
        systemd-notify WATCHDOG=1 || true
        log "DEBUG" "Watchdog ping sent"
    fi
}

# Check if port is available
check_port_available() {
    local port="$1"
    local host="${2:-localhost}"
    
    if ss -tlnp | grep -q ":${port} "; then
        log "ERROR" "Port $port is already in use"
        return 1
    fi
    
    log "INFO" "Port $port is available"
    return 0
}

# Check if API is responding
check_api_health() {
    local max_attempts=30
    local attempt=1
    local url="http://${API_HOST}:${API_PORT}/health"
    
    log "INFO" "Checking API health at $url"
    
    while [ $attempt -le $max_attempts ]; do
        if curl -sf --max-time 5 "$url" >/dev/null 2>&1; then
            log "INFO" "API health check passed (attempt $attempt)"
            return 0
        fi
        
        log "DEBUG" "API health check failed (attempt $attempt/$max_attempts)"
        sleep 1
        ((attempt++))
    done
    
    log "ERROR" "API health check failed after $max_attempts attempts"
    return 1
}

# Validate API response structure
check_api_response() {
    local url="http://${API_HOST}:${API_PORT}/health"
    local response
    
    log "INFO" "Validating API response structure"
    
    if ! response=$(curl -sf --max-time 10 "$url" 2>/dev/null); then
        log "ERROR" "Failed to get API response"
        return 1
    fi
    
    # Check for required fields in health response
    if ! echo "$response" | jq -e '.ok' >/dev/null 2>&1; then
        log "ERROR" "Health response missing 'ok' field"
        return 1
    fi
    
    if ! echo "$response" | jq -e '.service' >/dev/null 2>&1; then
        log "ERROR" "Health response missing 'service' field"
        return 1
    fi
    
    # Check if service reports as healthy
    local ok_status
    ok_status=$(echo "$response" | jq -r '.ok')
    if [ "$ok_status" != "true" ]; then
        log "ERROR" "Service reports unhealthy status: $ok_status"
        return 1
    fi
    
    log "INFO" "API response structure validation passed"
    return 0
}

# Check file system assets
check_assets() {
    local assets_dir="${PROJECT_ROOT}/dist"
    
    log "INFO" "Checking frontend assets in $assets_dir"
    
    if [ ! -d "$assets_dir" ]; then
        log "ERROR" "Assets directory not found: $assets_dir"
        return 1
    fi
    
    # Check for essential assets
    local required_files=("index.html")
    local required_extensions=(".js" ".css")
    
    for file in "${required_files[@]}"; do
        if [ ! -f "${assets_dir}/${file}" ]; then
            log "ERROR" "Required asset missing: $file"
            return 1
        fi
    done
    
    for ext in "${required_extensions[@]}"; do
        if ! find "$assets_dir" -name "*${ext}" | head -1 | grep -q .; then
            log "ERROR" "No assets found with extension: $ext"
            return 1
        fi
    done
    
    log "INFO" "Frontend assets validation passed"
    return 0
}

# Check database connectivity
check_database() {
    local db_url="${DB_URL:-sqlite:///var/lib/scu-explorer/scu_explorer.db}"
    
    log "INFO" "Checking database connectivity"
    
    # For SQLite, check file existence and permissions
    if [[ "$db_url" =~ ^sqlite:/// ]]; then
        local db_path="${db_url#sqlite:///}"
        local db_dir="$(dirname "$db_path")"
        
        # Create directory if it doesn't exist
        if [ ! -d "$db_dir" ]; then
            sudo mkdir -p "$db_dir" || mkdir -p "$db_dir"
            sudo chown scu-explorer:scu-explorer "$db_dir" 2>/dev/null || true
        fi
        
        # Check write permissions
        if [ ! -w "$db_dir" ]; then
            log "ERROR" "No write permission to database directory: $db_dir"
            return 1
        fi
    fi
    
    # Try to connect using Python (more reliable than shell)
    if ! python3 -c "
import sys
import os
sys.path.insert(0, '${PROJECT_ROOT}/src')

try:
    from sqlalchemy import create_engine
    engine = create_engine('${db_url}', pool_timeout=5)
    with engine.connect() as conn:
        conn.execute('SELECT 1')
    print('Database connection successful')
except Exception as e:
    print(f'Database connection failed: {e}')
    sys.exit(1)
" 2>/dev/null; then
        log "ERROR" "Database connectivity check failed"
        return 1
    fi
    
    log "INFO" "Database connectivity check passed"
    return 0
}

# Check Redis connectivity (optional)
check_redis() {
    local redis_url="${REDIS_URL:-redis://localhost:6379/0}"
    
    log "INFO" "Checking Redis connectivity (optional)"
    
    # Extract host and port from Redis URL
    local redis_host redis_port
    if [[ "$redis_url" =~ redis://([^:]+):([0-9]+) ]]; then
        redis_host="${BASH_REMATCH[1]}"
        redis_port="${BASH_REMATCH[2]}"
    else
        redis_host="localhost"
        redis_port="6379"
    fi
    
    if command -v redis-cli >/dev/null 2>&1; then
        if redis-cli -h "$redis_host" -p "$redis_port" ping >/dev/null 2>&1; then
            log "INFO" "Redis connectivity check passed"
            return 0
        else
            log "WARN" "Redis connectivity check failed (non-critical)"
            return 2
        fi
    else
        log "WARN" "redis-cli not available for Redis check (non-critical)"
        return 2
    fi
}

# Check system resources
check_system_resources() {
    log "INFO" "Checking system resources"
    
    # Check available memory (require at least 512MB)
    local available_mem
    available_mem=$(free -m | awk '/^Mem:/ {print $7}')
    if [ "$available_mem" -lt 512 ]; then
        log "WARN" "Low available memory: ${available_mem}MB (minimum: 512MB)"
    else
        log "INFO" "Available memory: ${available_mem}MB"
    fi
    
    # Check disk space (require at least 1GB in project directory)
    local available_disk
    available_disk=$(df -m "$PROJECT_ROOT" | awk 'NR==2 {print $4}')
    if [ "$available_disk" -lt 1024 ]; then
        log "WARN" "Low disk space: ${available_disk}MB (minimum: 1024MB)"
    else
        log "INFO" "Available disk space: ${available_disk}MB"
    fi
    
    # Check if we're running as the correct user
    if [ -n "${SERVICE_USER:-}" ] && [ "$(whoami)" != "${SERVICE_USER}" ]; then
        log "WARN" "Running as $(whoami), expected ${SERVICE_USER}"
    fi
    
    return 0
}

# Check Python dependencies
check_dependencies() {
    log "INFO" "Checking Python dependencies"
    
    cd "$PROJECT_ROOT"
    
    # Check if requirements.txt exists
    if [ ! -f "requirements.txt" ]; then
        log "ERROR" "requirements.txt not found"
        return 1
    fi
    
    # Check critical dependencies
    local critical_deps=("fastapi" "uvicorn" "pydantic" "redis")
    for dep in "${critical_deps[@]}"; do
        if ! python3 -c "import $dep" 2>/dev/null; then
            log "ERROR" "Critical dependency missing: $dep"
            return 1
        fi
    done
    
    log "INFO" "Python dependencies check passed"
    return 0
}

# Perform comprehensive health check
run_health_check() {
    local exit_code=0
    local checks_passed=0
    local checks_total=0
    
    log "INFO" "Starting health check phase: $PHASE"
    notify_systemd "STATUS=Performing health checks..."
    
    # Define checks based on phase
    local checks=()
    case "$PHASE" in
        "pre-start")
            checks=("check_port_available $API_PORT" "check_assets" "check_database" "check_system_resources" "check_dependencies")
            ;;
        "post-start")
            checks=("check_api_health" "check_api_response" "check_redis")
            ;;
        "reload")
            checks=("check_api_health" "check_api_response")
            ;;
        "pre-stop")
            checks=("check_api_health")
            ;;
        "runtime")
            checks=("check_api_health" "check_api_response" "check_database" "check_redis" "check_system_resources")
            ;;
    esac
    
    # Run checks
    for check in "${checks[@]}"; do
        ((checks_total++))
        log "INFO" "Running check: $check"
        
        if eval "$check"; then
            ((checks_passed++))
            log "INFO" "Check passed: $check"
        else
            local check_exit_code=$?
            log "ERROR" "Check failed: $check (exit code: $check_exit_code)"
            
            # Only fail hard on critical errors (exit code 1)
            if [ $check_exit_code -eq 1 ]; then
                exit_code=1
            elif [ $exit_code -eq 0 ]; then
                exit_code=$check_exit_code
            fi
        fi
        
        # Send watchdog ping during long-running checks
        watchdog_ping
    done
    
    # Summary
    log "INFO" "Health check completed: $checks_passed/$checks_total checks passed"
    
    if [ $exit_code -eq 0 ]; then
        notify_systemd "STATUS=All health checks passed" "Service is healthy"
        log "INFO" "All health checks passed"
    elif [ $exit_code -eq 2 ]; then
        notify_systemd "STATUS=Health checks passed with warnings" "Service has warnings"
        log "WARN" "Health checks passed with warnings"
    else
        notify_systemd "STATUS=Health checks failed" "Service is unhealthy"
        log "ERROR" "Health checks failed"
    fi
    
    return $exit_code
}

# Signal handler for graceful shutdown
cleanup() {
    log "INFO" "Health check script shutting down"
    exit 0
}

# Set up signal handlers
trap cleanup TERM INT

# Main execution
main() {
    # Validate phase argument
    case "$PHASE" in
        "pre-start"|"post-start"|"reload"|"pre-stop"|"runtime") ;;
        *)
            log "ERROR" "Invalid phase: $PHASE"
            echo "Usage: $0 [pre-start|post-start|reload|pre-stop|runtime]"
            exit 3
            ;;
    esac
    
    # Change to project directory
    cd "$PROJECT_ROOT"
    
    # Run health check
    run_health_check
}

# Execute main function
main "$@"