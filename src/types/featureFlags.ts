export interface FeatureFlags {
  SCU_V1_1: boolean;
  MIG_PROFILES: boolean;
  PRECISION_CONTROLS: boolean;
  ARCHITECTURE_TOGGLES: boolean;
  COMPONENT_BREAKDOWN: boolean;
}

export const defaultFlags: FeatureFlags = {
  SCU_V1_1: false,
  MIG_PROFILES: false,
  PRECISION_CONTROLS: false,
  ARCHITECTURE_TOGGLES: false,
  COMPONENT_BREAKDOWN: false
};