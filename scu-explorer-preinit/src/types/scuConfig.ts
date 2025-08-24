export interface ComponentDef {
  key: string;
  label: string; 
  color: string;
}

export interface GpuMigProfile {
  key: string;
  label: string;
  compute_fraction: number;
  vram_fraction: number;
  mem_bw_fraction: number;
  interconnect_fraction: number;
}

export interface GpuSkuProfiles {
  [sku: string]: GpuMigProfile[];
}

export interface PrecisionOption {
  key: string;
  label: string;
  multiplier: number;
}

export interface ArchitectureOption {
  key: string;
  label: string;
  ratio: number;
}

export interface BrandTokens {
  primary: string;
  secondary?: string;
  accent?: string;
  color: {
    cpu: string;
    memory: string;
    storage: string;
    nvme: string;
    netIngress: string;
    netEgress: string;
    netPps: string;
    gpuCompute: string;
    gpuVram: string;
    gpuBw: string;
    gpuInterconnect: string;
    accelCompute: string;
    accelMem: string;
    accelInterconnect: string;
  };
}

export interface SCUDynamicConfig {
  components: ComponentDef[];
  gpuTypes: GpuSkuProfiles;
  precisions: PrecisionOption[];
  architectures: ArchitectureOption[];
  brand: BrandTokens;
  meta: {
    specVersion: string;
    coeffSha256: string;
  };
}