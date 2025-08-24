# SCU Explorer Service Management Makefile
.PHONY: up down restart status doctor build logs clean

# Service commands
up: build
	@echo "🚀 Starting SCU Explorer..."
	@pkill -f simple_unified_api.py 2>/dev/null || true
	@sleep 1
	@cd /home/carlanthony/Documents/GitHub/scu-research/scu-explorer && \
		VITE_API_BASE_URL=http://localhost:8005 python3 simple_unified_api.py >/tmp/scu-api.log 2>&1 &
	@sleep 3
	@$(MAKE) -s status

down:
	@echo "🛑 Stopping SCU Explorer..."
	@pkill -f simple_unified_api.py 2>/dev/null || echo "No service running"
	@sleep 1
	@echo "✅ Service stopped"

restart: down up

status:
	@echo "📊 Service Status:"
	@ps aux | grep simple_unified_api | grep -v grep || echo "❌ Service not running"
	@echo ""
	@echo "🌐 Port Status:"
	@ss -ltnp | grep 8005 || echo "❌ Port 8005 not bound"
	@echo ""
	@echo "🔍 Health Check:"
	@curl -s http://localhost:8005/health 2>/dev/null | jq .ok || echo "❌ Health check failed"

doctor:
	@echo "🏥 Running diagnostics..."
	@echo ""
	@echo "1. Port availability:"
	@ss -ltnp | grep 8005 || echo "✅ Port 8005 is free"
	@echo ""
	@echo "2. Frontend dist:"
	@ls -la dist/index.html 2>/dev/null && echo "✅ Frontend built" || echo "❌ Frontend not built"
	@echo ""
	@echo "3. API endpoints:"
	@curl -s http://localhost:8005/health 2>/dev/null | jq -e '.ok==true' >/dev/null && echo "✅ /health working" || echo "❌ /health not responding"
	@curl -s -X POST http://localhost:8005/v1/calculate-scu -H 'Content-Type: application/json' -d '{"vcpu":4,"memory":16}' 2>/dev/null | jq -e '.effective_scu>0' >/dev/null && echo "✅ /v1/calculate-scu working" || echo "❌ /v1/calculate-scu not responding"
	@curl -s "http://localhost:8005/v1/sf_curve_params?workload_type=general" 2>/dev/null | jq -e '.status=="success"' >/dev/null && echo "✅ /v1/sf_curve_params working" || echo "❌ /v1/sf_curve_params not responding"
	@echo ""
	@echo "4. Asset serving:"
	@./scripts/verify_asset_serving.sh http://localhost:8005 2>/dev/null || echo "❌ Asset verification failed"

build:
	@echo "🔧 Building frontend..."
	@npm run build >/dev/null 2>&1
	@echo "✅ Frontend built"

logs:
	@echo "📜 Last 50 lines of server log:"
	@tail -50 /tmp/scu-api.log

clean:
	@echo "🧹 Cleaning up..."
	@rm -f /tmp/scu-api.log
	@rm -rf dist/
	@echo "✅ Cleaned"

# Quick commands
test-api:
	@echo "🧪 Testing API endpoints..."
	@curl -s http://localhost:8005/health | jq
	@curl -s -X POST http://localhost:8005/v1/calculate-scu \
		-H 'Content-Type: application/json' \
		-d '{"vcpu":8,"memory":32,"workload_type":"ml-training"}' | jq

open:
	@echo "🌐 Opening browser..."
	@xdg-open http://localhost:8005/ 2>/dev/null || open http://localhost:8005/ 2>/dev/null || echo "Please open: http://localhost:8005/"

# Help
help:
	@echo "SCU Explorer Service Management"
	@echo ""
	@echo "Commands:"
	@echo "  make up       - Build and start the service"
	@echo "  make down     - Stop the service"
	@echo "  make restart  - Restart the service"
	@echo "  make status   - Check service status"
	@echo "  make doctor   - Run diagnostics"
	@echo "  make logs     - View recent logs"
	@echo "  make clean    - Clean build artifacts"
	@echo "  make test-api - Test API endpoints"
	@echo "  make open     - Open in browser"
	@echo ""
	@echo "Service URL: http://localhost:8005/"