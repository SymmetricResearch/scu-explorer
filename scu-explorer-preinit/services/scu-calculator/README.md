# SCU Calculator Microservice

A production-ready microservice for calculating Standard Compute Units (SCU) with research-grade accuracy. Provides transparent **SCU = RawSCU × WEM × SF** calculations integrating sophisticated algorithms from the SCU research project.

## Features

### 🔬 Research-Grade Accuracy
- **Transparent Formula**: Complete breakdown of SCU = RawSCU × WEM × SF calculations
- **WEM Components**: Instruction, Allocation, Memory, and Orchestration efficiency factors
- **Confidence Intervals**: Statistical uncertainty bounds (±X%) with variance reporting
- **GPU Acceleration**: Support for V100, A100, K80, T4 with type-specific multipliers

### 🚀 Production Performance
- **Sub-200ms Latency**: P95 response times under 200ms target
- **Redis Caching**: 15-minute TTL for expensive calculations
- **Horizontal Scaling**: Stateless design for container orchestration
- **Health Monitoring**: Built-in health checks and metrics endpoints

### 🌐 Multi-Cloud Support
- **Instance Catalog**: 50+ precomputed AWS, Azure, GCP instances
- **Workload Intelligence**: Domain-specific calculations (AI, HPC, Web, Database, General)
- **Cluster Scaling**: Multi-node efficiency with topology awareness
- **Configuration-Driven**: YAML/JSON coefficients for transparency

## Quick Start

### Docker Deployment (Recommended)

```bash
# Clone repository
git clone <repository-url>
cd scu-explorer/services/scu-calculator

# Start services
docker-compose up -d

# Check health
curl http://localhost:8003/health
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Set environment variables
export SCU_REDIS_HOST=localhost
export SCU_REDIS_PORT=6379

# Start service
python -m app.main
```

## API Endpoints

### Core Calculation

#### `POST /v1/calculate-scu`
Calculate SCU for custom hardware specifications.

```bash
curl -X POST "http://localhost:8003/v1/calculate-scu" \
  -H "Content-Type: application/json" \
  -d '{
    "hardware": {
      "cpu_cores": 8,
      "memory_gb": 32,
      "gpu_count": 1,
      "gpu_type": "V100",
      "gpu_memory_gb": 16
    },
    "workload": {
      "workload_type": "ai.training",
      "runtime_hours": 4.0,
      "tolerance_level": 0.95
    }
  }'
```

**Response:**
```json
{
  "request_id": "uuid-123",
  "success": true,
  "scu_breakdown": {
    "raw_scu": 8.75,
    "wem": 0.88,
    "wem_components": {
      "instruction_efficiency": 0.92,
      "allocation_efficiency": 0.88,
      "memory_efficiency": 0.85,
      "orchestration_efficiency": 0.90
    },
    "scaling_factor": 0.92,
    "final_scu": 7.08,
    "variance_percentage": 8.5,
    "confidence_interval": 0.95
  },
  "confidence_interval": {
    "lower_bound": 6.48,
    "upper_bound": 7.68,
    "confidence_level": 0.95
  },
  "performance": {
    "calculation_time_ms": 45,
    "cache_hit": false,
    "model_version": "v1.0.0"
  }
}
```

#### `GET /v1/instance-scu/{provider}/{instance_type}`
Get precomputed SCU values for known cloud instances.

```bash
curl "http://localhost:8003/v1/instance-scu/aws/p3.2xlarge?workload_type=ai.training"
```

### Instance Catalog

#### `GET /v1/instances`
List available instances in the catalog.

```bash
# All instances
curl "http://localhost:8003/v1/instances"

# GPU instances only
curl "http://localhost:8003/v1/instances?gpu_only=true"

# Specific provider
curl "http://localhost:8003/v1/instances?provider=aws"
```

#### `GET /v1/similar-instances`
Find instances with similar hardware specifications.

```bash
curl "http://localhost:8003/v1/similar-instances?cpu_cores=8&memory_gb=32&gpu_count=1"
```

### Batch Processing

#### `POST /v1/calculate-scu/batch`
Calculate SCU for multiple configurations in a single request.

```bash
curl -X POST "http://localhost:8003/v1/calculate-scu/batch" \
  -H "Content-Type: application/json" \
  -d '{
    "calculations": [
      {
        "hardware": {"cpu_cores": 4, "memory_gb": 16, "gpu_count": 0, "gpu_memory_gb": 0},
        "workload": {"workload_type": "general"}
      },
      {
        "hardware": {"cpu_cores": 8, "memory_gb": 32, "gpu_count": 1, "gpu_type": "V100", "gpu_memory_gb": 16},
        "workload": {"workload_type": "ai.training"}
      }
    ]
  }'
```

### Monitoring

#### `GET /health`
Service health check with dependency status.

