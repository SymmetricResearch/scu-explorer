/**
 * Runtime configuration for SCU Explorer
 * Prioritizes window.__SCU_CONFIG__ over build-time environment variables
 * This allows deployment-time configuration without rebuilding
 */

// ensure the runtime config loads AFTER this module if used
declare global {
  interface Window { __SCU_CONFIG__?: any }
}

const isDev =
  import.meta.env.MODE === 'development' ||
  location.port === '3000' ||
  location.hostname === '127.0.0.1';

const fromWindow = () => (typeof window !== 'undefined' ? window.__SCU_CONFIG__ ?? {} : {});

// FIXED: Proper fallback chain for dev mode
export const API_BASE_URL: string = isDev
  ? (fromWindow().API_BASE_URL ?? import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8005' ?? '')
  : (fromWindow().API_BASE_URL ?? import.meta.env.VITE_API_BASE_URL ?? '');

// merge defaults + runtime flags safely
export const FEATURES = {
  TELEMETRY_ENABLED: true,
  SCU_RANKING_V1: true,
  CALIBRATION_MONITOR: true,
  ERROR_BREADCRUMBS: true,
  INTENT_CLASSIFIER: true,
  ...(fromWindow().FEATURES ?? {})
};

export const VERSION = isDev ? 'development' : (fromWindow().VERSION ?? 'production');
export const NODE_ENV = import.meta.env.NODE_ENV ?? 'development';

export const CONFIG = {
  API_BASE_URL,
  VERSION,
  NODE_ENV,
  FEATURES,
} as const;

// Debug helper for development
if (NODE_ENV === 'development') {
  console.log('🔧 SCU Explorer Config:', CONFIG);
}