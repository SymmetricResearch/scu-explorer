#!/bin/bash
# SCU Explorer Service Management Script

SERVICE_NAME="simple_unified_api.py"
LOG_FILE="/tmp/scu-api.log"
URL="http://localhost:8005"

case "$1" in
    start)
        echo "🚀 Starting SCU Explorer service..."
        cd "$(dirname "$0")"
        if ps aux | grep -q "[s]imple_unified_api.py"; then
            echo "⚠️  Service already running"
            ps aux | grep "[s]imple_unified_api.py"
        else
            nohup python3 simple_unified_api.py > "$LOG_FILE" 2>&1 &
            sleep 3
            if ps aux | grep -q "[s]imple_unified_api.py"; then
                echo "✅ Service started successfully!"
                echo "🌐 Access at: $URL"
            else
                echo "❌ Failed to start. Check logs: tail $LOG_FILE"
            fi
        fi
        ;;
    
    stop)
        echo "🛑 Stopping SCU Explorer service..."
        pkill -f simple_unified_api 2>/dev/null || true
        sleep 2
        if ps aux | grep -q "[s]imple_unified_api.py"; then
            echo "⚠️  Force killing..."
            pkill -9 -f simple_unified_api 2>/dev/null || true
        fi
        echo "✅ Service stopped"
        ;;
    
    restart)
        echo "🔄 Restarting SCU Explorer service..."
        $0 stop
        sleep 2
        $0 start
        ;;
    
    status)
        echo "📊 SCU Explorer Service Status:"
        if ps aux | grep -q "[s]imple_unified_api.py"; then
            echo "✅ Service is RUNNING"
            ps aux | grep "[s]imple_unified_api.py" | grep -v grep
            echo ""
            echo "🔍 Health check:"
            curl -s "$URL/health" | jq -c '{ok, version}' 2>/dev/null || echo "❌ Health check failed"
        else
            echo "❌ Service is NOT running"
        fi
        ;;
    
    logs)
        echo "📜 Following SCU Explorer logs (Ctrl+C to exit):"
        tail -f "$LOG_FILE"
        ;;
    
    url)
        if ps aux | grep -q "[s]imple_unified_api.py"; then
            echo "$URL"
            # Try to open in browser
            xdg-open "$URL" 2>/dev/null || open "$URL" 2>/dev/null || echo "Open $URL in your browser"
        else
            echo "❌ Service not running. Use: $0 start"
        fi
        ;;
    
    *)
        echo "SCU Explorer Service Manager"
        echo ""
        echo "Usage: $0 {start|stop|restart|status|logs|url}"
        echo ""
        echo "Commands:"
        echo "  start   - Start the service (persistent)"
        echo "  stop    - Stop the service"
        echo "  restart - Restart the service"
        echo "  status  - Check service status and health"
        echo "  logs    - Follow service logs"
        echo "  url     - Open service URL in browser"
        echo ""
        echo "Service URL: $URL"
        ;;
esac