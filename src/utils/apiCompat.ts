/**
 * API compatibility utilities for graceful degradation
 */
import { CONFIG } from '../config';
import { joinUrl } from '../api/joinUrl';

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  fallback?: boolean;
}

/**
 * Safe API fetch with fallback handling
 */
export async function safeFetch<T = any>(
  url: string, 
  options: RequestInit = {},
  fallbackData?: T
): Promise<ApiResponse<T>> {
  try {
    // FIXED: Use joinUrl to construct full URL
    const fullUrl = url.startsWith('http') ? url : joinUrl(CONFIG.API_BASE_URL, url);
    const response = await fetch(fullUrl, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    return { data };
  } catch (error) {
    console.warn(`API call failed: ${url}`, error);
    
    if (fallbackData !== undefined) {
      return { 
        data: fallbackData, 
        fallback: true,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    return { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Centralized GET request
 */
export async function apiGet<T = any>(
  path: string,
  fallbackData?: T
): Promise<ApiResponse<T>> {
  return safeFetch(path, { method: 'GET' }, fallbackData);
}

/**
 * Centralized POST request
 */
export async function apiPost<T = any>(
  path: string,
  body: any,
  fallbackData?: T
): Promise<ApiResponse<T>> {
  return safeFetch(path, {
    method: 'POST',
    body: JSON.stringify(body)
  }, fallbackData);
}

/**
 * Retry API call with exponential backoff
 */
export async function retryFetch<T = any>(
  url: string,
  options: RequestInit = {},
  maxRetries: number = 3
): Promise<ApiResponse<T>> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const fullUrl = url.startsWith('http') ? url : joinUrl(CONFIG.API_BASE_URL, url);
      const response = await fetch(fullUrl, options);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const data = await response.json();
      return { data };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');
      
      if (attempt < maxRetries - 1) {
        // Wait with exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100));
      }
    }
  }

  return { 
    error: `Failed after ${maxRetries} attempts: ${lastError?.message}` 
  };
}

/**
 * Fallback data for when APIs are unavailable
 */
export const fallbackData = {
  priceIndex: {
    data: [],
    metadata: {
      domain: 'general',
      providers: ['aws', 'azure', 'gcp'],
      fallback: true,
      updated_at: new Date().toISOString()
    }
  },
  
  marketplace: {
    tickers: [],
    metadata: {
      fallback: true,
      updated_at: new Date().toISOString()
    }
  },

  instanceScu: {
    provider: 'unknown',
    instance_type: 'unknown', 
    scu_value: 0,
    hardware_specs: {},
    components: {},
    metadata: {
      fallback: true,
      calculated_at: new Date().toISOString()
    }
  },

  sfCurve: {
    status: 'ok',
    k: 1.8,
    C: 4.5,
    baseline: 0.92,
    workload_type: 'general',
    topology: 'fat-tree',
    nodes: 1
  }
};