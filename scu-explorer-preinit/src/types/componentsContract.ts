import { brand } from '../styles/brand.tokens';

export const COMPONENTS_14 = [
  { key: 'cpu',               label: 'CPU',               color: brand.color.cpu },
  { key: 'mem',               label: 'Memory',            color: brand.color.memory },
  { key: 'storage',           label: 'Storage (Network)', color: brand.color.storage },
  { key: 'nvme',              label: 'Storage (NVMe)',    color: brand.color.nvme },
  { key: 'net_ingress',       label: 'Network Ingress',   color: brand.color.netIngress },
  { key: 'net_egress',        label: 'Network Egress',    color: brand.color.netEgress },
  { key: 'net_pps',           label: 'Network PPS',       color: brand.color.netPps },
  { key: 'gpu_compute',       label: 'GPU Compute',       color: brand.color.gpuCompute },
  { key: 'gpu_vram',          label: 'GPU VRAM',          color: brand.color.gpuVram },
  { key: 'gpu_mem_bw',        label: 'GPU Mem BW',        color: brand.color.gpuBw },
  { key: 'gpu_interconnect',  label: 'GPU Interconnect',  color: brand.color.gpuInterconnect },
  { key: 'accel_compute',     label: 'Accel Compute',     color: brand.color.accelCompute },
  { key: 'accel_mem',         label: 'Accel Memory',      color: brand.color.accelMem },
  { key: 'accel_interconnect',label: 'Accel Interconnect',color: brand.color.accelInterconnect },
] as const;

export type ComponentKey14 = typeof COMPONENTS_14[number]['key'];

export function validate14(components: Record<string, number | undefined>): string[] {
  const keys = new Set(Object.keys(components));
  const missing = COMPONENTS_14.filter(c => !keys.has(c.key)).map(c => c.key);
  return missing;
}