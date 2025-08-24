import React, { useState, useEffect, useCallback } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface TelemetryDataPoint {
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

interface WorkloadHeatmapData {
  workload_type: string;
  provider: string;
  avg_performance: number;
  sample_count: number;
  efficiency_score: number;
}

interface TelemetryDashboardProps {
  selectedProvider?: string;
  selectedWorkloadType?: string;
  timeRange?: '1h' | '6h' | '24h' | '7d';
  refreshInterval?: number; // milliseconds
}

const TelemetryDashboard: React.FC<TelemetryDashboardProps> = ({
  selectedProvider = 'all',
  selectedWorkloadType = 'all',
  timeRange = '24h',
  refreshInterval = 10000 // 10 seconds
}) => {
  const [telemetryData, setTelemetryData] = useState<TelemetryDataPoint[]>([]);
  const [heatmapData, setHeatmapData] = useState<WorkloadHeatmapData[]>([]);
  const [isLive, setIsLive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'connecting'>('connecting');

  // Mock data generation for demonstration
  const generateMockTelemetryData = useCallback((): TelemetryDataPoint[] => {
    const providers = ['AWS', 'Azure', 'GCP', 'On-Premise'];
    const workloadTypes = ['ai.training', 'ai.inference', 'hpc.simulation', 'data.analytics', 'web.serving'];
    const data: TelemetryDataPoint[] = [];
    
    // Generate data points based on time range
    const dataPoints = timeRange === '1h' ? 60 : 
                      timeRange === '6h' ? 180 :
                      timeRange === '24h' ? 288 :
                      timeRange === '7d' ? 672 : 288;
    
    const now = new Date();
    const intervalMinutes = timeRange === '1h' ? 1 : 
                           timeRange === '6h' ? 2 :
                           timeRange === '24h' ? 5 :
                           timeRange === '7d' ? 15 : 5;
    
    for (let i = dataPoints - 1; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - (i * intervalMinutes * 60000));
      
      providers.forEach(provider => {
        workloadTypes.forEach(workloadType => {
          // Skip if filters don't match
          if (selectedProvider !== 'all' && selectedProvider !== provider) return;
          if (selectedWorkloadType !== 'all' && selectedWorkloadType !== workloadType) return;
          
          // Generate realistic telemetry data with some correlation
          const baseEfficiency = 0.7 + Math.random() * 0.25;
          const wemCoeff = 0.8 + Math.random() * 0.4; // WEM between 0.8-1.2
          const scalingFactor = 1.0 + Math.random() * 0.5; // SF between 1.0-1.5
          
          data.push({
            timestamp: timestamp.toISOString(),
            wem_coefficient: Math.round(wemCoeff * 1000) / 1000,
            scaling_factor: Math.round(scalingFactor * 1000) / 1000,
            resource_utilization: {
              cpu: Math.round((40 + Math.random() * 50) * 10) / 10,
              memory: Math.round((30 + Math.random() * 60) * 10) / 10,
              gpu: workloadType.includes('ai') ? Math.round((60 + Math.random() * 35) * 10) / 10 : Math.round(Math.random() * 20 * 10) / 10,
              storage: Math.round((20 + Math.random() * 40) * 10) / 10,
              network: Math.round((10 + Math.random() * 70) * 10) / 10
            },
            workload_performance: {
              throughput: Math.round((baseEfficiency * 1000 + Math.random() * 500) * 10) / 10,
              latency: Math.round((10 + (1 - baseEfficiency) * 50 + Math.random() * 20) * 10) / 10,
              efficiency: Math.round(baseEfficiency * 100 * 10) / 10,
              cost_per_scu: Math.round((0.05 + Math.random() * 0.15) * 1000) / 1000
            },
            provider,
            workload_type: workloadType,
            cluster_size: Math.floor(1 + Math.random() * 100)
          });
        });
      });
    }
    
    return data;
  }, [selectedProvider, selectedWorkloadType, timeRange]);

  const generateHeatmapData = (telemetryData: TelemetryDataPoint[]): WorkloadHeatmapData[] => {
    const heatmapMap = new Map<string, { sum: number, count: number, efficiency: number }>();
    
    telemetryData.forEach(point => {
      const key = `${point.workload_type}-${point.provider}`;
      const existing = heatmapMap.get(key) || { sum: 0, count: 0, efficiency: 0 };
      
      heatmapMap.set(key, {
        sum: existing.sum + point.workload_performance.throughput,
        count: existing.count + 1,
        efficiency: existing.efficiency + point.workload_performance.efficiency
      });
    });
    
    return Array.from(heatmapMap.entries()).map(([key, data]) => {
      const [workload_type, provider] = key.split('-');
      return {
        workload_type,
        provider,
        avg_performance: Math.round((data.sum / data.count) * 10) / 10,
        sample_count: data.count,
        efficiency_score: Math.round((data.efficiency / data.count) * 10) / 10
      };
    });
  };

  // Fetch telemetry data
  const fetchTelemetryData = useCallback(async () => {
    try {
      setConnectionStatus('connecting');
      
      // In real implementation:
      // const response = await fetch(`/v1/telemetry/live?provider=${selectedProvider}&workload=${selectedWorkloadType}&range=${timeRange}`);
      // const data = await response.json();
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const mockData = generateMockTelemetryData();
      setTelemetryData(mockData);
      setHeatmapData(generateHeatmapData(mockData));
      setConnectionStatus('connected');
      setError(null);
    } catch (err) {
      setError('Failed to fetch telemetry data');
      setConnectionStatus('disconnected');
      console.error('Telemetry fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [generateMockTelemetryData]);

  // Real-time data updates
  useEffect(() => {
    fetchTelemetryData();
    
    if (!isLive) return;
    
    const interval = setInterval(fetchTelemetryData, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchTelemetryData, isLive, refreshInterval]);

  // Aggregate data for charts
  const chartData = React.useMemo(() => {
    if (!telemetryData.length) return [];
    
    // Group by timestamp and aggregate
    const grouped = telemetryData.reduce((acc, point) => {
      const time = new Date(point.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      if (!acc[time]) {
        acc[time] = {
          timestamp: time,
          wem_coefficient: [],
          scaling_factor: [],
          cpu_utilization: [],
          memory_utilization: [],
          gpu_utilization: [],
          efficiency: [],
          cost_per_scu: []
        };
      }
      
      acc[time].wem_coefficient.push(point.wem_coefficient);
      acc[time].scaling_factor.push(point.scaling_factor);
      acc[time].cpu_utilization.push(point.resource_utilization.cpu);
      acc[time].memory_utilization.push(point.resource_utilization.memory);
      acc[time].gpu_utilization.push(point.resource_utilization.gpu);
      acc[time].efficiency.push(point.workload_performance.efficiency);
      acc[time].cost_per_scu.push(point.workload_performance.cost_per_scu);
      
      return acc;
    }, {} as any);
    
    return Object.values(grouped).map((group: any) => ({
      timestamp: group.timestamp,
      wem_coefficient: Math.round((group.wem_coefficient.reduce((a: number, b: number) => a + b, 0) / group.wem_coefficient.length) * 1000) / 1000,
      scaling_factor: Math.round((group.scaling_factor.reduce((a: number, b: number) => a + b, 0) / group.scaling_factor.length) * 1000) / 1000,
      cpu_utilization: Math.round((group.cpu_utilization.reduce((a: number, b: number) => a + b, 0) / group.cpu_utilization.length) * 10) / 10,
      memory_utilization: Math.round((group.memory_utilization.reduce((a: number, b: number) => a + b, 0) / group.memory_utilization.length) * 10) / 10,
      gpu_utilization: Math.round((group.gpu_utilization.reduce((a: number, b: number) => a + b, 0) / group.gpu_utilization.length) * 10) / 10,
      efficiency: Math.round((group.efficiency.reduce((a: number, b: number) => a + b, 0) / group.efficiency.length) * 10) / 10,
      cost_per_scu: Math.round((group.cost_per_scu.reduce((a: number, b: number) => a + b, 0) / group.cost_per_scu.length) * 1000) / 1000
    })).slice(-50); // Show last 50 data points
  }, [telemetryData]);

  const getHeatmapColor = (value: number, min: number, max: number) => {
    const normalized = (value - min) / (max - min);
    const red = Math.floor(255 * (1 - normalized));
    const green = Math.floor(255 * normalized);
    return `rgb(${red}, ${green}, 100)`;
  };

  if (loading) {
    return (
      <div className="telemetry-dashboard loading">
        <div className="loading-spinner">Loading telemetry data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="telemetry-dashboard error">
        <div className="error-message">{error}</div>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="telemetry-dashboard">
      <div className="dashboard-header">
        <div className="header-controls">
          <h3>Live Telemetry Dashboard</h3>
          <div className="connection-status">
            <div className={`status-indicator ${connectionStatus}`}>
              <div className="status-dot"></div>
              <span>{connectionStatus === 'connected' ? 'Live' : connectionStatus}</span>
            </div>
            <button 
              className={`live-toggle ${isLive ? 'active' : ''}`}
              onClick={() => setIsLive(!isLive)}
            >
              {isLive ? 'Pause' : 'Resume'}
            </button>
          </div>
        </div>
        
        <div className="telemetry-summary">
          <div className="summary-card">
            <div className="summary-label">Active Streams</div>
            <div className="summary-value">{telemetryData.length}</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Avg WEM Coefficient</div>
            <div className="summary-value">
              {telemetryData.length > 0 ? 
                (telemetryData.reduce((sum, d) => sum + d.wem_coefficient, 0) / telemetryData.length).toFixed(3) : 
                '0.000'
              }
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label">System Efficiency</div>
            <div className="summary-value">
              {telemetryData.length > 0 ? 
                (telemetryData.reduce((sum, d) => sum + d.workload_performance.efficiency, 0) / telemetryData.length).toFixed(1) : 
                '0.0'
              }%
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="chart-panel wem-tracking">
          <h4>WEM Coefficient Effectiveness</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="timestamp" 
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <YAxis 
                domain={[0.5, 1.5]}
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="wem_coefficient" 
                stroke="#8b5cf6" 
                strokeWidth={2}
                name="WEM Coefficient"
                dot={false}
              />
              <Line 
                type="monotone" 
                dataKey="scaling_factor" 
                stroke="#06b6d4" 
                strokeWidth={2}
                name="Scaling Factor"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-panel resource-utilization">
          <h4>Resource Utilization Correlation</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="timestamp" 
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <YAxis 
                domain={[0, 100]}
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
                label={{ value: 'Utilization %', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="cpu_utilization" stroke="#ef4444" strokeWidth={2} name="CPU" dot={false} />
              <Line type="monotone" dataKey="memory_utilization" stroke="#10b981" strokeWidth={2} name="Memory" dot={false} />
              <Line type="monotone" dataKey="gpu_utilization" stroke="#f59e0b" strokeWidth={2} name="GPU" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-panel performance-metrics">
          <h4>System Performance & Cost</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="timestamp" 
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <YAxis 
                yAxisId="left"
                domain={[60, 100]}
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
                label={{ value: 'Efficiency %', angle: -90, position: 'insideLeft' }}
              />
              <YAxis 
                yAxisId="right"
                orientation="right"
                domain={[0, 0.3]}
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
                label={{ value: 'Cost/SCU', angle: 90, position: 'insideRight' }}
              />
              <Tooltip />
              <Legend />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="efficiency" 
                stroke="#10b981" 
                strokeWidth={2}
                name="Efficiency %"
                dot={false}
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="cost_per_scu" 
                stroke="#dc2626" 
                strokeWidth={2}
                name="Cost per SCU"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-panel workload-heatmap">
          <h4>Workload Performance Heat Map</h4>
          <div className="heatmap-container">
            <div className="heatmap-grid">
              {heatmapData.map((point, index) => {
                const minPerf = Math.min(...heatmapData.map(d => d.avg_performance));
                const maxPerf = Math.max(...heatmapData.map(d => d.avg_performance));
                const color = getHeatmapColor(point.avg_performance, minPerf, maxPerf);
                
                return (
                  <div 
                    key={index}
                    className="heatmap-cell"
                    style={{ backgroundColor: color }}
                    title={`${point.workload_type} on ${point.provider}: ${point.avg_performance} avg performance (${point.sample_count} samples)`}
                  >
                    <div className="cell-provider">{point.provider}</div>
                    <div className="cell-workload">{point.workload_type.split('.')[1] || point.workload_type}</div>
                    <div className="cell-value">{point.avg_performance.toFixed(1)}</div>
                  </div>
                );
              })}
            </div>
            <div className="heatmap-legend">
              <div className="legend-label">Performance:</div>
              <div className="legend-scale">
                <span>Low</span>
                <div className="legend-gradient"></div>
                <span>High</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .telemetry-dashboard {
          background: #f8fafc;
          min-height: 100vh;
          padding: 24px;
        }
        
        .dashboard-header {
          background: white;
          border-radius: 8px;
          padding: 24px;
          margin-bottom: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .header-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        
        .header-controls h3 {
          margin: 0;
          font-size: 1.5rem;
          font-weight: 600;
          color: #111827;
        }
        
        .connection-status {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        
        .status-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
          font-weight: 500;
        }
        
        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }
        
        .status-indicator.connected .status-dot {
          background: #10b981;
        }
        
        .status-indicator.connecting .status-dot {
          background: #f59e0b;
        }
        
        .status-indicator.disconnected .status-dot {
          background: #ef4444;
        }
        
        .live-toggle {
          padding: 8px 16px;
          border: 1px solid #d1d5db;
          background: white;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #374151;
          transition: all 0.15s ease;
        }
        
        .live-toggle:hover {
          background: #f3f4f6;
        }
        
        .live-toggle.active {
          background: #3b82f6;
          color: white;
          border-color: #3b82f6;
        }
        
        .telemetry-summary {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        
        .summary-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 16px;
          text-align: center;
        }
        
        .summary-label {
          font-size: 0.875rem;
          color: #64748b;
          margin-bottom: 4px;
        }
        
        .summary-value {
          font-size: 1.5rem;
          font-weight: 600;
          color: #1e293b;
        }
        
        .dashboard-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }
        
        .chart-panel {
          background: white;
          border-radius: 8px;
          padding: 20px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .chart-panel h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .heatmap-container {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        
        .heatmap-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 4px;
          min-height: 200px;
        }
        
        .heatmap-cell {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 8px;
          border-radius: 4px;
          font-size: 0.75rem;
          color: #374151;
          cursor: pointer;
          transition: transform 0.15s ease;
        }
        
        .heatmap-cell:hover {
          transform: scale(1.05);
        }
        
        .cell-provider {
          font-weight: 600;
          margin-bottom: 2px;
        }
        
        .cell-workload {
          font-size: 0.625rem;
          opacity: 0.8;
          margin-bottom: 2px;
        }
        
        .cell-value {
          font-weight: 600;
          font-size: 0.875rem;
        }
        
        .heatmap-legend {
          display: flex;
          align-items: center;
          gap: 12px;
          justify-content: center;
        }
        
        .legend-label {
          font-size: 0.875rem;
          color: #6b7280;
          font-weight: 500;
        }
        
        .legend-scale {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .legend-gradient {
          width: 100px;
          height: 16px;
          background: linear-gradient(to right, rgb(255, 100, 100), rgb(100, 255, 100));
          border-radius: 8px;
        }
        
        .legend-scale span {
          font-size: 0.75rem;
          color: #6b7280;
        }
        
        .loading {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 600px;
        }
        
        .loading-spinner {
          color: #6b7280;
          font-size: 1.125rem;
        }
        
        .error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 600px;
          gap: 16px;
        }
        
        .error-message {
          color: #dc2626;
          font-size: 1.125rem;
        }
        
        .error button {
          padding: 10px 20px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
        }
        
        .error button:hover {
          background: #2563eb;
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        @media (max-width: 1024px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
          
          .telemetry-summary {
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          }
          
          .heatmap-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        
        @media (max-width: 768px) {
          .header-controls {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .connection-status {
            justify-content: space-between;
          }
          
          .telemetry-summary {
            grid-template-columns: 1fr;
          }
          
          .heatmap-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default TelemetryDashboard;