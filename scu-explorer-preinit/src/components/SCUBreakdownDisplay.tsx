import React, { useState } from 'react';
import { useAppSelector } from '../hooks/redux';
import { useConfig } from '../contexts/ConfigContext';

interface TooltipProps {
  content: string;
  spec_link?: string;
  children: React.ReactNode;
}

const Tooltip: React.FC<TooltipProps> = ({ content, spec_link, children }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="tooltip-container">
      <div
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        className="tooltip-trigger"
      >
        {children}
      </div>
      {isVisible && (
        <div className="tooltip-content">
          <p>{content}</p>
          {spec_link && (
            <a 
              href={spec_link} 
              target="_blank" 
              rel="noopener noreferrer"
              className="spec-link"
            >
              View Specification →
            </a>
          )}
        </div>
      )}
    </div>
  );
};

const SCUBreakdownDisplay: React.FC = () => {
  const loading = useAppSelector(state => state.scu.loading);
  const error = useAppSelector(state => state.scu.lastError);
  const result = useAppSelector(state => state.scu.result);
  const [viewMode, setViewMode] = useState<'simple' | 'advanced'>('simple');

  if (loading) {
    return (
      <div className="scu-breakdown loading">
        <div className="loading-spinner"></div>
        <span>Calculating SCU breakdown...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="scu-breakdown error">
        <div className="error-icon">⚠</div>
        <h3>Calculation Error</h3>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  const confidenceInterval = {
    lower: (result?.effective ?? 0) * 0.85, // ±15% example
    upper: (result?.effective ?? 0) * 1.15,
    variance: 0.15
  };

  return (
    <div className="scu-breakdown">
      <div className="breakdown-header">
        <h3>SCU Calculation Breakdown</h3>
        <div className="view-toggle">
          <button
            className={viewMode === 'simple' ? 'active' : ''}
            onClick={() => setViewMode('simple')}
          >
            Simple
          </button>
          <button
            className={viewMode === 'advanced' ? 'active' : ''}
            onClick={() => setViewMode('advanced')}
          >
            Advanced
          </button>
        </div>
      </div>

      {/* Mathematical Formula Display */}
      <div className="formula-display">
        <Tooltip
          content="Service Compute Unit (SCU) is the standard unit for measuring compute capacity across cloud providers"
          spec_link="#"
        >
          <span className="formula">
            <strong>SCU</strong> = 
            <span className="component raw-scu">RawSCU</span> × 
            <span className="component wem">WEM</span> × 
            <span className="component sf">SF</span>
          </span>
        </Tooltip>
      </div>

      {/* Main Calculation Result */}
      <div className="main-result">
        <Tooltip
          content="Final computed SCU value representing effective compute capacity"
        >
          <div className="result-card primary">
            <label>Effective SCU</label>
            <div className="value large">{(result?.effective ?? 0).toFixed(4)}</div>
            <div className="confidence">
              ±{(confidenceInterval.variance * 100).toFixed(1)}% 
              ({confidenceInterval.lower.toFixed(3)} - {confidenceInterval.upper.toFixed(3)})
            </div>
          </div>
        </Tooltip>
      </div>

      {/* Component Breakdown */}
      <div className="component-breakdown">
        <Tooltip
          content="Raw SCU represents the baseline compute capacity before efficiency adjustments"
          spec_link="#"
        >
          <div className="component-card">
            <label>Raw SCU</label>
            <div className="value">{(result?.base ?? 0).toFixed(4)}</div>
            <div className="description">Base compute units</div>
          </div>
        </Tooltip>

        <span className="operator">×</span>

        <Tooltip
          content="Workload Efficiency Multiplier accounts for how efficiently the workload uses compute resources"
          spec_link="#"
        >
          <div className="component-card">
            <label>WEM</label>
            <div className="value">N/A (v1.1)</div>
            <div className="description">Workload efficiency</div>
          </div>
        </Tooltip>

        <span className="operator">×</span>

        <Tooltip
          content="Scaling Factor represents efficiency changes as you scale across multiple nodes"
          spec_link="#"
        >
          <div className="component-card">
            <label>SF</label>
            <div className="value">N/A (v1.1)</div>
            <div className="description">Scaling efficiency</div>
          </div>
        </Tooltip>
      </div>

      {/* Component Attribution */}
      {result?.components && (() => {
        const EPS = 1e-9;
        const round6 = (x: number) => Number.isFinite(x) ? Math.round(x * 1e6) / 1e6 : 0;
        const { getLabel, getColor } = useConfig();
        
        const entries = Object.entries(result.components)
          .map(([key, value]) => ({ key, value: Number(value) }))
          .filter(({ value }) => Math.abs(value) > EPS)
          .sort((a, b) => b.value - a.value);
        
        if (entries.length === 0) return null;
        
        const max = Math.max(...entries.map(i => Math.abs(i.value)));
        
        return (
          <div className="component-attribution">
            <h4>Component Attribution (v1.1)</h4>
            <div className="component-list">
              {entries.map(({ key, value }) => {
                const label = getLabel(key);
                const color = getColor(key);
                const pct = max > 0 ? Math.min(100, Math.round(Math.abs(value) / max * 100)) : 0;
                return (
                  <div key={key} className="component-item">
                    <div className="component-header">
                      <span className="component-label">{label}</span>
                      <span className="component-value">{round6(value).toFixed(6)}</span>
                    </div>
                    <div className="component-bar-container">
                      <div 
                        className="component-bar" 
                        style={{ 
                          width: `${pct}%`, 
                          backgroundColor: color 
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="attribution-note">
              Values rounded to 6 decimals. Bars scaled relative to the largest component.
            </p>
          </div>
        );
      })()}

      {/* Advanced View */}
      {viewMode === 'advanced' && (
        <div className="advanced-breakdown">
          {/* WEM multipliers (separate from component attribution) */}
          {result?.wem && (
            <div className="wem-section">
              <h4>Advanced — WEM Multipliers</h4>
              <div className="wem-components">
                {Object.entries(result.wem).map(([k, v]) => (
                  <div key={k} className="wem-card">
                    <label>{k}</label>
                    <div className="value">{Number(v).toFixed(6)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="confidence-details">
            <h4>Confidence Analysis</h4>
            <div className="confidence-metrics">
              <div className="metric">
                <label>Calculation Time</label>
                <div>{result?.responseMs ?? 0}ms</div>
              </div>
              <div className="metric">
                <label>Variance</label>
                <div>±{(confidenceInterval.variance * 100).toFixed(1)}%</div>
              </div>
              <div className="metric">
                <label>Model Version</label>
                <div>v1.0.0</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {result?.responseMs && (
        <div className="last-updated">
          Last calculated: {Date.now()}
        </div>
      )}

      <style>{`
        .scu-breakdown {
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .breakdown-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .breakdown-header h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .view-toggle {
          display: flex;
          border-radius: 8px;
          overflow: hidden;
          border: 1px solid #e5e7eb;
        }

        .view-toggle button {
          padding: 8px 16px;
          border: none;
          background: #f9fafb;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          transition: all 0.15s ease;
        }

        .view-toggle button.active {
          background: #2563eb;
          color: white;
        }

        .formula-display {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
          margin-bottom: 20px;
          text-align: center;
        }

        .formula {
          font-size: 1.125rem;
          font-weight: 600;
        }

        .component {
          color: #2563eb;
          margin: 0 4px;
        }

        .main-result {
          margin-bottom: 24px;
        }

        .result-card {
          text-align: center;
          padding: 20px;
          border-radius: 12px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .result-card label {
          display: block;
          font-size: 0.875rem;
          opacity: 0.9;
          margin-bottom: 8px;
        }

        .value.large {
          font-size: 2.5rem;
          font-weight: 700;
          line-height: 1;
          margin-bottom: 8px;
        }

        .confidence {
          font-size: 0.875rem;
          opacity: 0.9;
        }

        .component-breakdown {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }

        .component-card {
          text-align: center;
          padding: 16px;
          border-radius: 8px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          min-width: 100px;
        }

        .component-card label {
          display: block;
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
          margin-bottom: 4px;
        }

        .component-card .value {
          font-size: 1.25rem;
          font-weight: 700;
          color: #2563eb;
          margin-bottom: 4px;
        }

        .component-card .description {
          font-size: 0.75rem;
          color: #6b7280;
        }

        .operator {
          font-size: 1.5rem;
          font-weight: 600;
          color: #6b7280;
        }

        .advanced-breakdown {
          border-top: 1px solid #e5e7eb;
          padding-top: 24px;
        }

        .advanced-breakdown h4 {
          margin: 0 0 16px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }

        .component-attribution {
          margin-bottom: 24px;
          border-top: 1px solid #e5e7eb;
          padding-top: 24px;
        }

        .component-attribution h4 {
          margin: 0 0 16px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }

        .component-list {
          display: grid;
          gap: 12px;
        }

        .component-item {
          padding: 12px;
          background: #f8fafc;
          border-radius: 6px;
          border: 1px solid #e2e8f0;
        }

        .component-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .component-label {
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
        }

        .component-value {
          font-size: 0.875rem;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          color: #2563eb;
          font-weight: 600;
        }

        .component-bar-container {
          height: 6px;
          background: #e5e7eb;
          border-radius: 3px;
          overflow: hidden;
        }

        .component-bar {
          height: 100%;
          border-radius: 3px;
          transition: width 0.3s ease;
        }

        .attribution-note {
          margin-top: 12px;
          font-size: 0.75rem;
          color: #6b7280;
          font-style: italic;
        }

        .wem-section {
          margin-bottom: 24px;
        }

        .wem-components {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }

        .wem-card {
          text-align: center;
          padding: 12px;
          border-radius: 6px;
          background: #fef3c7;
          border: 1px solid #f59e0b;
          min-width: 60px;
        }

        .wem-card label {
          display: block;
          font-size: 0.75rem;
          font-weight: 600;
          color: #92400e;
          margin-bottom: 4px;
        }

        .wem-card .value {
          font-size: 1rem;
          font-weight: 700;
          color: #f59e0b;
        }

        .confidence-details {
          background: #f8fafc;
          border-radius: 8px;
          padding: 16px;
        }

        .confidence-metrics {
          display: flex;
          gap: 24px;
          flex-wrap: wrap;
        }

        .confidence-metrics .metric {
          flex: 1;
          min-width: 120px;
        }

        .confidence-metrics .metric label {
          display: block;
          font-size: 0.875rem;
          color: #6b7280;
          margin-bottom: 4px;
        }

        .confidence-metrics .metric div {
          font-weight: 600;
          color: #374151;
        }

        .last-updated {
          margin-top: 16px;
          font-size: 0.875rem;
          color: #6b7280;
          text-align: center;
        }

        .tooltip-container {
          position: relative;
          display: inline-block;
        }

        .tooltip-trigger {
          cursor: help;
        }

        .tooltip-content {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          background: #1f2937;
          color: white;
          padding: 12px;
          border-radius: 6px;
          font-size: 0.875rem;
          white-space: nowrap;
          z-index: 1000;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
          max-width: 300px;
          white-space: normal;
        }

        .tooltip-content::after {
          content: '';
          position: absolute;
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          border: 6px solid transparent;
          border-top-color: #1f2937;
        }

        .spec-link {
          color: #60a5fa;
          text-decoration: none;
          display: inline-block;
          margin-top: 8px;
          font-size: 0.8rem;
        }

        .spec-link:hover {
          text-decoration: underline;
        }

        .loading, .error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px;
          text-align: center;
        }

        .loading-spinner {
          width: 32px;
          height: 32px;
          border: 3px solid #e5e7eb;
          border-top-color: #2563eb;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 16px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-icon {
          font-size: 2rem;
          margin-bottom: 16px;
          color: #ef4444;
        }

        .error button {
          margin-top: 16px;
          padding: 8px 16px;
          border: none;
          border-radius: 6px;
          background: #2563eb;
          color: white;
          cursor: pointer;
          font-weight: 500;
        }

        @media (max-width: 768px) {
          .component-breakdown {
            flex-direction: column;
            gap: 8px;
          }
          
          .confidence-metrics {
            flex-direction: column;
            gap: 12px;
          }
          
          .tooltip-content {
            position: fixed;
            bottom: auto;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            max-width: calc(100vw - 40px);
          }
        }
      `}</style>
    </div>
  );
};

export default SCUBreakdownDisplay;