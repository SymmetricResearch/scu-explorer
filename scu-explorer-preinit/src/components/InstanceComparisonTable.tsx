import React, { useState, useEffect } from 'react';

interface InstanceComparison {
  instance_type: string;
  provider: string;
  scu_value: number;
  hardware_specs: {
    cpu_cores: number;
    memory_gb: number;
    gpu_count: number;
    gpu_type?: string;
  };
  price_per_hour?: number;
  scu_per_dollar?: number;
}

interface InstanceComparisonTableProps {
  workloadType: string;
  targetSpecs?: {
    vcpu: number;
    memory: number;
    gpu_count: number;
  };
}

const InstanceComparisonTable: React.FC<InstanceComparisonTableProps> = ({ 
  workloadType, 
  targetSpecs 
}) => {
  const [comparisons, setComparisons] = useState<InstanceComparison[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'scu_value' | 'price' | 'efficiency'>('scu_value');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Popular instance types for comparison
  const defaultInstanceTypes = [
    'aws/c5.large', 'aws/c5.xlarge', 'aws/c5.2xlarge',
    'aws/m5.large', 'aws/m5.xlarge', 'aws/m5.2xlarge',
    'aws/r5.large', 'aws/r5.xlarge',
    'azure/Standard_D2s_v3', 'azure/Standard_D4s_v3',
    'gcp/n1-standard-2', 'gcp/n1-standard-4'
  ];

  useEffect(() => {
    fetchInstanceComparisons();
  }, [workloadType]);

  const fetchInstanceComparisons = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const instancePromises = defaultInstanceTypes.map(async (instanceType) => {
        try {
          const [provider, type] = instanceType.split('/');
          const response = await fetch(
            `/v1/instance-scu/${provider}/${type}?workload_type=${workloadType}`
          );
          
          if (!response.ok) {
            console.warn(`Failed to fetch ${instanceType}: ${response.status}`);
            return null;
          }
          
          const data = await response.json();
          
          // Mock price data (in real implementation, this would come from price API)
          const mockPrice = Math.random() * 0.5 + 0.05; // $0.05-$0.55/hour
          
          return {
            instance_type: instanceType,
            provider: data.provider,
            scu_value: data.scu_value,
            hardware_specs: data.hardware_specs,
            price_per_hour: mockPrice,
            scu_per_dollar: data.scu_value / mockPrice
          } as InstanceComparison;
        } catch (error) {
          console.error(`Error fetching ${instanceType}:`, error);
          return null;
        }
      });
      
      const results = await Promise.all(instancePromises);
      const validResults = results.filter(result => result !== null) as InstanceComparison[];
      
      setComparisons(validResults);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to fetch comparisons');
    } finally {
      setLoading(false);
    }
  };

  const getSortedComparisons = () => {
    return [...comparisons].sort((a, b) => {
      let aValue: number;
      let bValue: number;
      
      switch (sortBy) {
        case 'price':
          aValue = a.price_per_hour || 0;
          bValue = b.price_per_hour || 0;
          break;
        case 'efficiency':
          aValue = a.scu_per_dollar || 0;
          bValue = b.scu_per_dollar || 0;
          break;
        default:
          aValue = a.scu_value;
          bValue = b.scu_value;
      }
      
      return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
    });
  };

  const handleSort = (column: 'scu_value' | 'price' | 'efficiency') => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  const getProviderIcon = (provider: string) => {
    switch (provider.toLowerCase()) {
      case 'aws':
        return '🟠';
      case 'azure':
        return '🔵';
      case 'gcp':
        return '🟡';
      default:
        return '☁️';
    }
  };

  const isClosestMatch = (instance: InstanceComparison) => {
    if (!targetSpecs) return false;
    
    const cpuDiff = Math.abs(instance.hardware_specs.cpu_cores - targetSpecs.vcpu);
    const memoryDiff = Math.abs(instance.hardware_specs.memory_gb - targetSpecs.memory);
    const gpuDiff = Math.abs(instance.hardware_specs.gpu_count - targetSpecs.gpu_count);
    
    // Simple scoring - could be made more sophisticated
    return cpuDiff <= 2 && memoryDiff <= 8 && gpuDiff <= 1;
  };

  if (loading) {
    return (
      <div className="comparison-table loading">
        <div className="loading-spinner"></div>
        <p>Loading instance comparisons...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="comparison-table error">
        <h4>Failed to Load Comparisons</h4>
        <p>{error}</p>
        <button onClick={fetchInstanceComparisons}>Retry</button>
      </div>
    );
  }

  const sortedComparisons = getSortedComparisons();

  return (
    <div className="comparison-table">
      <div className="table-header">
        <h3>Instance SCU Comparison</h3>
        <div className="workload-info">
          <span className="workload-badge">{workloadType}</span>
          <span className="result-count">{comparisons.length} instances</span>
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Instance</th>
              <th>Specs</th>
              <th 
                className={`sortable ${sortBy === 'scu_value' ? 'active' : ''}`}
                onClick={() => handleSort('scu_value')}
              >
                SCU Value
                <span className="sort-indicator">
                  {sortBy === 'scu_value' && (sortOrder === 'asc' ? '↑' : '↓')}
                </span>
              </th>
              <th 
                className={`sortable ${sortBy === 'price' ? 'active' : ''}`}
                onClick={() => handleSort('price')}
              >
                Price/Hour
                <span className="sort-indicator">
                  {sortBy === 'price' && (sortOrder === 'asc' ? '↑' : '↓')}
                </span>
              </th>
              <th 
                className={`sortable ${sortBy === 'efficiency' ? 'active' : ''}`}
                onClick={() => handleSort('efficiency')}
              >
                SCU/$ Efficiency
                <span className="sort-indicator">
                  {sortBy === 'efficiency' && (sortOrder === 'asc' ? '↑' : '↓')}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedComparisons.map((instance) => (
              <tr 
                key={instance.instance_type}
                className={isClosestMatch(instance) ? 'closest-match' : ''}
              >
                <td className="instance-cell">
                  <div className="instance-info">
                    <span className="provider-icon">
                      {getProviderIcon(instance.provider)}
                    </span>
                    <div>
                      <div className="instance-name">
                        {instance.instance_type.split('/')[1]}
                      </div>
                      <div className="provider-name">
                        {instance.provider.toUpperCase()}
                      </div>
                    </div>
                    {isClosestMatch(instance) && (
                      <span className="match-badge">Best Match</span>
                    )}
                  </div>
                </td>
                
                <td className="specs-cell">
                  <div className="specs-info">
                    <div>{instance.hardware_specs.cpu_cores} vCPU</div>
                    <div>{instance.hardware_specs.memory_gb} GB RAM</div>
                    {instance.hardware_specs.gpu_count > 0 && (
                      <div>{instance.hardware_specs.gpu_count} GPU</div>
                    )}
                  </div>
                </td>
                
                <td className="scu-cell">
                  <div className="scu-value">
                    {instance.scu_value.toFixed(4)}
                  </div>
                  <div className="scu-bar">
                    <div 
                      className="scu-fill"
                      style={{ 
                        width: `${Math.min(100, (instance.scu_value / Math.max(...sortedComparisons.map(c => c.scu_value))) * 100)}%` 
                      }}
                    ></div>
                  </div>
                </td>
                
                <td className="price-cell">
                  <div className="price-value">
                    ${instance.price_per_hour?.toFixed(3)}
                  </div>
                </td>
                
                <td className="efficiency-cell">
                  <div className="efficiency-value">
                    {instance.scu_per_dollar?.toFixed(2)}
                  </div>
                  <div className="efficiency-bar">
                    <div 
                      className="efficiency-fill"
                      style={{ 
                        width: `${Math.min(100, ((instance.scu_per_dollar || 0) / Math.max(...sortedComparisons.map(c => c.scu_per_dollar || 0))) * 100)}%` 
                      }}
                    ></div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <p className="disclaimer">
          * Prices are estimated and may vary by region and time. 
          SCU values calculated for {workloadType} workload type.
        </p>
      </div>

      <style>{`
        .comparison-table {
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .table-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .table-header h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .workload-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .workload-badge {
          background: #e0f2fe;
          color: #0369a1;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .result-count {
          color: #6b7280;
          font-size: 0.875rem;
        }

        .table-container {
          overflow-x: auto;
          margin-bottom: 16px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.875rem;
        }

        th, td {
          text-align: left;
          padding: 12px 8px;
          border-bottom: 1px solid #e5e7eb;
        }

        th {
          background: #f9fafb;
          font-weight: 600;
          color: #374151;
          position: sticky;
          top: 0;
        }

        th.sortable {
          cursor: pointer;
          user-select: none;
          transition: background-color 0.15s ease;
        }

        th.sortable:hover {
          background: #f3f4f6;
        }

        th.sortable.active {
          background: #e0f2fe;
          color: #0369a1;
        }

        .sort-indicator {
          margin-left: 4px;
          font-size: 0.75rem;
        }

        tr.closest-match {
          background: #f0fdf4;
          border-left: 4px solid #10b981;
        }

        .instance-cell {
          min-width: 160px;
        }

        .instance-info {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .provider-icon {
          font-size: 1.25rem;
        }

        .instance-name {
          font-weight: 600;
          color: #1f2937;
        }

        .provider-name {
          font-size: 0.75rem;
          color: #6b7280;
          text-transform: uppercase;
          font-weight: 500;
        }

        .match-badge {
          background: #10b981;
          color: white;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 0.7rem;
          font-weight: 600;
          margin-left: auto;
        }

        .specs-cell {
          min-width: 120px;
        }

        .specs-info div {
          line-height: 1.4;
          color: #6b7280;
        }

        .scu-cell {
          min-width: 100px;
        }

        .scu-value {
          font-weight: 600;
          color: #2563eb;
          margin-bottom: 4px;
        }

        .scu-bar, .efficiency-bar {
          width: 100%;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          overflow: hidden;
        }

        .scu-fill {
          height: 100%;
          background: linear-gradient(90deg, #3b82f6, #1d4ed8);
          transition: width 0.3s ease;
        }

        .efficiency-fill {
          height: 100%;
          background: linear-gradient(90deg, #10b981, #059669);
          transition: width 0.3s ease;
        }

        .price-cell {
          min-width: 80px;
        }

        .price-value {
          font-weight: 600;
          color: #374151;
        }

        .efficiency-cell {
          min-width: 100px;
        }

        .efficiency-value {
          font-weight: 600;
          color: #059669;
          margin-bottom: 4px;
        }

        .table-footer {
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid #e5e7eb;
        }

        .disclaimer {
          margin: 0;
          font-size: 0.8rem;
          color: #6b7280;
          line-height: 1.4;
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

        .error h4 {
          color: #ef4444;
          margin: 0 0 8px 0;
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
          .comparison-table {
            padding: 16px;
          }
          
          .table-header {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
          }
          
          .workload-info {
            justify-content: space-between;
          }
          
          table {
            font-size: 0.8rem;
          }
          
          th, td {
            padding: 8px 6px;
          }
          
          .instance-info {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
          }
          
          .match-badge {
            align-self: flex-end;
          }
        }
      `}</style>
    </div>
  );
};

export default InstanceComparisonTable;