#### `GET /v1/metrics`
Performance metrics and statistics.

#### `GET /v1/cache/stats`
Redis cache performance statistics.

## Configuration

### Environment Variables

```bash
# Service settings
SCU_HOST=0.0.0.0
SCU_PORT=8003
SCU_DEBUG=false

# Redis settings
SCU_REDIS_HOST=localhost
SCU_REDIS_PORT=6379
SCU_REDIS_DB=2
SCU_REDIS_TTL_SECONDS=900

# Performance settings
SCU_TARGET_P95_LATENCY_MS=200
SCU_MAX_BATCH_SIZE=100
SCU_CACHE_ENABLED=true

# Model settings
SCU_MODEL_VERSION=v1.0.0
SCU_BASELINE_REFERENCE=NVIDIA_V100_40GB
```

### Configuration Files

- `config/coeff_v1.json` - WEM coefficients by domain
- `config/scu_defaults.yml` - GPU multipliers and base factors
- `data/instance_catalog.json` - Precomputed instance data

## Workload Types

| Type | Description | Use Cases |
|------|-------------|-----------|
| `general` | General-purpose mixed workloads | Web apps, APIs, general computing |
| `ai.training` | ML model training workloads | Deep learning, neural networks |
| `ai.inference` | ML inference workloads | Model serving, real-time predictions |
| `hpc` | High-performance computing | Simulations, scientific computing |
| `web` | Web serving workloads | HTTP servers, web applications |
| `database` | Database workloads | SQL/NoSQL databases, data stores |
| `batch` | Batch processing | ETL pipelines, data processing |

## Performance Targets

- **P95 Latency**: < 200ms for single calculations
- **Throughput**: > 1000 calculations/minute
- **Cache Hit Rate**: > 80% for repeated calculations
- **Availability**: 99.9% uptime with graceful degradation

## Development

### Running Tests

```bash
# Unit tests
pytest tests/ -v

# Integration tests
pytest tests/test_api_endpoints.py -v

# Performance tests
pytest tests/test_performance.py -v

# Coverage report
pytest --cov=app tests/
```

### Code Quality

```bash
# Format code
black app/ tests/

# Sort imports
isort app/ tests/

# Type checking
mypy app/

# Linting
flake8 app/ tests/
```

## Architecture

### Service Components

```
┌─────────────────────────────────────────────────────────────┐
│                    SCU Calculator API                       │
├─────────────────────────────────────────────────────────────┤
│  FastAPI Routes │ Pydantic Models │ OpenAPI Docs            │
├─────────────────────────────────────────────────────────────┤
│        SCU Calculation Service │ Instance Lookup Service    │
├─────────────────────────────────────────────────────────────┤
│              Redis Cache Service │ Configuration Manager    │
├─────────────────────────────────────────────────────────────┤
│  Research Algorithms │ WEM Components │ Confidence Analysis │
└─────────────────────────────────────────────────────────────┘
```

### Calculation Flow

1. **Request Validation**: Pydantic models validate input parameters
2. **Cache Check**: Redis lookup for previously computed results
3. **Raw SCU Calculation**: Hardware specifications → base SCU value
4. **WEM Calculation**: Workload-specific efficiency components
5. **Scaling Factor**: Diminishing returns and cluster effects
6. **Final SCU**: SCU = RawSCU × WEM × SF
7. **Confidence Analysis**: Statistical uncertainty quantification
8. **Response Caching**: Store result for future requests

## Deployment

### Production Checklist

- [ ] Redis cluster configured with persistence
- [ ] Environment variables set for production
- [ ] Health checks configured in load balancer
- [ ] Monitoring and alerting set up
- [ ] Log aggregation configured
- [ ] Resource limits set (CPU/memory)
- [ ] Network policies configured
- [ ] SSL/TLS certificates installed

### Scaling Considerations

- **Horizontal Scaling**: Stateless design supports multiple replicas
- **Redis Scaling**: Use Redis Cluster for high availability
- **Load Balancing**: Round-robin or least-connections
- **Resource Allocation**: 2 CPU cores, 4GB RAM per instance recommended

## Troubleshooting

### Common Issues

1. **Redis Connection Failed**
   - Check Redis host/port configuration
   - Verify network connectivity
   - Service runs in degraded mode without cache

2. **High Latency**
   - Check Redis cache hit rate
   - Monitor CPU/memory usage
   - Verify network latency to Redis

3. **Instance Not Found**
   - Check instance catalog completeness
   - Verify provider/instance_type spelling
   - Update catalog with missing instances

### Monitoring Metrics

- Request rate and latency percentiles
- Cache hit rate and Redis performance
- Error rates by endpoint
- Resource utilization (CPU, memory)
- Instance catalog usage statistics

## License

Licensed under the terms of the SCU research project.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes with tests
4. Submit a pull request

For issues or questions, please open an issue in the repository.