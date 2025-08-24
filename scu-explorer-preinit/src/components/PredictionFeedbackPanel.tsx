import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface PredictionAccuracyData {
  timestamp: string;
  predicted_scu: number;
  actual_scu: number;
  accuracy_percentage: number;
  error_margin: number;
  provider: string;
}

interface AccuracyMetrics {
  overall_accuracy: number;
  provider_breakdown: {
    [provider: string]: {
      accuracy: number;
      sample_count: number;
      avg_error: number;
    };
  };
  recent_trend: 'improving' | 'degrading' | 'stable';
  prediction_confidence: number;
}

interface PredictionFeedbackPanelProps {
  selectedTimeRange?: '1h' | '6h' | '24h' | '7d' | '30d';
  onTimeRangeChange?: (range: '1h' | '6h' | '24h' | '7d' | '30d') => void;
  selectedProvider?: string;
}

const PredictionFeedbackPanel: React.FC<PredictionFeedbackPanelProps> = ({
  selectedTimeRange = '24h',
  onTimeRangeChange,
  selectedProvider = 'all'
}) => {
  const [predictionData, setPredictionData] = useState<PredictionAccuracyData[]>([]);
  const [accuracyMetrics, setAccuracyMetrics] = useState<AccuracyMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mock data generation - in real implementation, this would fetch from API
  const generateMockData = () => {
    const providers = ['AWS', 'Azure', 'GCP', 'On-Premise'];
    const data: PredictionAccuracyData[] = [];
    
    // Generate historical data points based on time range
    const dataPoints = selectedTimeRange === '1h' ? 12 : 
                      selectedTimeRange === '6h' ? 36 :
                      selectedTimeRange === '24h' ? 48 :
                      selectedTimeRange === '7d' ? 168 : 720;
    
    const now = new Date();
    
    for (let i = dataPoints - 1; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - (i * getIntervalMinutes(selectedTimeRange) * 60000));
      
      providers.forEach(provider => {
        if (selectedProvider === 'all' || selectedProvider === provider) {
          // Simulate prediction vs actual with some variance
          const baseScu = 50 + Math.random() * 100;
          const accuracy = 0.85 + Math.random() * 0.12; // 85-97% accuracy
          const actualScu = baseScu * (0.9 + Math.random() * 0.2);
          const predictedScu = actualScu / accuracy;
          
          data.push({
            timestamp: timestamp.toISOString(),
            predicted_scu: Math.round(predictedScu * 100) / 100,
            actual_scu: Math.round(actualScu * 100) / 100,
            accuracy_percentage: Math.round(accuracy * 100 * 100) / 100,
            error_margin: Math.abs(predictedScu - actualScu),
            provider
          });
        }
      });
    }
    
    return data;
  };

  const getIntervalMinutes = (range: string): number => {
    switch (range) {
      case '1h': return 5;
      case '6h': return 10;
      case '24h': return 30;
      case '7d': return 60;
      case '30d': return 240;
      default: return 30;
    }
  };

  const calculateAccuracyMetrics = (data: PredictionAccuracyData[]): AccuracyMetrics => {
    if (data.length === 0) {
      return {
        overall_accuracy: 0,
        provider_breakdown: {},
        recent_trend: 'stable',
        prediction_confidence: 0
      };
    }

    // Calculate overall accuracy
    const overallAccuracy = data.reduce((sum, point) => sum + point.accuracy_percentage, 0) / data.length;

    // Provider breakdown
    const providerBreakdown: AccuracyMetrics['provider_breakdown'] = {};
    const providers = Array.from(new Set(data.map(d => d.provider)));
    
    providers.forEach(provider => {
      const providerData = data.filter(d => d.provider === provider);
      const accuracy = providerData.reduce((sum, point) => sum + point.accuracy_percentage, 0) / providerData.length;
      const avgError = providerData.reduce((sum, point) => sum + point.error_margin, 0) / providerData.length;
      
      providerBreakdown[provider] = {
        accuracy,
        sample_count: providerData.length,
        avg_error: Math.round(avgError * 100) / 100
      };
    });

    // Calculate trend (comparing recent 25% vs earlier data)
    const splitPoint = Math.floor(data.length * 0.75);
    const recentData = data.slice(splitPoint);
    const earlierData = data.slice(0, splitPoint);
    
    const recentAccuracy = recentData.reduce((sum, point) => sum + point.accuracy_percentage, 0) / recentData.length;
    const earlierAccuracy = earlierData.reduce((sum, point) => sum + point.accuracy_percentage, 0) / earlierData.length;
    
    const trendDiff = recentAccuracy - earlierAccuracy;
    const recent_trend = trendDiff > 2 ? 'improving' : trendDiff < -2 ? 'degrading' : 'stable';

    return {
      overall_accuracy: Math.round(overallAccuracy * 100) / 100,
      provider_breakdown: providerBreakdown,
      recent_trend,
      prediction_confidence: Math.min(95, Math.max(60, overallAccuracy - 5)) // Conservative confidence
    };
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // In real implementation, this would be:
        // const response = await fetch(`/v1/telemetry/prediction-feedback?range=${selectedTimeRange}&provider=${selectedProvider}`);
        // const data = await response.json();
        
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const mockData = generateMockData();
        setPredictionData(mockData);
        setAccuracyMetrics(calculateAccuracyMetrics(mockData));
        setError(null);
      } catch (err) {
        setError('Failed to fetch prediction feedback data');
        console.error('Error fetching prediction feedback:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    
    // Set up real-time updates
    const interval = setInterval(fetchData, 30000); // Update every 30 seconds
    
    return () => clearInterval(interval);
  }, [selectedTimeRange, selectedProvider]);

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    if (selectedTimeRange === '1h' || selectedTimeRange === '6h') {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (selectedTimeRange === '24h') {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  // Aggregate data for charts (combine data points to reduce noise)
  const aggregatedData = React.useMemo(() => {
    if (!predictionData.length) return [];
    
    const aggregationSize = selectedTimeRange === '1h' ? 1 : 
                           selectedTimeRange === '6h' ? 2 :
                           selectedTimeRange === '24h' ? 3 :
                           selectedTimeRange === '7d' ? 8 : 24;
    
    const aggregated = [];
    for (let i = 0; i < predictionData.length; i += aggregationSize) {
      const chunk = predictionData.slice(i, i + aggregationSize);
      const avgPredicted = chunk.reduce((sum, d) => sum + d.predicted_scu, 0) / chunk.length;
      const avgActual = chunk.reduce((sum, d) => sum + d.actual_scu, 0) / chunk.length;
      const avgAccuracy = chunk.reduce((sum, d) => sum + d.accuracy_percentage, 0) / chunk.length;
      
      aggregated.push({
        timestamp: formatTimestamp(chunk[0].timestamp),
        predicted_scu: Math.round(avgPredicted * 100) / 100,
        actual_scu: Math.round(avgActual * 100) / 100,
        accuracy_percentage: Math.round(avgAccuracy * 100) / 100
      });
    }
    
    return aggregated;
  }, [predictionData, selectedTimeRange]);

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return '📈';
      case 'degrading': return '📉';
      default: return '➖';
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving': return '#10b981';
      case 'degrading': return '#ef4444';
      default: return '#6b7280';
    }
  };

  if (loading) {
    return (
      <div className="prediction-feedback-panel loading">
        <div className="loading-spinner">Loading prediction feedback data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="prediction-feedback-panel error">
        <div className="error-message">{error}</div>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="prediction-feedback-panel">
      <div className="panel-header">
        <div className="header-content">
          <h3>Prediction vs Actual Performance</h3>
          <div className="time-range-controls">
            {(['1h', '6h', '24h', '7d', '30d'] as const).map((range) => (
              <button
                key={range}
                className={`time-btn ${selectedTimeRange === range ? 'active' : ''}`}
                onClick={() => onTimeRangeChange?.(range)}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
        
        {accuracyMetrics && (
          <div className="accuracy-summary">
            <div className="metric-card overall-accuracy">
              <div className="metric-label">Overall Accuracy</div>
              <div className="metric-value">{accuracyMetrics.overall_accuracy.toFixed(1)}%</div>
            </div>
            <div className="metric-card prediction-confidence">
              <div className="metric-label">Confidence</div>
              <div className="metric-value">{accuracyMetrics.prediction_confidence.toFixed(0)}%</div>
            </div>
            <div className="metric-card trend">
              <div className="metric-label">Trend</div>
              <div 
                className="metric-value trend-indicator" 
                style={{ color: getTrendColor(accuracyMetrics.recent_trend) }}
              >
                {getTrendIcon(accuracyMetrics.recent_trend)} {accuracyMetrics.recent_trend}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="charts-container">
        <div className="chart-section">
          <h4>Prediction vs Actual SCU Values</h4>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={aggregatedData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="timestamp" 
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
                label={{ value: 'SCU', angle: -90, position: 'insideLeft' }}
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
                dataKey="predicted_scu" 
                stroke="#3b82f6" 
                strokeWidth={2}
                name="Predicted SCU"
                dot={{ r: 3 }}
              />
              <Line 
                type="monotone" 
                dataKey="actual_scu" 
                stroke="#10b981" 
                strokeWidth={2}
                name="Actual SCU"
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-section">
          <h4>Prediction Accuracy Over Time</h4>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={aggregatedData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="timestamp" 
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <YAxis 
                domain={[70, 100]}
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
                label={{ value: 'Accuracy %', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="accuracy_percentage" 
                stroke="#f59e0b" 
                strokeWidth={2}
                dot={{ r: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {accuracyMetrics && (
        <div className="provider-breakdown">
          <h4>Provider-Specific Accuracy Breakdown</h4>
          <div className="provider-cards">
            {Object.entries(accuracyMetrics.provider_breakdown).map(([provider, metrics]) => (
              <div key={provider} className="provider-card">
                <div className="provider-name">{provider}</div>
                <div className="provider-metrics">
                  <div className="provider-metric">
                    <span className="metric-label">Accuracy:</span>
                    <span className="metric-value">{metrics.accuracy.toFixed(1)}%</span>
                  </div>
                  <div className="provider-metric">
                    <span className="metric-label">Samples:</span>
                    <span className="metric-value">{metrics.sample_count}</span>
                  </div>
                  <div className="provider-metric">
                    <span className="metric-label">Avg Error:</span>
                    <span className="metric-value">{metrics.avg_error.toFixed(2)} SCU</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .prediction-feedback-panel {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .panel-header {
          margin-bottom: 24px;
        }
        
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        
        .header-content h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .time-range-controls {
          display: flex;
          gap: 4px;
          background: #f3f4f6;
          border-radius: 6px;
          padding: 2px;
        }
        
        .time-btn {
          padding: 6px 12px;
          background: transparent;
          border: none;
          border-radius: 4px;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        
        .time-btn:hover {
          background: #e5e7eb;
          color: #374151;
        }
        
        .time-btn.active {
          background: #3b82f6;
          color: white;
        }
        
        .accuracy-summary {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 16px;
        }
        
        .metric-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
          text-align: center;
        }
        
        .metric-label {
          font-size: 0.875rem;
          color: #64748b;
          margin-bottom: 4px;
        }
        
        .metric-value {
          font-size: 1.5rem;
          font-weight: 600;
          color: #1e293b;
        }
        
        .overall-accuracy .metric-value {
          color: #10b981;
        }
        
        .prediction-confidence .metric-value {
          color: #3b82f6;
        }
        
        .trend-indicator {
          font-size: 1rem !important;
          text-transform: capitalize;
        }
        
        .charts-container {
          margin-bottom: 32px;
        }
        
        .chart-section {
          margin-bottom: 32px;
        }
        
        .chart-section h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .provider-breakdown h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .provider-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        
        .provider-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
        }
        
        .provider-name {
          font-weight: 600;
          color: #1e293b;
          margin-bottom: 12px;
          font-size: 1rem;
        }
        
        .provider-metrics {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .provider-metric {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .provider-metric .metric-label {
          font-size: 0.875rem;
          color: #64748b;
        }
        
        .provider-metric .metric-value {
          font-weight: 500;
          color: #1e293b;
          font-size: 0.875rem;
        }
        
        .loading {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
        }
        
        .loading-spinner {
          color: #6b7280;
          font-size: 1rem;
        }
        
        .error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          gap: 16px;
        }
        
        .error-message {
          color: #dc2626;
          font-size: 1rem;
        }
        
        .error button {
          padding: 8px 16px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.875rem;
        }
        
        .error button:hover {
          background: #2563eb;
        }
        
        @media (max-width: 768px) {
          .header-content {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .accuracy-summary {
            grid-template-columns: 1fr;
          }
          
          .provider-cards {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default PredictionFeedbackPanel;