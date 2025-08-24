// API Redirect Script
// This script intercepts fetch requests and redirects them to the unified API server

(function() {
    'use strict';
    
    console.log('🔧 SCU Explorer API Redirect - Redirecting API calls to port 8005');
    
    // Store the original fetch function
    const originalFetch = window.fetch;
    
    // Override the fetch function
    window.fetch = function(url, options = {}) {
        // Check if this is an API call to any old server ports
        if (typeof url === 'string' && (
            url.includes('localhost:3001') || 
            url.includes('localhost:3003') || 
            url.startsWith('/v0.9/') || 
            url.startsWith('/v1/')
        )) {
            // Redirect to the unified server
            let newUrl = url;
            
            // Handle relative URLs
            if (url.startsWith('/')) {
                newUrl = `http://localhost:8005${url}`;
            }
            // Handle absolute URLs pointing to old ports
            else if (url.includes('localhost:3001')) {
                newUrl = url.replace('localhost:3001', 'localhost:8005');
            }
            else if (url.includes('localhost:3003')) {
                newUrl = url.replace('localhost:3003', 'localhost:8005');
            }
            
            console.log(`🔄 Redirecting API call: ${url} → ${newUrl}`);
            
            // Ensure CORS headers are included
            const newOptions = {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                }
            };
            
            return originalFetch(newUrl, newOptions);
        }
        
        // For non-API calls, use the original fetch
        return originalFetch(url, options);
    };
    
    console.log('✅ API redirect enabled - All API calls will go to localhost:8005');
})();