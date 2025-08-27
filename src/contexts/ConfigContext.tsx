import { createContext, useContext, useEffect, useState, ReactNode, useMemo } from 'react';
import { SCUDynamicConfig, ComponentDef } from '../types/scuConfig';
import { fetchFullConfig, ConfigApiError } from '../api/configApi';
import { COMPONENTS_14 } from '../types/componentsContract';
import { brand } from '../styles/brand.tokens';

interface ConfigState {
  config: SCUDynamicConfig | null;
  isLoading: boolean;
  error: string | null;
  isUsingDefaults: boolean;
}

interface ConfigContextType extends ConfigState {
  refetch: () => Promise<void>;
  taxonomyByKey: Map<string, ComponentDef>;
  getLabel: (key: string) => string;
  getColor: (key: string) => string;
}

const ConfigContext = createContext<ConfigContextType | null>(null);

function createDefaultConfig(): SCUDynamicConfig {
  return {
    components: COMPONENTS_14.map(c => ({
      key: c.key,
      label: c.label,
      color: c.color
    })),
    gpuTypes: {
      'NVIDIA A100 80GB': [
        { key: '1g.10gb', label: '1g.10gb (1/7 GPU)', compute_fraction: 0.142857, vram_fraction: 0.125, mem_bw_fraction: 0.142857, interconnect_fraction: 0.142857 },
        { key: '2g.20gb', label: '2g.20gb (2/7 GPU)', compute_fraction: 0.285714, vram_fraction: 0.25, mem_bw_fraction: 0.285714, interconnect_fraction: 0.285714 },
        { key: '3g.40gb', label: '3g.40gb (3/7 GPU)', compute_fraction: 0.428571, vram_fraction: 0.5, mem_bw_fraction: 0.428571, interconnect_fraction: 0.428571 },
        { key: '7g.80gb', label: '7g.80gb (Full GPU)', compute_fraction: 1.0, vram_fraction: 1.0, mem_bw_fraction: 1.0, interconnect_fraction: 1.0 }
      ],
      'NVIDIA H100 80GB': [
        { key: '1g.10gb', label: '1g.10gb (1/7 GPU)', compute_fraction: 0.142857, vram_fraction: 0.125, mem_bw_fraction: 0.142857, interconnect_fraction: 0.142857 },
        { key: '7g.80gb', label: '7g.80gb (Full GPU)', compute_fraction: 1.0, vram_fraction: 1.0, mem_bw_fraction: 1.0, interconnect_fraction: 1.0 }
      ]
    },
    precisions: [
      { key: 'fp32', label: 'FP32', multiplier: 1.00 },
      { key: 'bf16', label: 'BF16', multiplier: 1.03 },
      { key: 'fp16', label: 'FP16', multiplier: 1.02 },
      { key: 'fp8', label: 'FP8', multiplier: 1.05 },
      { key: 'int8', label: 'INT8', multiplier: 1.04 }
    ],
    architectures: [
      { key: 'x86_64', label: 'x86_64', ratio: 1.0 },
      { key: 'arm64', label: 'ARM64', ratio: 0.88 }
    ],
    brand: brand,
    meta: {
      specVersion: 'v1.1-defaults',
      coeffSha256: 'hardcoded'
    }
  };
}

interface ConfigProviderProps {
  children: ReactNode;
}

export function ConfigProvider({ children }: ConfigProviderProps) {
  const [state, setState] = useState<ConfigState>({
    config: null,
    isLoading: true,
    error: null,
    isUsingDefaults: false
  });

  const fetchConfig = async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const dynamicConfig = await fetchFullConfig();
      setState({
        config: dynamicConfig,
        isLoading: false,
        error: null,
        isUsingDefaults: false
      });
    } catch (error) {
      console.warn('Failed to load dynamic config, implementing graceful fallback:', error);
      
      // Route-only downshift when v1.1 unavailable
      // Provide full default configuration to maintain UI functionality
      const defaultConfig = createDefaultConfig();
      
      // Enhanced error context for debugging
      const errorMessage = error instanceof ConfigApiError 
        ? `API Error: ${error.message}` 
        : error instanceof Error 
        ? `Network Error: ${error.message}`
        : 'Unknown configuration error';
      
      setState({
        config: defaultConfig,
        isLoading: false,
        error: `Using fallback configuration - ${errorMessage}`,
        isUsingDefaults: true
      });
      
      // Log fallback activation for monitoring
      console.info('ConfigContext: Graceful degradation activated - using hardcoded defaults');
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const taxonomyByKey = useMemo(() => {
    const map = new Map<string, ComponentDef>();
    const list = state.config?.components ?? [];
    for (const def of list) {
      if (def?.key) map.set(def.key, def);
    }
    return map;
  }, [state.config?.components]);

  const getLabel = useMemo(() => {
    return (key: string) => taxonomyByKey.get(key)?.label ?? key;
  }, [taxonomyByKey]);

  const getColor = useMemo(() => {
    return (key: string) =>
      taxonomyByKey.get(key)?.color
      ?? state.config?.brand?.color?.[key as keyof typeof state.config.brand.color]
      ?? '#9AA0A6';
  }, [taxonomyByKey, state.config?.brand]);

  const contextValue: ConfigContextType = {
    ...state,
    refetch: fetchConfig,
    taxonomyByKey,
    getLabel,
    getColor
  };

  return (
    <ConfigContext.Provider value={contextValue}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig(): ConfigContextType {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfig must be used within a ConfigProvider');
  }
  return context;
}