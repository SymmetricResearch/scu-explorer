// src/api/scuV11Client.ts
import type { ResourceRequirementsV11, SCUResponseV11 } from '../types/scuV11';
import { API_BASE_URL } from '../config';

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
  const r = await fetch(url, {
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
  async calculateSCU(req: ResourceRequirementsV11): Promise<SCUResponseV11> {
    // Convert camelCase to snake_case for backend compatibility
    const snakeCaseReq = toSnakeCase(req);
    
    // Prefer v1.1
    try {
      const r: any = await postJson(`${API_BASE_URL}/v1.1/scu/effective`, snakeCaseReq, { 'X-SCU-Spec': '1.1' });
      return {
        specVersion: '1.1',
        coeffVersion: String(r?.metadata?.version ?? 'unknown'),
        baseScuV1: Number(r.base ?? r.base_scu ?? 0),
        effectiveScuV1: Number(r.effective ?? r.effective_scu ?? 0),
        components: r.components ?? {},
        wem: r.multipliers ?? {},
        sf: r.multipliers ?? {},
        baseScuV09: Number(r.base ?? r.base_scu ?? 0),
        effectiveScuV09: Number(r.effective ?? r.effective_scu ?? 0),
      };
    } catch (e) {
      // Fallback to v0.9 (shape differs; surface minimum compatible fields)
      const v09 = await postJson<any>(`${API_BASE_URL}/v0.9/scu/effective`, snakeCaseReq);
      return {
        specVersion: '1.1',
        coeffVersion: String(v09?.coeffVersion ?? 'unknown'),
        baseScuV1: Number(v09?.base_scu ?? v09?.baseScu ?? 0),
        effectiveScuV1: Number(v09?.effective_scu ?? v09?.effectiveScu ?? 0),
        components: {},
        wem: {},
        sf: {},
        baseScuV09: Number(v09?.base_scu ?? v09?.baseScu ?? 0),
        effectiveScuV09: Number(v09?.effective_scu ?? v09?.effectiveScu ?? 0),
      };
    }
  }

  // Keep backward compatibility
  async calculate(req: ResourceRequirementsV11): Promise<SCUResponseV11> {
    return this.calculateSCU(req);
  }
}