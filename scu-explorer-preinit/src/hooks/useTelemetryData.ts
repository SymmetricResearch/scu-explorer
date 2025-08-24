import { useState, useEffect, useCallback, useRef } from 'react';

export interface TelemetryDataPoint {
  timestamp: string;
  wem_coefficient: number;
  scaling_factor: number;
  resource_utilization: {
    cpu: number;
    memory: number;
    gpu: number;
    storage: number;
    network: number;
  };
  workload_performance: {
    throughput: number;
    latency: number;
    efficiency: number;
    cost_per_scu: number;
  };
  provider: string;
  workload_type: string;
  cluster_size: number;
}

export interface TelemetryFilters {
  provider?: string;
  workloadType?: string;
  timeRange?: '1h' | '6h' | '24h' | '7d';
}

export interface TelemetryHookState {
  data: TelemetryDataPoint[];
  loading: boolean;
  error: string | null;
  connectionStatus: 'connected' | 'disconnected' | 'connecting';
  lastUpdate: string | null;
}

export interface UseTelemetryDataOptions {
  filters?: TelemetryFilters;
  refreshInterval?: number; // milliseconds
  autoConnect?: boolean;
  maxDataPoints?: number;
}

export const useTelemetryData = (options: UseTelemetryDataOptions = {}) => {
  const {
    filters = {},
    refreshInterval = 10000, // 10 seconds
    autoConnect = true,
    maxDataPoints = 1000
  } = options;

  const [state, setState] = useState<TelemetryHookState>({
    data: [],
    loading: autoConnect,
    error: null,
    connectionStatus: autoConnect ? 'connecting' : 'disconnected',
    lastUpdate: null
  });

  const wsRef = useRef<WebSocket | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isConnectedRef = useRef(false);

  // Generate mock telemetry data
  const generateMockDataPoint = useCallback((): TelemetryDataPoint => {
    const providers = ['AWS', 'Azure', 'GCP', 'On-Premise'];
    const workloadTypes = ['ai.training', 'ai.inference', 'hpc.simulation', 'data.analytics', 'web.serving'];
    
    const selectedProvider = filters.provider && filters.provider !== 'all' 
      ? filters.provider 
      : providers[Math.floor(Math.random() * providers.length)];
      
    const selectedWorkloadType = filters.workloadType && filters.workloadType !== 'all'
      ? filters.workloadType
      : workloadTypes[Math.floor(Math.random() * workloadTypes.length)];
    
    const baseEfficiency = 0.7 + Math.random() * 0.25;
    const wemCoeff = 0.8 + Math.random() * 0.4; // WEM between 0.8-1.2
    const scalingFactor = 1.0 + Math.random() * 0.5; // SF between 1.0-1.5
    
    return {
      timestamp: new Date().toISOString(),
      wem_coefficient: Math.round(wemCoeff * 1000) / 1000,
      scaling_factor: Math.round(scalingFactor * 1000) / 1000,
      resource_utilization: {
        cpu: Math.round((40 + Math.random() * 50) * 10) / 10,
        memory: Math.round((30 + Math.random() * 60) * 10) / 10,
        gpu: selectedWorkloadType.includes('ai') ? Math.round((60 + Math.random() * 35) * 10) / 10 : Math.round(Math.random() * 20 * 10) / 10,
        storage: Math.round((20 + Math.random() * 40) * 10) / 10,
        network: Math.round((10 + Math.random() * 70) * 10) / 10
      },
      workload_performance: {
        throughput: Math.round((baseEfficiency * 1000 + Math.random() * 500) * 10) / 10,
        latency: Math.round((10 + (1 - baseEfficiency) * 50 + Math.random() * 20) * 10) / 10,
        efficiency: Math.round(baseEfficiency * 100 * 10) / 10,
        cost_per_scu: Math.round((0.05 + Math.random() * 0.15) * 1000) / 1000
      },
      provider: selectedProvider,
      workload_type: selectedWorkloadType,
      cluster_size: Math.floor(1 + Math.random() * 100)
    };
  }, [filters]);

  // Fetch historical data
  const fetchHistoricalData = useCallback(async (timeRange: string = '24h') => {
    setState(prev => ({ ...prev, loading: true, connectionStatus: 'connecting' }));
    
    try {
      // In real implementation:
      // const response = await fetch(`/v1/telemetry/historical?range=${timeRange}&provider=${filters.provider || 'all'}&workload=${filters.workloadType || 'all'}`);
      // const data = await response.json();
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Generate historical data
      const dataPoints = timeRange === '1h' ? 60 : 
                        timeRange === '6h' ? 180 :
                        timeRange === '24h' ? 288 :
                        timeRange === '7d' ? 672 : 288;
      
      const historicalData: TelemetryDataPoint[] = [];
      const now = new Date();
      const intervalMinutes = timeRange === '1h' ? 1 : 
                             timeRange === '6h' ? 2 :
                             timeRange === '24h' ? 5 :
                             timeRange === '7d' ? 15 : 5;
      
      for (let i = dataPoints - 1; i >= 0; i--) {
        const timestamp = new Date(now.getTime() - (i * intervalMinutes * 60000));
        const dataPoint = generateMockDataPoint();
        dataPoint.timestamp = timestamp.toISOString();
        historicalData.push(dataPoint);
      }
      
      setState(prev => ({
        ...prev,
        data: historicalData.slice(-maxDataPoints),
        loading: false,
        connectionStatus: 'connected',
        lastUpdate: new Date().toISOString(),
        error: null
      }));
      
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        connectionStatus: 'disconnected',
        error: error instanceof Error ? error.message : 'Failed to fetch telemetry data'
      }));
    }
  }, [filters, maxDataPoints, generateMockDataPoint]);

  // Real-time data updates (simulated)
  const startRealTimeUpdates = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    
    intervalRef.current = setInterval(() => {
      const newDataPoint = generateMockDataPoint();
      
      setState(prev => ({
        ...prev,
        data: [...prev.data, newDataPoint].slice(-maxDataPoints),
        lastUpdate: new Date().toISOString(),
        connectionStatus: 'connected'
      }));
    }, refreshInterval);
  }, [generateMockDataPoint, maxDataPoints, refreshInterval]);

  // WebSocket connection (for real implementation)
  const connectWebSocket = useCallback(() => {
    // In real implementation, this would establish a WebSocket connection:
    // const wsUrl = `ws://localhost:8000/v1/telemetry/stream?provider=${filters.provider || 'all'}&workload=${filters.workloadType || 'all'}`;
    // wsRef.current = new WebSocket(wsUrl);
    
    // For now, we'll simulate with polling
    startRealTimeUpdates();
    isConnectedRef.current = true;
  }, [startRealTimeUpdates]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    isConnectedRef.current = false;
    setState(prev => ({
      ...prev,
      connectionStatus: 'disconnected'
    }));
  }, []);

  const reconnect = useCallback(async () => {
    disconnect();
    await fetchHistoricalData(filters.timeRange);
    connectWebSocket();
  }, [disconnect, fetchHistoricalData, connectWebSocket, filters.timeRange]);

  // Initialize connection
  useEffect(() => {
    if (autoConnect) {
      fetchHistoricalData(filters.timeRange).then(() => {
        connectWebSocket();
      });
    }
    
    return () => {
      disconnect();
    };
  }, []); // Only run on mount

  // Handle filter changes
  useEffect(() => {
    if (isConnectedRef.current) {
      reconnect();
    }
  }, [filters.provider, filters.workloadType, filters.timeRange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    ...state,
    connect: connectWebSocket,
    disconnect,
    reconnect,
    refresh: () => fetchHistoricalData(filters.timeRange)
  };
};

export default useTelemetryData;