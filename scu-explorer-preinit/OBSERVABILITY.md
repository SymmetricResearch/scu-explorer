# SCU Explorer Observability Guide

This document provides comprehensive setup instructions, alert runbooks, and monitoring guidance for the SCU Explorer observability infrastructure.

## Table of Contents

1. [Quick Setup](#quick-setup)
2. [Monitoring Stack Architecture](#monitoring-stack-architecture)
3. [Metrics Reference](#metrics-reference)
4. [Alert Runbooks](#alert-runbooks)
5. [Dashboard Usage](#dashboard-usage)
6. [Troubleshooting](#troubleshooting)
7. [Advanced Configuration](#advanced-configuration)

## Quick Setup

### Prerequisites

- Docker and Docker Compose installed
- At least 4GB free RAM
- Ports 3000, 8005, 9090, 9093 available

### Start the Monitoring Stack

```bash
# Start the complete monitoring stack
docker-compose -f docker-compose.monitoring.yml up -d

# Check all services are running
docker-compose -f docker-compose.monitoring.yml ps

# View logs
docker-compose -f docker-compose.monitoring.yml logs -f
```

### Access the Services

- **SCU API**: http://localhost:8005
- **Grafana**: http://localhost:3000 (admin/admin123)
- **Prometheus**: http://localhost:9090
- **Alertmanager**: http://localhost:9093

### Import Grafana Dashboard

The SCU API Overview dashboard is automatically provisioned. If you need to import it manually:

1. Open Grafana at http://localhost:3000
2. Login with admin/admin123
3. Navigate to "+" → Import
4. Upload `monitoring/grafana/scu-api-overview.json`

## Monitoring Stack Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   SCU API       │    │   Prometheus     │    │   Grafana       │
│   :8005/metrics │───▶│   :9090          │───▶│   :3000         │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │                        │
                                ▼                        │
                       ┌──────────────────┐             │
                       │  Alertmanager    │◀────────────┘
                       │  :9093           │
                       └──────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │  Notifications   │
                       │ (Slack/Email/etc)│
                       └──────────────────┘
```

### Components

- **SCU API**: Exposes Prometheus metrics at `/metrics` endpoint
- **Prometheus**: Scrapes metrics, evaluates alert rules, stores time series data
- **Grafana**: Visualizes metrics in dashboards, provides alerting interface
- **Alertmanager**: Manages alert notifications, handles routing and silencing
- **Node Exporter**: System metrics (CPU, memory, disk, network)
- **cAdvisor**: Container metrics (Docker container resource usage)

## Metrics Reference

### SCU API Core Metrics

#### Request Metrics
- `scu_api_requests_total{endpoint}` (Counter): Total API requests by endpoint
- `scu_request_duration_seconds{endpoint}` (Histogram): Request latency by endpoint
- `scu_api_errors_total{code}` (Counter): Total errors by HTTP status code

#### SCU Calculation Metrics
- `scu_calc_effective_value` (Summary): Distribution of calculated SCU values
- `scu_effective_seconds` (Histogram): SCU calculation duration (legacy)

#### System Health Metrics
- `scu_api_health_status` (Gauge): API health (1=healthy, 0=unhealthy)
- `scu_price_index_freshness_minutes` (Gauge): Age of price data in minutes

### Recording Rules

Pre-calculated metrics for common queries:

- `scu_api:request_rate5m`: 5-minute request rate
- `scu_api:error_rate5m`: 5-minute error rate percentage
- `scu_api:latency_p95_5m`: 95th percentile latency over 5 minutes
- `scu_api:latency_p50_5m`: Median latency over 5 minutes
- `scu_api:uptime_24h`: 24-hour uptime percentage

### SLI/SLO Specifications

| Service Level Indicator | Target | Critical Threshold |
|------------------------|--------|--------------------|
| API Availability | 99.9% | 99.5% |
| P95 Response Time | <200ms | <2000ms |
| Error Rate | <0.1% | <1% |
| Price Data Freshness | <5 minutes | <10 minutes |

## Alert Runbooks

### 🚨 Critical Alerts

#### SCU_API_HealthDown
**Symptom**: Health endpoint returning unhealthy status

**Impact**: API unavailable to users

**Investigation Steps**:
1. Check API service status: `docker-compose ps scu-api`
2. View recent logs: `docker-compose logs --tail=50 scu-api`
3. Check system resources: CPU, memory, disk space
4. Verify database connectivity
5. Check for recent deployments or configuration changes

**Resolution**:
- If container down: `docker-compose restart scu-api`
- If resource exhaustion: Scale resources or restart
- If database issues: Check database service status
- If configuration error: Revert recent changes

#### SCU_API_HighErrorRate
**Symptom**: Error rate above 1% for 10+ minutes

**Impact**: Users experiencing frequent failures

**Investigation Steps**:
1. Check error distribution: `grep "ERROR" logs | tail -100`
2. Identify error patterns: 4xx vs 5xx errors
3. Check recent deployments or traffic changes
4. Verify external dependencies (database, cache)
5. Review application metrics in Grafana

**Resolution**:
- If deployment issue: Rollback recent deployment
- If traffic spike: Scale resources
- If dependency issue: Fix upstream services
- If application bug: Apply hotfix

#### SCU_API_ExtremeHighLatency
**Symptom**: P95 latency above 2000ms

**Impact**: Severe user experience degradation

**Investigation Steps**:
1. Check system resources: CPU, memory, I/O
2. Review slow query logs
3. Check for memory leaks or resource contention
4. Verify network connectivity
5. Analyze request patterns for anomalies

**Resolution**:
- If resource exhaustion: Scale up or restart
- If memory leak: Restart application
- If database slow: Optimize queries or scale DB
- If network issue: Check connectivity

### ⚠️ Warning Alerts

#### SCU_API_HighLatency
**Symptom**: P95 latency above 200ms but below 2000ms

**Investigation**:
1. Monitor trends in Grafana dashboard
2. Check for gradual resource degradation
3. Review recent code changes
4. Check database performance

**Action**: Investigate and optimize, prepare for scaling if trend continues

#### SCU_API_StalePrice
**Symptom**: Price data older than 6 minutes

**Investigation**:
1. Check price ingestion pipeline
2. Verify external API connectivity
3. Review cache service status

**Action**: Restart price ingestion, check upstream APIs

#### SCU_API_HealthFlapping
**Symptom**: Health status changing frequently

**Investigation**:
1. Check for intermittent issues
2. Review resource utilization patterns
3. Check for networking issues

**Action**: Stabilize underlying issues, increase health check intervals if needed

### 📊 Monitoring Alerts

#### SCU_API_LowRequestVolume
**Symptom**: Unusually low request rate

**Investigation**:
1. Check for service discovery issues
2. Verify load balancer configuration
3. Check for client-side issues

#### SCU_API_SCUCalculationAnomaly
**Symptom**: SCU values outside expected range

**Investigation**:
1. Check coefficient configurations
2. Verify calculation logic
3. Review input data validity

## Dashboard Usage

### SCU API Overview Dashboard

The main dashboard provides comprehensive monitoring across four key areas:

#### 1. API Overview
- **P95 Latency**: Response time trends by endpoint
- **Error Rate**: Percentage of failed requests over time
- **Request Rate (RPS)**: Requests per second by endpoint

#### 2. SCU Calculations
- **Effective SCU Distribution**: P50, P90, P95 of calculated SCU values
- **SCU Calculation Rate**: Operations per second

#### 3. System Health
- **Price Index Freshness**: Age of price data (gauge)
- **API Health Status**: Current health status (1=healthy, 0=unhealthy)
- **Health Status Timeline**: Health status over time

#### 4. Performance
- **Response Time Heatmap**: Latency distribution visualization
- **API Throughput**: Total requests per second

### Using the Dashboard

1. **Time Range**: Use the time picker (top right) to adjust the observation window
2. **Refresh Rate**: Set to 5s for real-time monitoring during incidents
3. **Drilling Down**: Click on legend items to isolate specific metrics
4. **Annotations**: Add annotations for deployments and incidents

## Troubleshooting

### Common Issues

#### Metrics Not Appearing
1. Check SCU API is exposing metrics: `curl localhost:8005/metrics`
2. Verify Prometheus can reach API: Check Prometheus targets page
3. Check Prometheus configuration: `docker-compose logs prometheus`

#### Alerts Not Firing
1. Verify alert rules syntax: Prometheus → Alerts page
2. Check Alertmanager configuration: `docker-compose logs alertmanager`
3. Test alert queries manually in Prometheus

#### Grafana Dashboard Empty
1. Check Prometheus datasource: Grafana → Configuration → Data Sources
2. Verify dashboard queries: Edit panel → Query tab
3. Check time range and refresh settings

#### High Memory Usage
1. Prometheus retention: Reduce `--storage.tsdb.retention.time`
2. Grafana plugins: Disable unused plugins
3. Container limits: Set memory limits in docker-compose

### Performance Optimization

#### Prometheus
```yaml
# Add to prometheus command
- '--storage.tsdb.retention.time=7d'  # Reduce retention
- '--query.max-concurrency=10'        # Limit concurrent queries
- '--query.timeout=30s'               # Set query timeout
```

#### Grafana
```yaml
environment:
  - GF_METRICS_ENABLED=false           # Disable internal metrics
  - GF_ANALYTICS_REPORTING_ENABLED=false # Disable reporting
```

## Advanced Configuration

### Custom Metrics

To add new metrics to the SCU API:

```python
from prometheus_client import Counter, Histogram, Gauge

# Define metric
custom_metric = Counter('custom_metric_total', 'Description', ['label'])

# Use in endpoint
@app.get("/endpoint")
def endpoint():
    custom_metric.labels(label="value").inc()
    # ... rest of function
```

### Alert Configuration

#### Custom Alert Rules

Add to `monitoring/alertmanager/scu-alerts.yml`:

```yaml
- alert: CustomAlert
  expr: custom_metric_total > 100
  for: 5m
  labels:
    severity: warning
  annotations:
    summary: "Custom metric exceeded threshold"
```

#### Notification Channels

##### Slack Integration
```yaml
slack_configs:
- api_url: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL'
  channel: '#alerts'
  title: 'SCU Alert: {{ .GroupLabels.alertname }}'
```

##### PagerDuty Integration
```yaml
pagerduty_configs:
- routing_key: 'YOUR-INTEGRATION-KEY'
  description: 'SCU API Alert'
```

### Scaling Considerations

#### High Traffic Setup
```yaml
# docker-compose.monitoring.yml
prometheus:
  deploy:
    resources:
      limits:
        memory: 4G
        cpus: '2'
  command:
    - '--storage.tsdb.retention.time=30d'
    - '--query.max-samples=50000000'
```

#### Multi-Instance Setup
```yaml
# Prometheus federation for multiple SCU API instances
- job_name: 'federate'
  scrape_interval: 15s
  honor_labels: true
  metrics_path: '/federate'
  params:
    'match[]':
      - '{job="scu-api"}'
  static_configs:
    - targets:
      - 'prometheus-dc1:9090'
      - 'prometheus-dc2:9090'
```

## Security Considerations

### Authentication
- Change default Grafana password: `GF_SECURITY_ADMIN_PASSWORD`
- Enable Prometheus basic auth
- Use TLS for production deployments

### Network Security
```yaml
networks:
  monitoring:
    internal: true  # Isolate monitoring network
    
services:
  grafana:
    ports:
      - "127.0.0.1:3000:3000"  # Bind to localhost only
```

### Secrets Management
```bash
# Use Docker secrets for sensitive data
echo "admin_password" | docker secret create grafana_admin_password -
```

## Maintenance

### Regular Tasks

#### Weekly
- Review alert noise and adjust thresholds
- Check dashboard performance and optimize queries
- Verify backup retention policies

#### Monthly
- Update monitoring stack images
- Review and tune Prometheus retention
- Analyze alert trends and SLO compliance

#### Quarterly
- Review and update SLI/SLO targets
- Capacity planning based on growth trends
- Security audit of monitoring infrastructure

### Backup and Recovery

#### Grafana Dashboards
```bash
# Export dashboards
curl -s "http://admin:admin123@localhost:3000/api/search" | \
  jq -r '.[].uri' | \
  xargs -I{} curl -s "http://admin:admin123@localhost:3000/api/dashboards/{}" > backup.json
```

#### Prometheus Data
```bash
# Backup Prometheus data
docker cp prometheus:/prometheus ./prometheus-backup-$(date +%Y%m%d)
```

---

## Support and Contact

For issues with the observability infrastructure:

1. Check this runbook first
2. Review logs: `docker-compose logs`  
3. Check GitHub issues: [SCU Explorer Issues](https://github.com/company/scu-explorer/issues)
4. Contact: scu-team@company.com

**Last Updated**: August 2025
**Version**: 1.0