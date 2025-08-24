// src/api/scuV11Client.ts
import type { ResourceRequirementsV11, SCUResponseV11 } from '../types/scuV11';

function cfgBaseUrl(): string {
  return window.__SCU_CONFIG__?.API_BASE_URL || '';
}

async function postJson<T>(url: string, body: unknown, headers: Record<string, string> = {}): Promise<T> {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const text = await r.text().catch(() => '');
    throw new Error(`HTTP ${r.status} ${r.statusText} – ${text}`);
  }
  return r.json() as Promise<T>;
}

export class SCUV11Client {
  async calculateSCU(req: ResourceRequirementsV11): Promise<SCUResponseV11> {
    const base = cfgBaseUrl();
    // Prefer v1.1
    try {
      return await postJson<SCUResponseV11>(`${base}/v1.1/scu/effective`, req, { 'X-SCU-Spec': '1.1' });
    } catch (e) {
      // Fallback to v0.9 (shape differs; surface minimum compatible fields)
      const v09 = await postJson<any>(`${base}/v0.9/scu/effective`, req);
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