import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface WEMCoefficient {
  workload_type: string;
  current_value: number;
  recommended_value: number;
  last_updated: string;
  update_reason: string;
  confidence_score: number;
  drift_detected: boolean;
}

interface CalibrationHistory {
  timestamp: string;
  trigger_type: 'automatic' | 'manual' | 'drift_detection' | 'scheduled';
  coefficients_updated: number;
  performance_impact: number;
  accuracy_improvement: number;
  status: 'completed' | 'failed' | 'in_progress';
}

interface ModelValidationMetrics {
  cross_validation_score: number;
  prediction_accuracy: number;
  bias_score: number;
  variance_score: number;
  last_validation: string;
  validation_status: 'valid' | 'needs_attention' | 'critical';
}

interface CalibrationMonitorProps {
  autoRefresh?: boolean;
  refreshInterval?: number;
  onCoefficientUpdate?: (workloadType: string, newValue: number) => void;
  onCalibrationTrigger?: (triggerType: string) => void;
}

const CalibrationMonitor: React.FC<CalibrationMonitorProps> = ({
  autoRefresh = true,
  refreshInterval = 15000, // 15 seconds
  onCoefficientUpdate,
  onCalibrationTrigger
}) => {
  const [coefficients, setCoefficients] = useState<WEMCoefficient[]>([]);
  const [calibrationHistory, setCalibrationHistory] = useState<CalibrationHistory[]>([]);
  const [validationMetrics, setValidationMetrics] = useState<ModelValidationMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calibrationInProgress, setCalibrationInProgress] = useState(false);
  const [selectedWorkloadType, setSelectedWorkloadType] = useState<string>('all');

  // Mock data generation
  const generateMockCoefficients = (): WEMCoefficient[] => {
    const workloadTypes = ['ai.training', 'ai.inference', 'hpc.simulation', 'hpc.modeling', 'data.analytics', 'web.serving', 'database'];
    
    return workloadTypes.map(workload => {
      const currentValue = 0.8 + Math.random() * 0.4; // 0.8 - 1.2
      const recommendedValue = currentValue + (Math.random() - 0.5) * 0.1; // Small adjustment
      const driftDetected = Math.random() < 0.2; // 20% chance of drift
      
      return {
        workload_type: workload,
        current_value: Math.round(currentValue * 1000) / 1000,
        recommended_value: Math.round(recommendedValue * 1000) / 1000,
        last_updated: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString(), // Last 7 days
        update_reason: driftDetected ? 'Performance drift detected' : 'Scheduled optimization',
        confidence_score: Math.round((0.7 + Math.random() * 0.25) * 100),
        drift_detected: driftDetected
      };
    });
  };

  const generateMockHistory = (): CalibrationHistory[] => {
    const history: CalibrationHistory[] = [];
    const now = new Date();
    
    for (let i = 0; i < 20; i++) {
      const timestamp = new Date(now.getTime() - (i * 12 * 60 * 60 * 1000)); // Every 12 hours
      const triggerTypes = ['automatic', 'manual', 'drift_detection', 'scheduled'] as const;
      const statuses = ['completed', 'failed', 'in_progress'] as const;
      
      history.push({
        timestamp: timestamp.toISOString(),
        trigger_type: triggerTypes[Math.floor(Math.random() * triggerTypes.length)],
        coefficients_updated: Math.floor(1 + Math.random() * 7),
        performance_impact: Math.round((Math.random() - 0.5) * 10 * 100) / 100, // -5% to +5%
        accuracy_improvement: Math.round(Math.random() * 3 * 100) / 100, // 0% to 3%
        status: i === 0 && calibrationInProgress ? 'in_progress' : statuses[Math.floor(Math.random() * 2)] // Avoid failed for recent
      });
    }
    
    return history;
  };

  const generateMockValidationMetrics = (): ModelValidationMetrics => {
    const accuracy = 85 + Math.random() * 12; // 85-97%
    const bias = Math.random() * 0.1; // 0-10%
    const variance = Math.random() * 0.15; // 0-15%
    
    let status: 'valid' | 'needs_attention' | 'critical' = 'valid';
    if (accuracy < 90 || bias > 0.07 || variance > 0.12) {
      status = 'needs_attention';
    }
    if (accuracy < 85 || bias > 0.1 || variance > 0.15) {
      status = 'critical';
    }
    
    return {
      cross_validation_score: Math.round(accuracy * 10) / 10,
      prediction_accuracy: Math.round(accuracy * 10) / 10,
      bias_score: Math.round(bias * 1000) / 1000,
      variance_score: Math.round(variance * 1000) / 1000,
      last_validation: new Date(Date.now() - Math.random() * 3600000 * 24).toISOString(), // Last 24 hours
      validation_status: status
    };
  };

  const fetchCalibrationData = async () => {
    try {
      setLoading(true);
      
      // In real implementation:
      // const [coeffsRes, historyRes, validationRes] = await Promise.all([
      //   fetch('/v1/calibration/coefficients'),
      //   fetch('/v1/calibration/history'),
      //   fetch('/v1/calibration/validation-metrics')
      // ]);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 600));
      
      setCoefficients(generateMockCoefficients());
      setCalibrationHistory(generateMockHistory());
      setValidationMetrics(generateMockValidationMetrics());
      setError(null);
    } catch (err) {
      setError('Failed to fetch calibration data');
      console.error('Calibration data fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleManualCalibration = async () => {
    if (calibrationInProgress) return;
    
    setCalibrationInProgress(true);
    try {
      // In real implementation:
      // await fetch('/v1/calibration/trigger', { method: 'POST', body: JSON.stringify({ trigger_type: 'manual' }) });
      
      await new Promise(resolve => setTimeout(resolve, 3000)); // Simulate calibration time
      
      onCalibrationTrigger?.('manual');
      await fetchCalibrationData(); // Refresh data
    } catch (err) {
      console.error('Manual calibration error:', err);
    } finally {
      setCalibrationInProgress(false);
    }
  };

  const handleCoefficientUpdate = async (workloadType: string, newValue: number) => {
    try {
      // In real implementation:
      // await fetch(`/v1/calibration/coefficients/${workloadType}`, {
      //   method: 'PUT',
      //   body: JSON.stringify({ value: newValue })
      // });
      
      setCoefficients(prev => 
        prev.map(coeff => 
          coeff.workload_type === workloadType 
            ? { ...coeff, current_value: newValue, last_updated: new Date().toISOString() }
            : coeff
        )
      );
      
      onCoefficientUpdate?.(workloadType, newValue);
    } catch (err) {
      console.error('Coefficient update error:', err);
    }
  };

  useEffect(() => {
    fetchCalibrationData();
    
    if (!autoRefresh) return;
    
    const interval = setInterval(fetchCalibrationData, refreshInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval]);

  const filteredCoefficients = selectedWorkloadType === 'all' 
    ? coefficients 
    : coefficients.filter(c => c.workload_type === selectedWorkloadType);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid': return '#10b981';
      case 'needs_attention': return '#f59e0b';
      case 'critical': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'valid': return '✅';
      case 'needs_attention': return '⚠️';
      case 'critical': return '❌';
      default: return '❓';
    }
  };

  const historyChartData = calibrationHistory.slice(0, 10).reverse().map(item => ({
    timestamp: new Date(item.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }),
    performance_impact: item.performance_impact,
    accuracy_improvement: item.accuracy_improvement,
    coefficients_updated: item.coefficients_updated
  }));

  if (loading) {
    return (
      <div className="calibration-monitor loading">
        <div className="loading-spinner">Loading calibration data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="calibration-monitor error">
        <div className="error-message">{error}</div>
        <button onClick={() => fetchCalibrationData()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="calibration-monitor">
      <div className="monitor-header">
        <div className="header-content">
          <h3>Model Calibration Monitor</h3>
          <div className="header-controls">
            <select 
              value={selectedWorkloadType}
              onChange={(e) => setSelectedWorkloadType(e.target.value)}
              className="workload-filter"
            >
              <option value="all">All Workloads</option>
              {coefficients.map(coeff => (
                <option key={coeff.workload_type} value={coeff.workload_type}>
                  {coeff.workload_type}
                </option>
              ))}
            </select>
            <button
              onClick={handleManualCalibration}
              disabled={calibrationInProgress}
              className="calibration-trigger"
            >
              {calibrationInProgress ? 'Calibrating...' : 'Trigger Calibration'}
            </button>
          </div>
        </div>
        
        {validationMetrics && (
          <div className="validation-status">
            <div className="status-card">
              <div className={`status-indicator ${validationMetrics.validation_status}`}>
                <span className="status-icon">{getStatusIcon(validationMetrics.validation_status)}</span>
                <div className="status-info">
                  <div className="status-label">Model Status</div>
                  <div className="status-value" style={{ color: getStatusColor(validationMetrics.validation_status) }}>
                    {validationMetrics.validation_status.replace('_', ' ').toUpperCase()}
                  </div>
                </div>
              </div>
            </div>
            <div className="metrics-summary">
              <div className="metric">
                <span className="metric-label">Accuracy:</span>
                <span className="metric-value">{validationMetrics.prediction_accuracy.toFixed(1)}%</span>
              </div>
              <div className="metric">
                <span className="metric-label">Bias:</span>
                <span className="metric-value">{(validationMetrics.bias_score * 100).toFixed(1)}%</span>
              </div>
              <div className="metric">
                <span className="metric-label">Variance:</span>
                <span className="metric-value">{(validationMetrics.variance_score * 100).toFixed(1)}%</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="monitor-content">
        <div className="coefficients-section">
          <h4>Current WEM Coefficients</h4>
          <div className="coefficients-table">
            <div className="table-header">
              <div>Workload Type</div>
              <div>Current Value</div>
              <div>Recommended</div>
              <div>Drift Status</div>
              <div>Last Updated</div>
              <div>Actions</div>
            </div>
            {filteredCoefficients.map(coeff => (
              <div key={coeff.workload_type} className={`table-row ${coeff.drift_detected ? 'drift-detected' : ''}`}>
                <div className="workload-type">{coeff.workload_type}</div>
                <div className="current-value">
                  <input
                    type="number"
                    value={coeff.current_value}
                    onChange={(e) => handleCoefficientUpdate(coeff.workload_type, parseFloat(e.target.value))}
                    step={0.001}
                    min={0.1}
                    max={2.0}
                    className="coefficient-input"
                  />
                </div>
                <div className="recommended-value">
                  {coeff.recommended_value.toFixed(3)}
                  {Math.abs(coeff.current_value - coeff.recommended_value) > 0.01 && (
                    <button
                      onClick={() => handleCoefficientUpdate(coeff.workload_type, coeff.recommended_value)}
                      className="apply-recommended"
                    >
                      Apply
                    </button>
                  )}
                </div>
                <div className={`drift-status ${coeff.drift_detected ? 'detected' : 'stable'}`}>
                  {coeff.drift_detected ? '🔄 Drift' : '✅ Stable'}
                </div>
                <div className="last-updated">
                  {new Date(coeff.last_updated).toLocaleString([], { 
                    month: 'short', 
                    day: 'numeric', 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </div>
                <div className="confidence-score">
                  <div className="confidence-bar">
                    <div 
                      className="confidence-fill" 
                      style={{ width: `${coeff.confidence_score}%` }}
                    ></div>
                  </div>
                  <span>{coeff.confidence_score}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="charts-section">
          <div className="chart-panel">
            <h4>Calibration Impact History</h4>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={historyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="timestamp" tick={{ fontSize: 12 }} stroke="#6b7280" />
                <YAxis tick={{ fontSize: 12 }} stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: '#f9fafb',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px'
                  }}
                />
                <Legend />
                <Bar dataKey="performance_impact" fill="#3b82f6" name="Performance Impact %" />
                <Bar dataKey="accuracy_improvement" fill="#10b981" name="Accuracy Improvement %" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-panel">
            <h4>Coefficient Updates Timeline</h4>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={historyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="timestamp" tick={{ fontSize: 12 }} stroke="#6b7280" />
                <YAxis tick={{ fontSize: 12 }} stroke="#6b7280" />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="coefficients_updated" 
                  stroke="#8b5cf6" 
                  strokeWidth={2}
                  name="Coefficients Updated"
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="history-section">
          <h4>Recent Calibration History</h4>
          <div className="history-table">
            <div className="table-header">
              <div>Timestamp</div>
              <div>Trigger</div>
              <div>Updated</div>
              <div>Performance</div>
              <div>Accuracy</div>
              <div>Status</div>
            </div>
            {calibrationHistory.slice(0, 8).map((entry, index) => (
              <div key={index} className={`table-row ${entry.status}`}>
                <div className="timestamp">
                  {new Date(entry.timestamp).toLocaleString([], { 
                    month: 'short', 
                    day: 'numeric', 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </div>
                <div className="trigger-type">{entry.trigger_type.replace('_', ' ')}</div>
                <div className="coefficients-updated">{entry.coefficients_updated} coeffs</div>
                <div className={`performance-impact ${entry.performance_impact >= 0 ? 'positive' : 'negative'}`}>
                  {entry.performance_impact > 0 ? '+' : ''}{entry.performance_impact.toFixed(1)}%
                </div>
                <div className="accuracy-improvement">+{entry.accuracy_improvement.toFixed(1)}%</div>
                <div className={`status ${entry.status}`}>
                  {entry.status === 'completed' && '✅'}
                  {entry.status === 'failed' && '❌'}
                  {entry.status === 'in_progress' && '⏳'}
                  {entry.status}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .calibration-monitor {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .monitor-header {
          margin-bottom: 32px;
        }
        
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        
        .header-content h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .header-controls {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        
        .workload-filter {
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: white;
          font-size: 0.875rem;
        }
        
        .calibration-trigger {
          padding: 8px 16px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        
        .calibration-trigger:hover:not(:disabled) {
          background: #2563eb;
        }
        
        .calibration-trigger:disabled {
          background: #9ca3af;
          cursor: not-allowed;
        }
        
        .validation-status {
          display: flex;
          align-items: center;
          gap: 24px;
          padding: 16px;
          background: #f8fafc;
          border-radius: 8px;
        }
        
        .status-card {
          display: flex;
          align-items: center;
        }
        
        .status-indicator {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .status-icon {
          font-size: 1.5rem;
        }
        
        .status-info {
          display: flex;
          flex-direction: column;
        }
        
        .status-label {
          font-size: 0.75rem;
          color: #6b7280;
          margin-bottom: 2px;
        }
        
        .status-value {
          font-size: 0.875rem;
          font-weight: 600;
        }
        
        .metrics-summary {
          display: flex;
          gap: 24px;
        }
        
        .metric {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        
        .metric-label {
          font-size: 0.75rem;
          color: #6b7280;
        }
        
        .metric-value {
          font-size: 0.875rem;
          font-weight: 600;
          color: #111827;
        }
        
        .coefficients-section {
          margin-bottom: 32px;
        }
        
        .coefficients-section h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .coefficients-table {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr 1.5fr 1fr;
          gap: 1px;
          background: #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }
        
        .table-header {
          display: contents;
        }
        
        .table-header > div {
          background: #f3f4f6;
          padding: 12px;
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
        }
        
        .table-row {
          display: contents;
        }
        
        .table-row > div {
          background: white;
          padding: 12px;
          display: flex;
          align-items: center;
          font-size: 0.875rem;
        }
        
        .table-row.drift-detected > div {
          background: #fef3c7;
        }
        
        .coefficient-input {
          width: 80px;
          padding: 4px 8px;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          font-size: 0.875rem;
        }
        
        .recommended-value {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .apply-recommended {
          padding: 2px 6px;
          background: #10b981;
          color: white;
          border: none;
          border-radius: 3px;
          font-size: 0.75rem;
          cursor: pointer;
        }
        
        .drift-status.detected {
          color: #f59e0b;
          font-weight: 600;
        }
        
        .drift-status.stable {
          color: #10b981;
          font-weight: 600;
        }
        
        .confidence-score {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .confidence-bar {
          width: 40px;
          height: 8px;
          background: #e5e7eb;
          border-radius: 4px;
          overflow: hidden;
        }
        
        .confidence-fill {
          height: 100%;
          background: #3b82f6;
          transition: width 0.3s ease;
        }
        
        .charts-section {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          margin-bottom: 32px;
        }
        
        .chart-panel {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
        }
        
        .chart-panel h4 {
          margin: 0 0 16px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }
        
        .history-section h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .history-table {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr 1fr 1fr 1fr;
          gap: 1px;
          background: #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }
        
        .performance-impact.positive {
          color: #10b981;
          font-weight: 600;
        }
        
        .performance-impact.negative {
          color: #ef4444;
          font-weight: 600;
        }
        
        .status.completed {
          color: #10b981;
          font-weight: 600;
        }
        
        .status.failed {
          color: #ef4444;
          font-weight: 600;
        }
        
        .status.in_progress {
          color: #f59e0b;
          font-weight: 600;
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
        }
        
        @media (max-width: 1024px) {
          .charts-section {
            grid-template-columns: 1fr;
          }
          
          .coefficients-table {
            grid-template-columns: 1fr;
            gap: 8px;
          }
          
          .table-row > div {
            display: block;
            padding: 8px 12px;
          }
          
          .history-table {
            grid-template-columns: 1fr;
          }
        }
        
        @media (max-width: 768px) {
          .header-content {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .validation-status {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .metrics-summary {
            justify-content: space-around;
          }
        }
      `}</style>
    </div>
  );
};

export default CalibrationMonitor;