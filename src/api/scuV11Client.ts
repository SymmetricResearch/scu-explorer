// src/api/scuV11Client.ts
import type { ResourceRequirementsV11, SCUResponseV11 } from '../types/scuV11';
import { CONFIG } from '../config';
import { joinUrl } from './joinUrl';

function toSnakeCase(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(toSnakeCase);
  }
  if (obj !== null && typeof obj === 'object') {
    const snakeObj: any = {};
    for (const [key, value] of Object.entries(obj)) {
      const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      snakeObj[snakeKey] = toSnakeCase(value);
    }
    return snakeObj;
  }
  return obj;
}

async function postJson<T>(url: string, body: unknown, headers: Record<string, string> = {}): Promise<T> {
  const fullUrl = url.startsWith('http') ? url : joinUrl(CONFIG.API_BASE_URL, url);
  const r = await fetch(fullUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const text = await r.text().catch(() => '');
    throw new Error(`HTTP ${r.status} ${r.statusText} – ${text}`);
  }
  const json = await r.json();
  // accept either {data: ...} or the payload itself
  return (json?.data ?? json) as T;
}

export class SCUV11Client {
  // WEM coefficient cache with TTL
  private wemCache = new Map<string, { value: number; ts: number }>();
  private readonly WEM_TTL_MS = 5 * 60 * 1000; // 5 minutes

  /** Get workload-specific WEM coefficient from the coefficients endpoint */
  private async getWorkloadWEM(workloadType: string): Promise<number> {
    const now = Date.now();
    const cached = this.wemCache.get(workloadType);
    
    // Return cached value if still valid
    if (cached && now - cached.ts < this.WEM_TTL_MS) {
      return cached.value;
    }

    try {
      const url = joinUrl(CONFIG.API_BASE_URL, `/v1/wem_coefficients?domain=${workloadType}`);
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        const value = Number(data?.coefficients?.[workloadType] ?? 1);
        
        // Cache the result
        this.wemCache.set(workloadType, { value, ts: now });
        return value;
      }
    } catch (e) {
      console.warn(`Failed to fetch WEM coefficient for ${workloadType}:`, e);
    }
    
    // Cache fallback value too
    this.wemCache.set(workloadType, { value: 1, ts: now });
    return 1;
  }

  /** Normalize any backend response into the legacy numeric shape the UI expects. */
  private async toLegacyShapeWithFallback(r: any, workloadType: string = 'general'): Promise<SCUResponseV11> {
    const effective = Number(r?.effective ?? r?.effective_scu ?? r?.effectiveScu ?? 0);
    const base = Number(r?.base ?? r?.base_scu ?? r?.baseScu ?? 0);
    let wem = Number(r?.multipliers?.wem ?? r?.wem ?? 1);
    const sf = Number(r?.multipliers?.sf ?? r?.sf ?? 1);
    
    // If WEM is placeholder 1.0, try to get workload-specific coefficient
    if (wem === 1.0) {
      wem = await this.getWorkloadWEM(workloadType);
    }
    
    return {
      specVersion: '1.1',
      coeffVersion: String(r?.metadata?.version ?? r?.metadata?.coeffVersion ?? 'unknown'),
      baseScuV1: base,
      effectiveScuV1: effective,
      components: r?.components ?? {},
      // FIXED: Return numeric values directly, not objects, with fallback logic
      wem: wem,
      sf: sf,
      baseScuV09: base,
      effectiveScuV09: effective,
    };
  }

  async calculateSCU(req: ResourceRequirementsV11): Promise<SCUResponseV11> {
    // Convert camelCase to snake_case for backend compatibility
    const workloadType = (req.workloadType || (req as any).workload_type || 'general').replace(/-/g, '_');
    const snakeCaseReq = {
      ...toSnakeCase(req),
      // Ensure core fields are properly mapped
      cpu_vcpu: req.vcpu || 0,
      mem_gb: req.memory || 0,
      // FIXED: Normalize workload type (convert hyphens to underscores)
      workload_type: workloadType
    };
    
    // Prefer v1.1
    try {
      const r: any = await postJson(`/v1.1/scu/effective`, snakeCaseReq, { 'X-SCU-Spec': '1.1' });
      return await this.toLegacyShapeWithFallback(r, workloadType);
    } catch (e) {
      // Fallback to v0.9
      const v09: any = await postJson(`/v0.9/scu/effective`, snakeCaseReq);
      return await this.toLegacyShapeWithFallback(v09, workloadType);
    }
  }

  // Keep backward compatibility
  async calculate(req: ResourceRequirementsV11): Promise<SCUResponseV11> {
    return this.calculateSCU(req);
  }
}