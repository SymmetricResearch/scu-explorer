# SCU Explorer API Contract Documentation

## Version: v0.9.6-t1-demo
**Status**: Production Ready  
**Last Updated**: 2025-08-10

## 🎯 Contract Decision: Flat Schema Structure

After comprehensive integration testing and debugging, we have **locked the flat schema structure** for the `/v1/calculate-scu` microservice endpoint. This decision provides:

1. **Simplicity**: Single-level JSON reduces complexity
2. **Compatibility**: Works seamlessly with existing legacy endpoints
3. **Performance**: Faster parsing and validation
4. **Maintainability**: Easier to document and test

## 📋 API Endpoints

### 1. SCU Calculation Microservice

**Endpoint**: `/v1/calculate-scu`  
**Methods**: POST, GET  
**Content-Type**: application/json

#### Request Schema (Flat Structure - LOCKED)

```typescript
interface SCUCalcRequest {
  vcpu: number;           // Required, >= 1
  memory: number;         // Required, > 0 (in GB)
  workload_type?: string; // Optional, default: "general"
  runtime_hours?: number; // Optional, default: 1.0
  gpu_count?: number;     // Optional, default: 0
}
```

**Example Request**:
```json
{
  "vcpu": 4,
  "memory": 16,
  "workload_type": "ml-training",
  "runtime_hours": 24,
  "gpu_count": 2
}
```

#### Response Schema

```typescript
interface SCUCalcResponse {
  status: "success" | "error";
  effective_scu: number;
  fullResponse: {
    base_scu: number;
    wem: number;        // Workload Efficiency Multiplier
    sf: number;         // Scaling Factor
    calculation_time_ms: number;
  };
  error_message?: string; // Only present if status="error"
}
```

**Example Response**:
```json
{
  "status": "success",
  "effective_scu": 9.6968,
  "fullResponse": {
    "base_scu": 12.4,
    "wem": 0.85,
    "sf": 0.92,
    "calculation_time_ms": 1
  }
}
```

### 2. Scaling Factor Curve Parameters

**Endpoint**: `/v1/sf_curve_params`  
**Methods**: POST, GET  
**Content-Type**: application/json

#### Request Schema

```typescript
interface SFCurveRequest {
  workload_type?: string; // Optional, default: "general"
  topology?: string;      // Optional, default: "fat-tree"
  nodes?: number;         // Optional, default: 1
}
```

#### Response Schema (Zod-Compatible)

```typescript
interface SFCurveResponse {
  status: "success" | "error";
  message: string;
  workload_type: string;
  topology: string;
  nodes: number;
  parameters: {
    k: number;        // Range: [1.0, 3.0]
    C: number;        // Positive number
    baseline: number; // Range: (0, 1]
  };
  // Flat copies for backward compatibility
  k: number;
  C: number;
  baseline: number;
}
```

### 3. Legacy SCU Calculation (Maintained for Compatibility)

**Endpoint**: `/v0.9/effective_scu`  
**Method**: POST  
**Content-Type**: application/json

#### Request Schema

```typescript
interface LegacySCURequest {
  vcpu: number;
  memory: number;
  domain?: string;        // Optional
  workload_type?: string; // Optional
}
```

#### Response Schema

```typescript
interface LegacySCUResponse {
  effective_scu: number;
  fullResponse?: {
    base_scu: number;
    wem: number;
    sf: number;
  };
}
```

## 🔒 Contract Guarantees

### Response Time SLAs
- Health endpoint: < 100ms
- SCU calculation: < 500ms (P95)
- SF curve params: < 200ms (P95)
- Overall API: < 2000ms (P99)

### Data Validation Rules
1. **SCU Values**: Always positive, never zero
2. **WEM Range**: 0 < WEM ≤ 1.0
3. **SF Range**: 0 < SF ≤ 1.0
4. **K Parameter**: 1.0 ≤ k ≤ 3.0
5. **Baseline**: 0 < baseline ≤ 1.0

### Error Handling
- **422**: Invalid request payload structure
- **400**: Invalid parameter values
- **500**: Internal calculation error
- **503**: Service temporarily unavailable

## 🚀 Frontend Integration

### Redux Store Integration

The frontend SCU slice (`src/store/slices/scuSlice.ts`) expects the flat structure:

```javascript
// Request payload construction
const requestPayload = {
  vcpu: requirements.vcpu,
  memory: requirements.memory,
  workload_type: requirements.workloadType || 'general',
  runtime_hours: requirements.runtime_hours || 1,
  gpu_count: requirements.gpu_count || 0
};

// Response handling
if (data.status === 'success' && data.fullResponse) {
  return {
    effective_scu: data.effective_scu || 0,
    base_scu: data.fullResponse.base_scu || 0,
    wem: data.fullResponse.wem || 0,
    sf: data.fullResponse.sf || 0,
    calculation_time_ms: data.fullResponse.calculation_time_ms || 0
  };
}
```

### Environment Configuration

```bash
# Required environment variable
VITE_API_BASE_URL=http://localhost:8005
```

## 📊 Validation & Testing

### CI Validation Script

The `scripts/ci-never-again.sh` script validates:
- ✅ All endpoints return correct status codes
- ✅ Response structures match schemas
- ✅ Required fields are present
- ✅ Value ranges are respected
- ✅ Performance SLAs are met

### Manual Testing

```bash
# Test microservice endpoint
curl -X POST http://localhost:8005/v1/calculate-scu \
  -H 'Content-Type: application/json' \
  -d '{"vcpu":4,"memory":16,"workload_type":"general"}'

# Test SF curve params
curl "http://localhost:8005/v1/sf_curve_params?workload_type=general&topology=fat-tree&nodes=1"

# Test legacy endpoint
curl -X POST http://localhost:8005/v0.9/effective_scu \
  -H 'Content-Type: application/json' \
  -d '{"vcpu":4,"memory":16}'
```

## 🔮 Future Considerations

While the flat schema is **locked for v0.9.6**, future versions may introduce:

1. **Typed Domain Inference**: Automatic workload type detection based on resource patterns
2. **Nested Hardware Specs**: Optional nested structure for GPU configurations
3. **Batch Processing**: Multiple SCU calculations in single request
4. **WebSocket Support**: Real-time SCU updates for dynamic workloads
5. **GraphQL Interface**: Flexible query structure for complex scenarios

However, these would be **additional endpoints** to maintain backward compatibility.

## 📝 Migration Notes

### From Nested to Flat Structure

If migrating from a nested structure, transform:

```javascript
// OLD (nested)
{
  hardware: {
    cpu_cores: 4,
    memory_gb: 16
  },
  workload: {
    workload_type: "general"
  }
}

// NEW (flat)
{
  vcpu: 4,
  memory: 16,
  workload_type: "general"
}
```

## ✅ Contract Status

This API contract is **LOCKED** for the v0.9.6-t1-demo release. Any changes would require:
1. Major version bump
2. Migration guide
3. Backward compatibility layer
4. Frontend update coordination

---

**Contact**: For API contract questions or change requests, please file an issue in the GitHub repository.