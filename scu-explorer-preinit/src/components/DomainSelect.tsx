import React from 'react';
import { useDomain } from '../context/DomainContext';

const DomainSelect: React.FC = () => {
  const { domain, setDomain, availableDomains } = useDomain();

  const domainDisplayNames: Record<string, string> = {
    'general': 'General Purpose',
    'ml-training': 'ML Training',
    'hpc': 'HPC Simulation',
    'web-service': 'Web Service',
    'batch': 'Batch Processing',
    'inference': 'ML Inference'
  };

  const domainDescriptions: Record<string, string> = {
    'general': 'General purpose mixed workloads',
    'ml-training': 'Machine Learning training with GPU acceleration',
    'hpc': 'High Performance Computing simulation workloads', 
    'web-service': 'Web service and API workloads with variable traffic',
    'batch': 'Batch processing and data pipeline workloads',
    'inference': 'ML inference and real-time prediction workloads'
  };

  return (
    <div className="domain-select">
      <label htmlFor="domain-selector" className="domain-label">
        Workload Domain
      </label>
      <select
        id="domain-selector"
        value={domain}
        onChange={(e) => setDomain(e.target.value)}
        className="domain-selector"
      >
        {availableDomains.map((domainKey) => (
          <option key={domainKey} value={domainKey}>
            {domainDisplayNames[domainKey] || domainKey}
          </option>
        ))}
      </select>
      <div className="domain-description">
        {domainDescriptions[domain] || 'Select a workload domain'}
      </div>
      
      <style>{`
        .domain-select {
          margin: 16px 0;
        }
        
        .domain-label {
          display: block;
          font-weight: 500;
          color: #374151;
          margin-bottom: 6px;
          font-size: 0.875rem;
        }
        
        .domain-selector {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background-color: white;
          font-size: 0.875rem;
          color: #374151;
          transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
        }
        
        .domain-selector:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }
        
        .domain-selector:hover {
          border-color: #9ca3af;
        }
        
        .domain-description {
          margin-top: 4px;
          font-size: 0.75rem;
          color: #6b7280;
          line-height: 1.4;
        }
        
        @media (max-width: 768px) {
          .domain-selector {
            font-size: 16px; /* Prevents zoom on iOS */
          }
        }
      `}</style>
    </div>
  );
};

export default DomainSelect;