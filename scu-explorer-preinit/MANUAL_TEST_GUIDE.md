# Manual Test Guide for SF Analysis Fix (BUG-01)

## Quick Verification Steps

1. **Open the SCU Explorer**
   ```
   http://localhost:8005
   ```

2. **Configure basic settings**
   - Set vCPU: 8
   - Set Memory: 32 GB
   - Select Workload: "training"

3. **Open the SF Analysis Tab**
   - Look for buttons/tabs with text like:
     - "Scaling Factor"
     - "SF Analysis" 
     - "SF Curve"
   - Click to open the scaling factor analysis

4. **Verify no console errors**
   - Open browser developer tools (F12)
   - Check Console tab
   - Should NOT see errors like:
     ```
     Cannot read properties of undefined (reading 'fullResponse')
     ```

5. **Verify SF curve renders**
   - Should see scaling factor parameters displayed
   - Should see a chart or curve visualization
   - Should see values like k=1.8, C=4.5, baseline=0.92

## Expected Behavior

- ✅ SF Analysis tab opens without crashing
- ✅ No console errors about 'fullResponse'
- ✅ SF curve parameters are displayed
- ✅ Chart/visualization renders correctly

## Troubleshooting

If you still see issues:

1. Check the console for our adapter logs:
   ```
   SF curve params adapted: {...}
   ```

2. Verify the global adapter is available:
   ```javascript
   // In browser console:
   console.log(window.__SF_ADAPTER__);
   ```

3. Check if the API response includes fullResponse:
   ```bash
   curl -X POST http://localhost:8005/v1/sf_curve_params \
     -H "Content-Type: application/json" \
     -d '{"workload_type": "training"}'
   ```

## Fixed Issues

- ✅ BUG-01: SF Analysis Null Reference error resolved
- ✅ Frontend now handles both old and new API response formats
- ✅ Non-breaking compatibility with existing API structure
- ✅ Graceful fallback for undefined/error responses