// src/types/global.d.ts
import type { Arch, Precision, StorageKind } from './scuV11';

export interface FeatureFlags {
  SCU_V1_1: boolean;
  MIG_PROFILES: boolean;
  PRECISION_CONTROLS: boolean;
  ARCHITECTURE_TOGGLES: boolean;
  COMPONENT_BREAKDOWN: boolean;
  // allow extra flags without breaking:
  [k: string]: boolean | undefined;
}

declare global {
  interface Window {
    __SCU_CONFIG__?: {
      API_BASE_URL?: string;
      FEATURES?: FeatureFlags;

      // Legacy flat flags (server provides both):
      SCU_V1_1?: boolean;
      MIG_PROFILES?: boolean;
      PRECISION_CONTROLS?: boolean;
      ARCHITECTURE_TOGGLES?: boolean;
      COMPONENT_BREAKDOWN?: boolean;
    };
  }
}
export {};