import React, { useState, useEffect } from 'react';
import PredictionFeedbackPanel from './PredictionFeedbackPanel';
import TelemetryDashboard from './TelemetryDashboard';
import CalibrationMonitor from './CalibrationMonitor';
import ErrorBreadcrumbs from './ErrorBreadcrumbs';

type FeedbackSubTab = 'overview' | 'predictions' | 'telemetry' | 'calibration' | 'errors';

interface SystemStatusSummary {
  overall_health: 'healthy' | 'warning' | 'critical';
  prediction_accuracy: number;
  active_telemetry_streams: number;
  calibration_status: 'up_to_date' | 'needs_attention' | 'drifting';
  last_calibration: string;
  system_load: number;
}

interface ExecutionFeedbackTabProps {
  onClose?: () => void;
}

const ExecutionFeedbackTab: React.FC<ExecutionFeedbackTabProps> = ({ onClose: _onClose }) => {
  const [activeSubTab, setActiveSubTab] = useState<FeedbackSubTab>('overview');
  const [systemStatus, setSystemStatus] = useState<SystemStatusSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTimeRange, setSelectedTimeRange] = useState<'1h' | '6h' | '24h' | '7d' | '30d'>('24h');
  const [selectedProvider, setSelectedProvider] = useState<string>('all');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Mock system status data
  const generateSystemStatus = (): SystemStatusSummary => {
    const accuracy = 85 + Math.random() * 12; // 85-97%
    const systemLoad = Math.random() * 100;
    
    let overallHealth: 'healthy' | 'warning' | 'critical' = 'healthy';
    if (accuracy < 90 || systemLoad > 80) {
      overallHealth = 'warning';
    }
    if (accuracy < 85 || systemLoad > 95) {
      overallHealth = 'critical';
    }
    
    const calibrationStatuses = ['up_to_date', 'needs_attention', 'drifting'] as const;
    
    return {
      overall_health: overallHealth,
      prediction_accuracy: Math.round(accuracy * 10) / 10,
      active_telemetry_streams: Math.floor(15 + Math.random() * 25),
      calibration_status: calibrationStatuses[Math.floor(Math.random() * calibrationStatuses.length)],
      last_calibration: new Date(Date.now() - Math.random() * 86400000 * 3).toISOString(), // Last 3 days
      system_load: Math.round(systemLoad * 10) / 10
    };
  };

  const fetchSystemStatus = async () => {
    try {
      // In real implementation:
      // const response = await fetch('/v1/telemetry/system-status');
      // const data = await response.json();
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setSystemStatus(generateSystemStatus());
    } catch (error) {
      console.error('Failed to fetch system status:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSystemStatus();
    
    if (!autoRefresh) return;
    
    const interval = setInterval(fetchSystemStatus, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy': return '#10b981';
      case 'warning': return '#f59e0b';
      case 'critical': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getHealthIcon = (health: string) => {
    switch (health) {
      case 'healthy': return '🟢';
      case 'warning': return '🟡';
      case 'critical': return '🔴';
      default: return '⚪';
    }
  };

  const getCalibrationStatusText = (status: string) => {
    switch (status) {
      case 'up_to_date': return 'Up to Date';
      case 'needs_attention': return 'Needs Attention';
      case 'drifting': return 'Model Drift Detected';
      default: return 'Unknown';
    }
  };

  const handlePredictionFeedbackTimeChange = (range: '1h' | '6h' | '24h' | '7d' | '30d') => {
    setSelectedTimeRange(range);
  };

  const renderOverview = () => {
    if (loading || !systemStatus) {
      return (
        <div className="overview-loading">
          <div className="loading-spinner">Loading system overview...</div>
        </div>
      );
    }

    return (
      <div className="overview-content">
        <div className="system-health-card">
          <div className="health-header">
            <h4>System Health Overview</h4>
            <div className="health-indicator">
              <span className="health-icon">{getHealthIcon(systemStatus.overall_health)}</span>
              <span 
                className="health-status"
                style={{ color: getHealthColor(systemStatus.overall_health) }}
              >
                {systemStatus.overall_health.toUpperCase()}
              </span>
            </div>
          </div>
          
          <div className="health-metrics">
            <div className="metric-card">
              <div className="metric-icon">📊</div>
              <div className="metric-info">
                <div className="metric-label">Prediction Accuracy</div>
                <div className="metric-value">{systemStatus.prediction_accuracy.toFixed(1)}%</div>
              </div>
            </div>
            
            <div className="metric-card">
              <div className="metric-icon">📡</div>
              <div className="metric-info">
                <div className="metric-label">Active Telemetry</div>
                <div className="metric-value">{systemStatus.active_telemetry_streams} streams</div>
              </div>
            </div>
            
            <div className="metric-card">
              <div className="metric-icon">⚙️</div>
              <div className="metric-info">
                <div className="metric-label">Calibration Status</div>
                <div className={`metric-value status-${systemStatus.calibration_status}`}>
                  {getCalibrationStatusText(systemStatus.calibration_status)}
                </div>
              </div>
            </div>
            
            <div className="metric-card">
              <div className="metric-icon">💻</div>
              <div className="metric-info">
                <div className="metric-label">System Load</div>
                <div className="metric-value">{systemStatus.system_load.toFixed(1)}%</div>
              </div>
            </div>
          </div>
        </div>

        <div className="quick-actions">
          <h4>Quick Actions</h4>
          <div className="action-buttons">
            <button 
              className="action-btn primary"
              onClick={() => setActiveSubTab('predictions')}
            >
              📈 View Predictions
            </button>
            <button 
              className="action-btn secondary"
              onClick={() => setActiveSubTab('telemetry')}
            >
              📡 Live Telemetry
            </button>
            <button 
              className="action-btn secondary"
              onClick={() => setActiveSubTab('calibration')}
            >
              ⚙️ Model Calibration
            </button>
            <button 
              className="action-btn secondary"
              onClick={() => setActiveSubTab('errors')}
            >
              🚨 Error Diagnostics
            </button>
          </div>
        </div>

        <div className="system-alerts">
          <h4>System Alerts</h4>
          <div className="alerts-list">
            {systemStatus.calibration_status === 'drifting' && (
              <div className="alert warning">
                <div className="alert-icon">⚠️</div>
                <div className="alert-content">
                  <div className="alert-title">Model Drift Detected</div>
                  <div className="alert-message">
                    Some workload prediction models are showing drift. Consider running calibration.
                  </div>
                </div>
                <button 
                  className="alert-action"
                  onClick={() => setActiveSubTab('calibration')}
                >
                  View Details
                </button>
              </div>
            )}
            
            {systemStatus.prediction_accuracy < 90 && (
              <div className="alert warning">
                <div className="alert-icon">📉</div>
                <div className="alert-content">
                  <div className="alert-title">Prediction Accuracy Below Threshold</div>
                  <div className="alert-message">
                    System prediction accuracy is {systemStatus.prediction_accuracy.toFixed(1)}%, below the 90% target.
                  </div>
                </div>
                <button 
                  className="alert-action"
                  onClick={() => setActiveSubTab('predictions')}
                >
                  Investigate
                </button>
              </div>
            )}
            
            {systemStatus.system_load > 85 && (
              <div className="alert critical">
                <div className="alert-icon">🔥</div>
                <div className="alert-content">
                  <div className="alert-title">High System Load</div>
                  <div className="alert-message">
                    System load is at {systemStatus.system_load.toFixed(1)}%. Performance may be impacted.
                  </div>
                </div>
                <button 
                  className="alert-action"
                  onClick={() => setActiveSubTab('telemetry')}
                >
                  Monitor
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="execution-feedback-tab">
      <div className="tab-header">
        <div className="header-content">
          <div className="title-section">
            <h2>Execution Feedback Loop</h2>
            <p>Monitor and optimize SCU prediction accuracy through real-time telemetry and model calibration</p>
          </div>
          
          <div className="header-controls">
            <div className="control-group">
              <label>Provider:</label>
              <select 
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="control-select"
              >
                <option value="all">All Providers</option>
                <option value="AWS">AWS</option>
                <option value="Azure">Azure</option>
                <option value="GCP">GCP</option>
                <option value="On-Premise">On-Premise</option>
              </select>
            </div>
            
            <div className="control-group">
              <label>
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                />
                Auto-refresh
              </label>
            </div>
          </div>
        </div>
        
        <nav className="sub-tab-nav">
          <button
            className={`sub-tab ${activeSubTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('overview')}
          >
            📋 Overview
          </button>
          <button
            className={`sub-tab ${activeSubTab === 'predictions' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('predictions')}
          >
            📈 Prediction Feedback
          </button>
          <button
            className={`sub-tab ${activeSubTab === 'telemetry' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('telemetry')}
          >
            📡 Live Telemetry
          </button>
          <button
            className={`sub-tab ${activeSubTab === 'calibration' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('calibration')}
          >
            ⚙️ Model Calibration
          </button>
          <button
            className={`sub-tab ${activeSubTab === 'errors' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('errors')}
          >
            🚨 Error Diagnostics
          </button>
        </nav>
      </div>

      <div className="tab-content">
        {activeSubTab === 'overview' && renderOverview()}
        
        {activeSubTab === 'predictions' && (
          <PredictionFeedbackPanel
            selectedTimeRange={selectedTimeRange}
            onTimeRangeChange={handlePredictionFeedbackTimeChange}
            selectedProvider={selectedProvider}
          />
        )}
        
        {activeSubTab === 'telemetry' && (
          <TelemetryDashboard
            selectedProvider={selectedProvider}
            selectedWorkloadType="all"
            timeRange={selectedTimeRange === '30d' ? '7d' : selectedTimeRange}
            refreshInterval={autoRefresh ? 10000 : undefined}
          />
        )}
        
        {activeSubTab === 'calibration' && (
          <CalibrationMonitor
            autoRefresh={autoRefresh}
            refreshInterval={15000}
            onCoefficientUpdate={(workloadType, newValue) => {
              console.log(`Updated ${workloadType} coefficient to ${newValue}`);
            }}
            onCalibrationTrigger={(triggerType) => {
              console.log(`Calibration triggered: ${triggerType}`);
            }}
          />
        )}
        
        {activeSubTab === 'errors' && (
          <div className="errors-tab-content">
            <ErrorBreadcrumbs 
              maxErrors={15}
              showOnlyRecent={true}
              onErrorSelect={(error) => {
                console.log('Selected error:', error);
              }}
            />
          </div>
        )}
      </div>

      <style>{`
        .execution-feedback-tab {
          background: #f8fafc;
          min-height: 100vh;
        }
        
        .tab-header {
          background: white;
          border-bottom: 1px solid #e5e7eb;
          padding: 24px 24px 0 24px;
        }
        
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 20px;
        }
        
        .title-section h2 {
          margin: 0 0 8px 0;
          font-size: 1.75rem;
          font-weight: 600;
          color: #111827;
        }
        
        .title-section p {
          margin: 0;
          font-size: 1rem;
          color: #6b7280;
          max-width: 600px;
        }
        
        .header-controls {
          display: flex;
          align-items: center;
          gap: 24px;
        }
        
        .control-group {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
        }
        
        .control-group label {
          color: #374151;
          font-weight: 500;
        }
        
        .control-select {
          padding: 6px 10px;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          background: white;
          font-size: 0.875rem;
        }
        
        .sub-tab-nav {
          display: flex;
          gap: 2px;
          background: #f3f4f6;
          border-radius: 8px 8px 0 0;
          padding: 4px;
        }
        
        .sub-tab {
          padding: 12px 20px;
          background: transparent;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          transition: all 0.15s ease;
          white-space: nowrap;
        }
        
        .sub-tab:hover {
          background: rgba(59, 130, 246, 0.1);
          color: #3b82f6;
        }
        
        .sub-tab.active {
          background: white;
          color: #3b82f6;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .tab-content {
          padding: 0;
        }
        
        .errors-tab-content {
          padding: 24px;
        }
        
        .overview-content {
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 32px;
        }
        
        .overview-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
        }
        
        .loading-spinner {
          color: #6b7280;
          font-size: 1.125rem;
        }
        
        .system-health-card {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .health-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        
        .health-header h4 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .health-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .health-icon {
          font-size: 1.25rem;
        }
        
        .health-status {
          font-size: 0.875rem;
          font-weight: 600;
        }
        
        .health-metrics {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        
        .metric-card {
          display: flex;
          align-items: center;
          gap: 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
        }
        
        .metric-icon {
          font-size: 1.5rem;
          width: 40px;
          text-align: center;
        }
        
        .metric-info {
          flex: 1;
        }
        
        .metric-label {
          font-size: 0.875rem;
          color: #6b7280;
          margin-bottom: 4px;
        }
        
        .metric-value {
          font-size: 1.125rem;
          font-weight: 600;
          color: #111827;
        }
        
        .metric-value.status-up_to_date {
          color: #10b981;
        }
        
        .metric-value.status-needs_attention {
          color: #f59e0b;
        }
        
        .metric-value.status-drifting {
          color: #ef4444;
        }
        
        .quick-actions {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .quick-actions h4 {
          margin: 0 0 16px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .action-buttons {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        
        .action-btn {
          padding: 12px 20px;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .action-btn.primary {
          background: #3b82f6;
          color: white;
        }
        
        .action-btn.primary:hover {
          background: #2563eb;
        }
        
        .action-btn.secondary {
          background: #f3f4f6;
          color: #374151;
          border: 1px solid #d1d5db;
        }
        
        .action-btn.secondary:hover {
          background: #e5e7eb;
        }
        
        .system-alerts {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .system-alerts h4 {
          margin: 0 0 16px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .alerts-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .alert {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px;
          border-radius: 8px;
          border: 1px solid;
        }
        
        .alert.warning {
          background: #fef3c7;
          border-color: #f59e0b;
        }
        
        .alert.critical {
          background: #fee2e2;
          border-color: #ef4444;
        }
        
        .alert-icon {
          font-size: 1.25rem;
          flex-shrink: 0;
          margin-top: 2px;
        }
        
        .alert-content {
          flex: 1;
        }
        
        .alert-title {
          font-size: 0.875rem;
          font-weight: 600;
          color: #111827;
          margin-bottom: 4px;
        }
        
        .alert-message {
          font-size: 0.875rem;
          color: #6b7280;
        }
        
        .alert-action {
          padding: 6px 12px;
          background: white;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          color: #374151;
          flex-shrink: 0;
        }
        
        .alert-action:hover {
          background: #f3f4f6;
        }
        
        @media (max-width: 1024px) {
          .header-content {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .health-metrics {
            grid-template-columns: 1fr;
          }
          
          .action-buttons {
            flex-direction: column;
          }
        }
        
        @media (max-width: 768px) {
          .tab-header {
            padding: 16px 16px 0 16px;
          }
          
          .overview-content {
            padding: 16px;
          }
          
          .sub-tab-nav {
            overflow-x: auto;
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
          
          .sub-tab-nav::-webkit-scrollbar {
            display: none;
          }
          
          .sub-tab {
            flex-shrink: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default ExecutionFeedbackTab;