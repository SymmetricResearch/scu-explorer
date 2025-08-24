import { useState, useEffect } from 'react';

interface FeatureFlags {
  TELEMETRY_ENABLED: boolean;
  SCU_RANKING_V1: boolean;
  CALIBRATION_MONITOR: boolean;
  ERROR_BREADCRUMBS: boolean;
  INTENT_CLASSIFIER: boolean;
  ADVANCED_ANALYTICS: boolean;
  EXECUTION_FEEDBACK: boolean;
  CALIBRATION_TAB: boolean;
  PROVENANCE_TAB: boolean;
  PRICE_INDEX_TAB: boolean;
}

const DEFAULT_FLAGS: FeatureFlags = {
  TELEMETRY_ENABLED: true,
  SCU_RANKING_V1: true,
  CALIBRATION_MONITOR: true,
  ERROR_BREADCRUMBS: true,
  INTENT_CLASSIFIER: true,
  ADVANCED_ANALYTICS: false,
  EXECUTION_FEEDBACK: false,
  // Production-safe defaults: new tabs disabled by default
  CALIBRATION_TAB: false,
  PROVENANCE_TAB: false,
  PRICE_INDEX_TAB: false
};

// Flag source information for debugging
interface FlagSource {
  value: boolean;
  source: 'environment' | 'localStorage' | 'default';
  envVar?: string;
}

// Get feature flag with source tracking
const getFeatureFlagWithSource = (flagName: keyof FeatureFlags): FlagSource => {
  // Check environment variables first (for build-time flags)
  const envVar = `REACT_APP_${flagName}`;
  const envFlag = process.env[envVar];
  if (envFlag !== undefined) {
    const value = envFlag === 'true';
    if (process.env.NODE_ENV === 'development') {
      console.debug(`Feature flag ${flagName}: ${value} (from environment: ${envVar}=${envFlag})`);
    }
    return { value, source: 'environment', envVar };
  }
  
  // Check localStorage for runtime toggles
  try {
    const stored = localStorage.getItem(`feature_flag_${flagName}`);
    if (stored !== null) {
      const value = stored === 'true';
      if (process.env.NODE_ENV === 'development') {
        console.debug(`Feature flag ${flagName}: ${value} (from localStorage override)`);
      }
      return { value, source: 'localStorage' };
    }
  } catch (error) {
    console.warn(`Failed to read feature flag ${flagName} from localStorage:`, error);
  }
  
  // Return default
  const value = DEFAULT_FLAGS[flagName];
  if (process.env.NODE_ENV === 'development') {
    console.debug(`Feature flag ${flagName}: ${value} (from default)`);
  }
  return { value, source: 'default' };
};

// Get feature flag value (maintains backward compatibility)
const getFeatureFlag = (flagName: keyof FeatureFlags): boolean => {
  return getFeatureFlagWithSource(flagName).value;
};

// Set feature flag in localStorage
const setFeatureFlag = (flagName: keyof FeatureFlags, enabled: boolean): void => {
  try {
    localStorage.setItem(`feature_flag_${flagName}`, enabled.toString());
  } catch (error) {
    console.warn(`Failed to set feature flag ${flagName} in localStorage:`, error);
  }
};

export const useFeatureFlag = (flagName: keyof FeatureFlags) => {
  const [enabled, setEnabled] = useState(() => getFeatureFlag(flagName));
  
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `feature_flag_${flagName}` && e.newValue !== null) {
        setEnabled(e.newValue === 'true');
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [flagName]);
  
  const toggle = () => {
    const newValue = !enabled;
    setEnabled(newValue);
    setFeatureFlag(flagName, newValue);
  };
  
  return { enabled, toggle };
};

export const useAllFeatureFlags = () => {
  const [flags, setFlags] = useState<FeatureFlags>(() => {
    const allFlags = {} as FeatureFlags;
    Object.keys(DEFAULT_FLAGS).forEach(flagName => {
      allFlags[flagName as keyof FeatureFlags] = getFeatureFlag(flagName as keyof FeatureFlags);
    });
    return allFlags;
  });
  
  const updateFlag = (flagName: keyof FeatureFlags, enabled: boolean) => {
    setFlags(prev => ({ ...prev, [flagName]: enabled }));
    setFeatureFlag(flagName, enabled);
  };
  
  return { flags, updateFlag };
};

// Development helper - expose feature flags to window for debugging
if (process.env.NODE_ENV === 'development') {
  (window as any).featureFlags = {
    get: getFeatureFlag,
    getWithSource: getFeatureFlagWithSource,
    set: setFeatureFlag,
    toggle: (flagName: keyof FeatureFlags) => {
      const current = getFeatureFlag(flagName);
      setFeatureFlag(flagName, !current);
      window.location.reload();
    },
    showAll: () => {
      console.group('🚩 Feature Flags Status');
      Object.keys(DEFAULT_FLAGS).forEach(flagName => {
        const flag = flagName as keyof FeatureFlags;
        const { value, source, envVar } = getFeatureFlagWithSource(flag);
        const sourceInfo = source === 'environment' ? `${envVar}=${process.env[envVar!]}` : source;
        console.log(`${flag}: ${value} (${sourceInfo})`);
      });
      console.groupEnd();
    }
  };
  
  // Show active flags on load
  console.group('🚩 Active Feature Flags');
  Object.keys(DEFAULT_FLAGS).forEach(flagName => {
    const flag = flagName as keyof FeatureFlags;
    const { value, source, envVar } = getFeatureFlagWithSource(flag);
    if (value) {
      const sourceInfo = source === 'environment' ? `env: ${envVar}=${process.env[envVar!]}` : source;
      console.log(`✅ ${flag} (${sourceInfo})`);
    }
  });
  console.groupEnd();
}

export type { FeatureFlags };