import { describe, it, expect } from 'vitest';
import { COMPONENTS_14, validate14 } from '../../types/componentsContract';

describe('v1.1 Component Contract', () => {
  it('has exactly 14 components', () => {
    expect(COMPONENTS_14).toHaveLength(14);
  });
  
  it('validates missing keys correctly', () => {
    const incomplete = { cpu: 1, mem: 1 };
    const missing = validate14(incomplete);
    expect(missing.length).toBeGreaterThan(0);
    expect(missing).toContain('storage');
  });
  
  it('validates complete component set', () => {
    const complete = Object.fromEntries(
      COMPONENTS_14.map(c => [c.key, 1])
    );
    const missing = validate14(complete);
    expect(missing).toHaveLength(0);
  });
  
  it('has all required component keys', () => {
    const expectedKeys = [
      'cpu', 'mem', 'storage', 'nvme',
      'net_ingress', 'net_egress', 'net_pps',
      'gpu_compute', 'gpu_vram', 'gpu_mem_bw', 'gpu_interconnect',
      'accel_compute', 'accel_mem', 'accel_interconnect'
    ];
    
    const actualKeys = COMPONENTS_14.map(c => c.key);
    expectedKeys.forEach(key => {
      expect(actualKeys).toContain(key);
    });
  });
});