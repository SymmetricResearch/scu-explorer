// src/hooks/useFeatureFlags.ts
import { useEffect, useMemo, useState } from 'react';
import type { FeatureFlags } from '../types/global';

const DEFAULT_FLAGS: FeatureFlags = {
  SCU_V1_1: false,
  MIG_PROFILES: false,
  PRECISION_CONTROLS: false,
  ARCHITECTURE_TOGGLES: false,
  COMPONENT_BREAKDOWN: false,
};

export function useFeatureFlags() {
  const [flags, setFlags] = useState<FeatureFlags>(DEFAULT_FLAGS);

  // Prefer window.__SCU_CONFIG__ (populated by /config.js), fallback to health
  useEffect(() => {
    const cfg = window.__SCU_CONFIG__;
    if (cfg?.FEATURES) {
      setFlags({
        ...DEFAULT_FLAGS,
        ...cfg.FEATURES,
        // merge legacy in case the frontend loads before server restart:
        SCU_V1_1: cfg.FEATURES.SCU_V1_1 ?? cfg.SCU_V1_1 ?? false,
        MIG_PROFILES: cfg.FEATURES.MIG_PROFILES ?? cfg.MIG_PROFILES ?? false,
        PRECISION_CONTROLS: cfg.FEATURES.PRECISION_CONTROLS ?? cfg.PRECISION_CONTROLS ?? false,
        ARCHITECTURE_TOGGLES: cfg.FEATURES.ARCHITECTURE_TOGGLES ?? cfg.ARCHITECTURE_TOGGLES ?? false,
        COMPONENT_BREAKDOWN: cfg.FEATURES.COMPONENT_BREAKDOWN ?? cfg.COMPONENT_BREAKDOWN ?? false,
      });
      return;
    }

    // fallback: GET /health for flags
    fetch('/health')
      .then(r => r.json())
      .then((h) => {
        const src: any = h?.flags ?? {};
        setFlags({
          ...DEFAULT_FLAGS,
          ...src,
        });
      })
      .catch(() => {/* keep defaults */});
  }, []);

  return useMemo(() => flags, [flags]);
}