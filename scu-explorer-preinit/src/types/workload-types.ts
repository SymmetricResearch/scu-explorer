// Workload type definitions for SCU Explorer

export interface WorkloadCharacteristics {
  computeIntensive: boolean;
  memoryBound: boolean;
  ioIntensive: boolean;
  networkIntensive: boolean;
  gpuRequired: boolean;
  latencySensitive: boolean;
}

export interface EfficiencyCoefficients {
  cpu: number;
  memory: number;
  io: number;
  network: number;
  gpu: number;
}

export interface BenchmarkWeights {
  cpu_efficiency: number;
  mem_efficiency: number;
  io_intensity: number;
  resource_density: number;
  instruction_efficiency: number;
  parallel_ratio: number;
  scaling_efficiency: number;
  compute_intensity: number;
}

export interface DotNotationWorkload {
  path: string;
  label: string;
  description: string;
  category: string;
  subcategory: string;
  variant: string;
  characteristics: WorkloadCharacteristics;
  efficiencyCoefficients: EfficiencyCoefficients;
  benchmarkWeights: BenchmarkWeights;
  recommendedTopologies: string[];
  wemMultiplier: number;
  sfMultiplier: number;
  alternatives?: string[];
}

export interface WorkloadSubcategory {
  label: string;
  workloads: DotNotationWorkload[];
}

export interface WorkloadCategory {
  label: string;
  icon: string;
  description: string;
  subcategories: Record<string, WorkloadSubcategory>;
}

export interface WorkloadHierarchy {
  [category: string]: WorkloadCategory;
}