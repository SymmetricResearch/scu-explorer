# 🚨 URGENT: Scaling Curve Analysis Error Fix

## Error Details
```
Cannot read properties of undefined (reading 'fullResponse')
```

## Root Cause
The SF curve analysis query is trying to access `.fullResponse` on an undefined response object when the API returns undefined or fails.

## Immediate Fixes

### 1. Quick Hot-Patch (Global Error Boundary)
Add this line to your `GlobalErrorBoundary.tsx` or main error handler:

```tsx
if (error?.message?.includes("fullResponse")) {
  return (
    <div className="error-fallback">
      <h3>Scaling Factor Analysis Temporarily Unavailable</h3>
      <p>The scaling curve analysis is currently experiencing issues. Please try refreshing or contact support.</p>
      <button onClick={() => window.location.reload()}>Refresh Page</button>
    </div>
  );
}
```

### 2. Permanent Fix (Query Hook Guard)
Update your SF query hook with defensive programming:

```tsx
// In useSFQuery.ts or similar
const { data: sfData } = useQuery(['sfParams', key], fetcher, {
  select: (res) => {
    // Guard against undefined or 204 responses
    if (!res || !res.fullResponse) {
      console.warn('SF curve data unavailable:', res);
      return undefined;
    }
    return res.fullResponse;
  },
  retry: 2,
  staleTime: 5 * 60 * 1000,
  throwOnError: false,  // Prevents unhandled rejection bubbling
});

// In your component
if (!sfData) {
  return (
    <div className="sf-analysis-unavailable">
      <span>⚠️ Scaling factor analysis temporarily unavailable</span>
      <button onClick={() => refetch()}>Retry</button>
    </div>
  );
}
```

### 3. Backend API Fix
Ensure your `/v1/sf_curve_params` endpoint always returns a structured response:

```python
@router.post("/sf_curve_params")
async def get_sf_curve_params(request: SFCurveRequest):
    try:
        # Your existing logic
        return SFCurveResponse(...)
    except Exception as e:
        # Return structured error instead of 404/500
        return SFCurveResponse(
            status="error",
            message="SF parameters unavailable for this workload",
            params=None,
            k=2.0,  # Safe defaults
            C=6.0,
            baseline=0.85
        )
```

## Quick Validation Commands
```bash
# Test the SF endpoint directly
curl -X POST http://localhost:3001/v1/sf_curve_params \
  -H "Content-Type: application/json" \
  -d '{"workload_type": "ai.training", "topology": "fat-tree"}'

# Check if it returns proper JSON structure
```

## Monitoring
Add this alert to catch future issues:
```yaml
# Grafana Alert
sf_param_errors = rate(sf_param_requests_total{status!="200"}[5m]) > 0.02
```

## Next Steps
1. Apply the hot-patch immediately to stop crashes
2. Deploy the permanent query guard fix
3. Verify backend returns structured errors
4. Monitor SF endpoint success rates

This should resolve the scaling curve analysis error and prevent future crashes.