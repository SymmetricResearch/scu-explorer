import React from 'react';
import { useAppSelector } from '../hooks/redux';
import { ExplainerTooltip } from './ExplainerTooltip';
import { fmt } from '../utils/format';

const ScuDisplay: React.FC = () => {
  const loading = useAppSelector(state => state.scu.loading);
  const error = useAppSelector(state => state.scu.lastError);
  const result = useAppSelector(state => state.scu.result);

  return (
    <div className="scu-display">
      <h3>SCU Calculation Results</h3>
      
      {loading && (
        <div className="loading-indicator">
          <span>Calculating SCU...</span>
        </div>
      )}
      
      {error && (
        <div className="error-message" data-testid="scu-error">
          Error: {error}
        </div>
      )}
      
      {result && (
      <div className="scu-metrics">
        <div className="metric-card primary">
          <label>
            <ExplainerTooltip term="EffectiveSCU">
              Effective SCU
            </ExplainerTooltip>
          </label>
          <div 
            className="metric-value effective-scu-value" 
            data-testid="effective-scu"
            data-scu-value={result.effective}
          >
            {fmt(result.effective, 4)}
          </div>
        </div>
        
        <div className="metric-card">
          <label>
            <ExplainerTooltip term="RawSCU">
              Base SCU
            </ExplainerTooltip>
          </label>
          <div 
            className="metric-value" 
            data-testid="base-scu"
          >
            {fmt(result.base, 4)}
          </div>
        </div>
        
        <div className="metric-card">
          <label>
            <ExplainerTooltip term="WEM">
              WEM (Workload Efficiency)
            </ExplainerTooltip>
          </label>
          <div 
            className="metric-value" 
            data-testid="wem-value"
          >
            N/A (v1.1)
          </div>
        </div>
        
        <div className="metric-card">
          <label>
            <ExplainerTooltip term="SF">
              SF (Scaling Factor)
            </ExplainerTooltip>
          </label>
          <div 
            className="metric-value" 
            data-testid="sf-value"
          >
            N/A (v1.1)
          </div>
        </div>
      </div>
      )}
      
      {result?.responseMs && (
        <div className="last-updated">
          Response time: {result.responseMs}ms
        </div>
      )}
    </div>
  );
};

export default ScuDisplay;