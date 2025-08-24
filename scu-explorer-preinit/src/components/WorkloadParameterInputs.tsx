import React, { useState, useCallback } from 'react';
import { useAppDispatch } from '../hooks/redux';
import { calculateScuV11 } from '../store/slices/scuSlice';
import { debounce } from '../utils/debounce';

interface WorkloadParameters {
  runtime_hours: number;
  gpu_count: number;
  gpu_type: string;
  node_count: number;
  tolerance: number;
  storage_gb: number;
  network_bandwidth: number;
}

interface WorkloadParameterInputsProps {
  onParametersChange: (params: WorkloadParameters) => void;
}

const WorkloadParameterInputs: React.FC<WorkloadParameterInputsProps> = ({ onParametersChange }) => {
  const dispatch = useAppDispatch();
  
  const [parameters, setParameters] = useState<WorkloadParameters>({
    runtime_hours: 1,
    gpu_count: 0,
    gpu_type: 'none',
    node_count: 1,
    tolerance: 0.1,
    storage_gb: 100,
    network_bandwidth: 1000
  });

  const [expandedSections, setExpandedSections] = useState({
    compute: true,
    gpu: false,
    scaling: false,
    infrastructure: false
  });

  const debouncedParameterChange = useCallback(
    debounce((newParams: WorkloadParameters) => {
      onParametersChange(newParams);
      // Trigger SCU recalculation with new parameters
      dispatch(calculateScuV11({
        vcpu: 4, // Default values - these would come from parent component
        memory: 16,
        workloadType: 'general',
        ...newParams
      }));
    }, 300),
    [onParametersChange, dispatch]
  );

  const updateParameter = (key: keyof WorkloadParameters, value: number | string) => {
    const newParameters = {
      ...parameters,
      [key]: typeof value === 'string' ? value : Number(value)
    };
    setParameters(newParameters);
    debouncedParameterChange(newParameters);
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const gpuTypes = [
    { value: 'none', label: 'No GPU' },
    { value: 'k80', label: 'NVIDIA K80' },
    { value: 't4', label: 'NVIDIA T4' },
    { value: 'v100', label: 'NVIDIA V100' },
    { value: 'a100', label: 'NVIDIA A100' },
    { value: 'h100', label: 'NVIDIA H100' }
  ];

  return (
    <div className="workload-parameters">
      <h3>Workload Parameters</h3>
      <p className="description">
        Configure specific parameters for your workload to get more accurate SCU calculations
      </p>

      {/* Compute Resources Section */}
      <div className="parameter-section">
        <div 
          className="section-header"
          onClick={() => toggleSection('compute')}
        >
          <h4>Compute Resources</h4>
          <span className={`chevron ${expandedSections.compute ? 'expanded' : ''}`}>▼</span>
        </div>
        
        {expandedSections.compute && (
          <div className="section-content">
            <div className="parameter-group">
              <label htmlFor="runtime-hours">
                Runtime Duration
                <span className="tooltip" title="Expected runtime in hours - affects efficiency calculations">ⓘ</span>
              </label>
              <div className="input-with-unit">
                <input
                  id="runtime-hours"
                  type="number"
                  min="0.1"
                  max="8760"
                  step="0.1"
                  value={parameters.runtime_hours}
                  onChange={(e) => updateParameter('runtime_hours', e.target.value)}
                />
                <span className="unit">hours</span>
              </div>
            </div>

            <div className="parameter-group">
              <label htmlFor="node-count">
                Node Count
                <span className="tooltip" title="Number of compute nodes - affects scaling factor">ⓘ</span>
              </label>
              <div className="input-with-unit">
                <input
                  id="node-count"
                  type="number"
                  min="1"
                  max="1000"
                  value={parameters.node_count}
                  onChange={(e) => updateParameter('node_count', e.target.value)}
                />
                <span className="unit">nodes</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* GPU Configuration Section */}
      <div className="parameter-section">
        <div 
          className="section-header"
          onClick={() => toggleSection('gpu')}
        >
          <h4>GPU Configuration</h4>
          <span className={`chevron ${expandedSections.gpu ? 'expanded' : ''}`}>▼</span>
        </div>
        
        {expandedSections.gpu && (
          <div className="section-content">
            <div className="parameter-group">
              <label htmlFor="gpu-type">
                GPU Type
                <span className="tooltip" title="GPU model affects acceleration multipliers">ⓘ</span>
              </label>
              <select
                id="gpu-type"
                value={parameters.gpu_type}
                onChange={(e) => updateParameter('gpu_type', e.target.value)}
              >
                {gpuTypes.map(gpu => (
                  <option key={gpu.value} value={gpu.value}>
                    {gpu.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="parameter-group">
              <label htmlFor="gpu-count">
                GPU Count
                <span className="tooltip" title="Number of GPUs per node">ⓘ</span>
              </label>
              <div className="input-with-unit">
                <input
                  id="gpu-count"
                  type="number"
                  min="0"
                  max="16"
                  value={parameters.gpu_count}
                  onChange={(e) => updateParameter('gpu_count', e.target.value)}
                  disabled={parameters.gpu_type === 'none'}
                />
                <span className="unit">GPUs</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Scaling Parameters Section */}
      <div className="parameter-section">
        <div 
          className="section-header"
          onClick={() => toggleSection('scaling')}
        >
          <h4>Scaling Parameters</h4>
          <span className={`chevron ${expandedSections.scaling ? 'expanded' : ''}`}>▼</span>
        </div>
        
        {expandedSections.scaling && (
          <div className="section-content">
            <div className="parameter-group">
              <label htmlFor="tolerance">
                Performance Tolerance
                <span className="tooltip" title="Acceptable performance variation (0.1 = ±10%)">ⓘ</span>
              </label>
              <div className="input-with-unit">
                <input
                  id="tolerance"
                  type="number"
                  min="0.01"
                  max="0.5"
                  step="0.01"
                  value={parameters.tolerance}
                  onChange={(e) => updateParameter('tolerance', e.target.value)}
                />
                <span className="unit">±{(parameters.tolerance * 100).toFixed(0)}%</span>
              </div>
              <div className="range-display">
                <span className="range-bar">
                  <span 
                    className="range-fill" 
                    style={{ width: `${parameters.tolerance * 200}%` }}
                  ></span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Infrastructure Section */}
      <div className="parameter-section">
        <div 
          className="section-header"
          onClick={() => toggleSection('infrastructure')}
        >
          <h4>Infrastructure</h4>
          <span className={`chevron ${expandedSections.infrastructure ? 'expanded' : ''}`}>▼</span>
        </div>
        
        {expandedSections.infrastructure && (
          <div className="section-content">
            <div className="parameter-group">
              <label htmlFor="storage-gb">
                Storage Capacity
                <span className="tooltip" title="Required storage affects I/O efficiency">ⓘ</span>
              </label>
              <div className="input-with-unit">
                <input
                  id="storage-gb"
                  type="number"
                  min="10"
                  max="100000"
                  step="10"
                  value={parameters.storage_gb}
                  onChange={(e) => updateParameter('storage_gb', e.target.value)}
                />
                <span className="unit">GB</span>
              </div>
            </div>

            <div className="parameter-group">
              <label htmlFor="network-bandwidth">
                Network Bandwidth
                <span className="tooltip" title="Required network throughput">ⓘ</span>
              </label>
              <div className="input-with-unit">
                <input
                  id="network-bandwidth"
                  type="number"
                  min="100"
                  max="100000"
                  step="100"
                  value={parameters.network_bandwidth}
                  onChange={(e) => updateParameter('network_bandwidth', e.target.value)}
                />
                <span className="unit">Mbps</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .workload-parameters {
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .workload-parameters h3 {
          margin: 0 0 8px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .description {
          margin: 0 0 24px 0;
          color: #6b7280;
          font-size: 0.875rem;
          line-height: 1.4;
        }

        .parameter-section {
          margin-bottom: 16px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          background: #f9fafb;
          cursor: pointer;
          user-select: none;
          transition: background-color 0.15s ease;
        }

        .section-header:hover {
          background: #f3f4f6;
        }

        .section-header h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }

        .chevron {
          color: #6b7280;
          transition: transform 0.15s ease;
        }

        .chevron.expanded {
          transform: rotate(180deg);
        }

        .section-content {
          padding: 16px;
          background: white;
          border-top: 1px solid #e5e7eb;
        }

        .parameter-group {
          margin-bottom: 20px;
        }

        .parameter-group:last-child {
          margin-bottom: 0;
        }

        .parameter-group label {
          display: flex;
          align-items: center;
          margin-bottom: 8px;
          font-size: 0.875rem;
          font-weight: 500;
          color: #374151;
        }

        .tooltip {
          margin-left: 8px;
          color: #6b7280;
          cursor: help;
          font-size: 0.75rem;
        }

        .input-with-unit {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .input-with-unit input,
        select {
          flex: 1;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 0.875rem;
          transition: border-color 0.15s ease;
        }

        .input-with-unit input:focus,
        select:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .input-with-unit input:disabled {
          background: #f9fafb;
          color: #9ca3af;
          cursor: not-allowed;
        }

        .unit {
          font-size: 0.875rem;
          color: #6b7280;
          font-weight: 500;
          min-width: fit-content;
        }

        .range-display {
          margin-top: 8px;
        }

        .range-bar {
          display: block;
          width: 100%;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          overflow: hidden;
        }

        .range-fill {
          display: block;
          height: 100%;
          background: linear-gradient(90deg, #10b981 0%, #f59e0b 50%, #ef4444 100%);
          transition: width 0.15s ease;
        }

        select {
          background: white;
          cursor: pointer;
        }

        select:disabled {
          background: #f9fafb;
          color: #9ca3af;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .workload-parameters {
            padding: 16px;
          }
          
          .section-header {
            padding: 12px;
          }
          
          .section-content {
            padding: 12px;
          }
          
          .input-with-unit {
            flex-direction: column;
            align-items: stretch;
            gap: 4px;
          }
          
          .unit {
            text-align: right;
            font-size: 0.8rem;
          }
        }
      `}</style>
    </div>
  );
};

export default WorkloadParameterInputs;