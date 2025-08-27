import { ComponentDef, GpuSkuProfiles, PrecisionOption, ArchitectureOption, BrandTokens, SCUDynamicConfig } from '../types/scuConfig';

// Use window.__SCU_CONFIG__ if available, fallback to localhost
const getApiBase = () => {
  const config = (window as any).__SCU_CONFIG__;
  return config?.API_BASE_URL || import.meta.env.VITE_API_BASE || 'http://localhost:8005';
};

export class ConfigApiError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'ConfigApiError';
  }
}

interface ConfigResponse<T> {
  updated_at: string;
  sha256: string;
  data: T;
}

async function apiGet<T>(endpoint: string): Promise<ConfigResponse<T>> {
  const url = `${getApiBase()}/v1.1/config${endpoint}`;
  const cacheKey = `etag:${endpoint}`;
  const dataKey = `cache:${endpoint}`;
  
  try {
    // Get cached ETag
    const etag = sessionStorage.getItem(cacheKey);
    const headers: HeadersInit = {};
    if (etag) {
      headers['If-None-Match'] = etag;
    }
    
    const response = await fetch(url, { headers });
    
    // Handle 304 Not Modified
    if (response.status === 304) {
      const cached = sessionStorage.getItem(dataKey);
      if (cached) {
        return JSON.parse(cached);
      }
    }
    
    if (!response.ok) {
      if (response.status === 404) {
        throw new ConfigApiError('Dynamic config not enabled (SCU_DYNAMIC flag off)');
      }
      throw new ConfigApiError(`API error: ${response.status} ${response.statusText}`);
    }
    
    const json = await response.json();
    
    // accept either {data: ...} or the payload itself
    const data = json?.data ?? json;
    
    // Cache ETag and data
    const newEtag = response.headers.get('ETag');
    if (newEtag) {
      sessionStorage.setItem(cacheKey, newEtag);
    }
    sessionStorage.setItem(dataKey, JSON.stringify(data));
    
    return data;
  } catch (error) {
    if (error instanceof ConfigApiError) {
      throw error;
    }
    throw new ConfigApiError('Failed to fetch config', error as Error);
  }
}

export async function fetchComponents(): Promise<ComponentDef[]> {
  const response = await apiGet<ComponentDef[]>('/components');
  return Array.isArray(response) ? response : (response as any).data ?? [];
}

export async function fetchGpuTypes(): Promise<any[]> {
  const response = await apiGet<any[]>('/gpu-types');
  return Array.isArray(response) ? response : (response as any).data ?? [];
}

export async function fetchPrecisions(): Promise<PrecisionOption[]> {
  const response = await apiGet<PrecisionOption[]>('/precisions');
  return Array.isArray(response) ? response : (response as any).data ?? [];
}

export async function fetchArchitectures(): Promise<ArchitectureOption[]> {
  const response = await apiGet<ArchitectureOption[]>('/architectures');
  return Array.isArray(response) ? response : (response as any).data ?? [];
}

export async function fetchBrand(): Promise<BrandTokens> {
  const response = await apiGet<BrandTokens>('/brand');
  return response as BrandTokens;
}

export async function fetchFullConfig(): Promise<SCUDynamicConfig> {
  try {
    const [compResp, gpuResp, precResp, archResp, brandResp] = await Promise.all([
      apiGet<ComponentDef[]>('/components'),
      apiGet<any[]>('/gpu-types'),
      apiGet<PrecisionOption[]>('/precisions'),
      apiGet<ArchitectureOption[]>('/architectures'),
      apiGet<BrandTokens>('/brand')
    ]);

    // guard: never call .forEach on undefined
    const safeForEach = <T>(v: unknown, fn: (t: T) => void) => { 
      Array.isArray(v) && v.forEach(fn as any); 
    };

    // Convert GPU types response to GpuSkuProfiles format
    const gpuTypes: GpuSkuProfiles = {};
    safeForEach(gpuResp, (gpu: any) => {
      gpuTypes[gpu.sku] = (gpu.mig_profiles || []).map((mig: any) => ({
        key: mig.name,
        label: `${mig.name} (${mig.description || ''})`,
        compute_fraction: mig.gpu_fraction || 0,
        vram_fraction: mig.gpu_memory_gb ? mig.gpu_memory_gb / (gpu.vram_gb || 80) : 0,
        mem_bw_fraction: mig.gpu_fraction || 0,
        interconnect_fraction: mig.gpu_fraction || 0
      }));
    });

    return {
      components: compResp,
      gpuTypes,
      precisions: precResp,
      architectures: archResp,
      brand: brandResp,
      meta: {
        specVersion: 'v1.1',
        coeffSha256: (compResp as any).sha256
      }
    };
  } catch (error) {
    throw new ConfigApiError('Failed to fetch full config', error as Error);
  }
}