/**
 * Runtime configuration for SCU Explorer
 * Prioritizes window.__SCU_CONFIG__ over build-time environment variables
 * This allows deployment-time configuration without rebuilding
 */

declare global {
  interface Window {
    __SCU_CONFIG__?: {
      API_BASE_URL?: string;
      [key: string]: any;
    };
  }
}

// Runtime config takes precedence over build-time config
export const API_BASE_URL = 
  (window as any).__SCU_CONFIG__?.API_BASE_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  '';

// Other configuration options can be added here
export const CONFIG = {
  API_BASE_URL,
  VERSION: import.meta.env.VITE_VERSION ?? 'development',
  NODE_ENV: import.meta.env.NODE_ENV ?? 'development',
  
  // Feature flags (can be overridden at runtime)
  FEATURES: {
    TELEMETRY_ENABLED: (window as any).__SCU_CONFIG__?.TELEMETRY_ENABLED ?? false,
    SCU_RANKING_V1: (window as any).__SCU_CONFIG__?.SCU_RANKING_V1 ?? false,
    PRICE_INDEX_LIVE: (window as any).__SCU_CONFIG__?.PRICE_INDEX_LIVE ?? false,
    
    // v1.1 Feature flags
    SCU_V1_1: (window as any).__SCU_CONFIG__?.SCU_V1_1 ?? false,
    MIG_PROFILES: (window as any).__SCU_CONFIG__?.MIG_PROFILES ?? false,
    PRECISION_CONTROLS: (window as any).__SCU_CONFIG__?.PRECISION_CONTROLS ?? false,
    ARCHITECTURE_TOGGLES: (window as any).__SCU_CONFIG__?.ARCHITECTURE_TOGGLES ?? false,
    COMPONENT_BREAKDOWN: (window as any).__SCU_CONFIG__?.COMPONENT_BREAKDOWN ?? false,
  },
} as const;

// Export individual values for convenience
export const { VERSION, NODE_ENV, FEATURES } = CONFIG;

// Debug helper for development
if (NODE_ENV === 'development') {
  console.log('🔧 SCU Explorer Config:', CONFIG);
}