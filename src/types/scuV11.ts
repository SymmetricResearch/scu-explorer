// src/types/scuV11.ts
export type Arch = 'x86_64' | 'arm64';
export type Precision = 'fp32' | 'fp16' | 'bf16' | 'fp8' | 'int8';
export type StorageKind = 'ephemeral_nvme' | 'network_block';

export interface ResourceRequirementsV11 {
  // v0.9 core
  vcpu: number;
  memory: number;
  workloadType?: string;

  // v1.1 extensions
  gpu_type?: string;
  gpu_count?: number;
  gpu_mig_profile?: string;
  precision?: Precision;
  architecture?: Arch;
  storage_kind?: StorageKind;

  storage_iops?: number;
  storage_throughput_mbps?: number;
  network_ingress_gbps?: number;
  network_egress_gbps?: number;
}

export interface ComponentsV11 {
  cpu?: number;
  mem?: number;
  storage?: number;
  nvme?: number;
  net_ingress?: number;
  net_egress?: number;
  net_pps?: number;
  gpu_compute?: number;
  gpu_vram?: number;
  gpu_mem_bw?: number;
  gpu_interconnect?: number;
  accel_compute?: number;
  accel_mem?: number;
  accel_interconnect?: number;
  // Allow future keys safely:
  [k: string]: number | undefined;
}

// Keep Components14 for backward compat
export type Components14 = ComponentsV11;

export interface SCUResponseV11 {
  // v1.1
  specVersion: '1.1';
  coeffVersion: string;
  baseScuV1: number;
  effectiveScuV1: number;
  components: ComponentsV11;
  wem: Record<string, number>;
  sf: Record<string, number>;

  // v0.9 compatibility
  baseScuV09?: number;
  effectiveScuV09?: number;
  base_scu?: number;
  effective_scu?: number;
}

export interface SCUCalculationViewModel {
  base: number;
  effective: number;
  components: ComponentsV11;
  coeffVersion: string;
  specVersion: string;
  // WEM and SF from v1.1 responses
  wem?: Record<string, number>;
  sf?: Record<string, number>;
  // optional UX fields:
  usedFallback?: boolean;
  responseMs?: number;
}