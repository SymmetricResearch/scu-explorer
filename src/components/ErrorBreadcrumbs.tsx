import React, { useState, useEffect } from 'react';

interface ErrorCause {
  id: string;
  category: 'pricing' | 'computation' | 'data' | 'api' | 'network' | 'scaling';
  severity: 'low' | 'medium' | 'high' | 'critical';
  human_readable: string;
  technical_detail: string;
  example: string;
  remediation: {
    steps: string[];
    estimated_time: string;
    complexity: 'simple' | 'moderate' | 'complex';
    requires_admin: boolean;
  };
  occurrence_count: number;
  last_seen: string;
  telemetry_link?: string;
}

interface ErrorBreadcrumbsProps {
  className?: string;
  maxErrors?: number;
  showOnlyRecent?: boolean;
  onErrorSelect?: (error: ErrorCause) => void;
}

const ErrorBreadcrumbs: React.FC<ErrorBreadcrumbsProps> = ({
  className = '',
  maxErrors = 10,
  showOnlyRecent = true,
  onErrorSelect
}) => {
  const [errors, setErrors] = useState<ErrorCause[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedErrors, setExpandedErrors] = useState<Set<string>>(new Set());

  // Mock error data generation
  const generateMockErrors = (): ErrorCause[] => {
    const mockErrors: ErrorCause[] = [
      {
        id: 'price-fresh-001',
        category: 'pricing',
        severity: 'medium',
        human_readable: 'Stale pricing data detected',
        technical_detail: 'price_fresh=false in request payload',
        example: 'AWS EC2 m5.xlarge pricing last updated 4 hours ago',
        remediation: {
          steps: [
            'Check pricing API connectivity',
            'Verify pricing refresh job status',
            'Force manual pricing refresh if needed',
            'Monitor pricing freshness alerts'
          ],
          estimated_time: '15-30 minutes',
          complexity: 'simple',
          requires_admin: false
        },
        occurrence_count: 23,
        last_seen: new Date(Date.now() - 2400000).toISOString(), // 40 minutes ago
        telemetry_link: '/v1/telemetry/pricing-staleness'
      },
      {
        id: 'sf-saturation-002',
        category: 'scaling',
        severity: 'high',
        human_readable: 'Scaling factor saturation detected',
        technical_detail: 'SF coefficient reached upper bound (2.0) for workload type ai.training',
        example: 'Large cluster requests hitting architectural limits',
        remediation: {
          steps: [
            'Review workload topology requirements',
            'Consider distributed processing alternatives',
            'Adjust SF coefficient bounds if appropriate',
            'Implement workload partitioning'
          ],
          estimated_time: '1-2 hours',
          complexity: 'complex',
          requires_admin: true
        },
        occurrence_count: 7,
        last_seen: new Date(Date.now() - 1800000).toISOString(), // 30 minutes ago
        telemetry_link: '/v1/telemetry/sf-boundaries'
      },
      {
        id: 'wem-drift-003',
        category: 'computation',
        severity: 'medium',
        human_readable: 'Workload efficiency model drift',
        technical_detail: 'WEM coefficient deviation >5% from baseline for hpc.simulation',
        example: 'Model trained on older hardware not reflecting current performance',
        remediation: {
          steps: [
            'Trigger model recalibration',
            'Review recent performance data',
            'Update training dataset with current benchmarks',
            'Validate against known workloads'
          ],
          estimated_time: '45-90 minutes',
          complexity: 'moderate',
          requires_admin: false
        },
        occurrence_count: 12,
        last_seen: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
        telemetry_link: '/v1/telemetry/wem-drift'
      },
      {
        id: 'api-timeout-004',
        category: 'api',
        severity: 'low',
        human_readable: 'Intermittent API timeouts',
        technical_detail: 'Request timeout after 30s for /v0.9/effective_scu endpoint',
        example: 'Heavy computation requests during peak hours',
        remediation: {
          steps: [
            'Check system load and resource availability',
            'Review request complexity and optimize if needed',
            'Consider implementing request queueing',
            'Scale compute resources if necessary'
          ],
          estimated_time: '20-45 minutes',
          complexity: 'moderate',
          requires_admin: false
        },
        occurrence_count: 5,
        last_seen: new Date(Date.now() - 900000).toISOString(), // 15 minutes ago
      },
      {
        id: 'data-validation-005',
        category: 'data',
        severity: 'critical',
        human_readable: 'Invalid workload specification',
        technical_detail: 'Required field "vcpu" missing or negative in request',
        example: '{"vcpu": -4, "memory": 16} - negative vCPU count',
        remediation: {
          steps: [
            'Validate input parameters before processing',
            'Implement client-side validation',
            'Add proper error handling for malformed requests',
            'Update API documentation with required fields'
          ],
          estimated_time: '30-60 minutes',
          complexity: 'simple',
          requires_admin: false
        },
        occurrence_count: 18,
        last_seen: new Date(Date.now() - 300000).toISOString(), // 5 minutes ago
      },
      {
        id: 'network-latency-006',
        category: 'network',
        severity: 'low',
        human_readable: 'High network latency to pricing services',
        technical_detail: 'Average response time >2000ms for external pricing APIs',
        example: 'AWS Pricing API responding slowly during maintenance window',
        remediation: {
          steps: [
            'Check external service status pages',
            'Implement pricing data caching',
            'Configure fallback pricing sources',
            'Set up latency monitoring alerts'
          ],
          estimated_time: '15-30 minutes',
          complexity: 'simple',
          requires_admin: false
        },
        occurrence_count: 3,
        last_seen: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
      }
    ];

    // Filter based on showOnlyRecent if needed
    if (showOnlyRecent) {
      const recentThreshold = Date.now() - (24 * 60 * 60 * 1000); // 24 hours
      return mockErrors.filter(error => new Date(error.last_seen).getTime() > recentThreshold);
    }

    return mockErrors.slice(0, maxErrors);
  };

  useEffect(() => {
    const fetchErrors = async () => {
      setLoading(true);
      try {
        // In real implementation:
        // const response = await fetch('/v1/telemetry/error-breadcrumbs');
        // const data = await response.json();
        
        await new Promise(resolve => setTimeout(resolve, 300));
        
        const mockErrors = generateMockErrors();
        setErrors(mockErrors);
      } catch (error) {
        console.error('Failed to fetch error breadcrumbs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchErrors();
    
    // Auto-refresh every 2 minutes
    const interval = setInterval(fetchErrors, 120000);
    return () => clearInterval(interval);
  }, [maxErrors, showOnlyRecent]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return '#dc2626';
      case 'high': return '#ea580c';
      case 'medium': return '#d97706';
      case 'low': return '#059669';
      default: return '#6b7280';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return '🚨';
      case 'high': return '⚠️';
      case 'medium': return '🟡';
      case 'low': return 'ℹ️';
      default: return '❓';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'pricing': return '💰';
      case 'computation': return '🧮';
      case 'data': return '📊';
      case 'api': return '🔌';
      case 'network': return '🌐';
      case 'scaling': return '📈';
      default: return '🔧';
    }
  };

  const getComplexityColor = (complexity: string) => {
    switch (complexity) {
      case 'simple': return '#059669';
      case 'moderate': return '#d97706';
      case 'complex': return '#dc2626';
      default: return '#6b7280';
    }
  };

  const handleErrorToggle = (errorId: string) => {
    const newExpanded = new Set(expandedErrors);
    if (newExpanded.has(errorId)) {
      newExpanded.delete(errorId);
    } else {
      newExpanded.add(errorId);
    }
    setExpandedErrors(newExpanded);
  };

  const handleErrorSelect = (error: ErrorCause) => {
    onErrorSelect?.(error);
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = Date.now();
    const time = new Date(timestamp).getTime();
    const diff = now - time;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    return `${minutes}m ago`;
  };

  if (loading) {
    return (
      <div className={`error-breadcrumbs loading ${className}`}>
        <div className="loading-message">Loading error diagnostics...</div>
      </div>
    );
  }

  if (errors.length === 0) {
    return (
      <div className={`error-breadcrumbs empty ${className}`}>
        <div className="empty-state">
          <div className="empty-icon">✅</div>
          <div className="empty-message">No recent errors detected</div>
          <div className="empty-subtitle">System is operating normally</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`error-breadcrumbs ${className}`}>
      <div className="breadcrumbs-header">
        <h4 id="error-diagnostics-heading">Error Diagnostics & Remediation</h4>
        <div className="error-summary">
          <span className="error-count">{errors.length} issue{errors.length !== 1 ? 's' : ''}</span>
          <span className="critical-count">
            {errors.filter(e => e.severity === 'critical').length} critical
          </span>
        </div>
      </div>

      <div className="error-list" role="list" aria-labelledby="error-diagnostics-heading">
        {errors.map((error) => (
          <div 
            key={error.id} 
            className={`error-item ${expandedErrors.has(error.id) ? 'expanded' : ''}`}
            onClick={() => handleErrorSelect(error)}
            role="listitem"
          >
            <div 
              className="error-header"
              onClick={(e) => {
                e.stopPropagation();
                handleErrorToggle(error.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  handleErrorToggle(error.id);
                }
              }}
              role="button"
              tabIndex={0}
              aria-expanded={expandedErrors.has(error.id)}
              aria-label={`Toggle details for ${error.human_readable}`}
            >
              <div className="error-primary">
                <span className="category-icon">{getCategoryIcon(error.category)}</span>
                <div className="error-info">
                  <div className="error-title">{error.human_readable}</div>
                  <div className="error-meta">
                    <span className="error-example">{error.example}</span>
                  </div>
                </div>
              </div>
              
              <div className="error-indicators">
                <div 
                  className="severity-badge"
                  style={{ 
                    backgroundColor: getSeverityColor(error.severity) + '20',
                    color: getSeverityColor(error.severity),
                    border: `1px solid ${getSeverityColor(error.severity)}40`
                  }}
                >
                  {getSeverityIcon(error.severity)} {error.severity}
                </div>
                <div className="occurrence-count">{error.occurrence_count}x</div>
                <div className="last-seen">{formatTimeAgo(error.last_seen)}</div>
                <button 
                  className="expand-btn"
                  aria-label={expandedErrors.has(error.id) ? 'Collapse error details' : 'Expand error details'}
                >
                  {expandedErrors.has(error.id) ? '▼' : '▶'}
                </button>
              </div>
            </div>

            {expandedErrors.has(error.id) && (
              <div className="error-details">
                <div className="technical-detail">
                  <div className="detail-label">Technical Details:</div>
                  <code className="detail-value">{error.technical_detail}</code>
                </div>

                <div className="remediation-section">
                  <div className="remediation-header">
                    <div className="remediation-title">Recommended Actions:</div>
                    <div className="remediation-meta">
                      <span 
                        className="complexity-badge"
                        style={{ color: getComplexityColor(error.remediation.complexity) }}
                      >
                        {error.remediation.complexity}
                      </span>
                      <span className="time-estimate">{error.remediation.estimated_time}</span>
                      {error.remediation.requires_admin && (
                        <span className="admin-required">👤 Admin required</span>
                      )}
                    </div>
                  </div>

                  <ol className="remediation-steps">
                    {error.remediation.steps.map((step, index) => (
                      <li key={index} className="remediation-step">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="error-actions">
                  {error.telemetry_link && (
                    <button 
                      className="action-btn telemetry-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        // In real implementation, navigate to telemetry details
                        console.log('Navigate to:', error.telemetry_link);
                      }}
                    >
                      📊 View Telemetry Details
                    </button>
                  )}
                  <button 
                    className="action-btn acknowledge-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      // In real implementation, acknowledge the error
                      console.log('Acknowledge error:', error.id);
                    }}
                  >
                    ✓ Acknowledge
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <style>{`
        .error-breadcrumbs {
          background: white;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }
        
        .breadcrumbs-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 20px 16px 20px;
          border-bottom: 1px solid #e5e7eb;
        }
        
        .breadcrumbs-header h4 {
          margin: 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #111827;
        }
        
        .error-summary {
          display: flex;
          align-items: center;
          gap: 16px;
          font-size: 0.875rem;
        }
        
        .error-count {
          color: #6b7280;
          font-weight: 500;
        }
        
        .critical-count {
          color: #dc2626;
          font-weight: 600;
        }
        
        .error-list {
          display: flex;
          flex-direction: column;
        }
        
        .error-item {
          border-bottom: 1px solid #f3f4f6;
          transition: all 0.15s ease;
          cursor: pointer;
        }
        
        .error-item:hover {
          background: #f8fafc;
        }
        
        .error-item:last-child {
          border-bottom: none;
        }
        
        .error-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
        }
        
        .error-primary {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
        }
        
        .category-icon {
          font-size: 1.25rem;
          flex-shrink: 0;
        }
        
        .error-info {
          flex: 1;
          min-width: 0;
        }
        
        .error-title {
          font-weight: 600;
          color: #111827;
          font-size: 0.875rem;
          margin-bottom: 2px;
        }
        
        .error-meta {
          display: flex;
          flex-direction: column;
        }
        
        .error-example {
          font-size: 0.75rem;
          color: #6b7280;
          line-height: 1.4;
        }
        
        .error-indicators {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }
        
        .severity-badge {
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 600;
          white-space: nowrap;
        }
        
        .occurrence-count {
          font-size: 0.75rem;
          color: #f59e0b;
          font-weight: 600;
          min-width: 30px;
          text-align: right;
        }
        
        .last-seen {
          font-size: 0.75rem;
          color: #6b7280;
          min-width: 50px;
          text-align: right;
        }
        
        .expand-btn {
          background: none;
          border: none;
          font-size: 0.75rem;
          color: #6b7280;
          cursor: pointer;
          padding: 4px;
          margin-left: 8px;
        }
        
        .expand-btn:hover {
          color: #374151;
        }
        
        .error-details {
          padding: 0 20px 20px 20px;
          background: #f8fafc;
          border-top: 1px solid #e5e7eb;
        }
        
        .technical-detail {
          margin-bottom: 20px;
          padding-top: 16px;
        }
        
        .detail-label {
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
          margin-bottom: 8px;
        }
        
        .detail-value {
          display: block;
          background: #1f2937;
          color: #e5e7eb;
          padding: 12px;
          border-radius: 6px;
          font-size: 0.8125rem;
          font-family: 'Monaco', 'Menlo', monospace;
          overflow-x: auto;
        }
        
        .remediation-section {
          margin-bottom: 20px;
        }
        
        .remediation-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        
        .remediation-title {
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
        }
        
        .remediation-meta {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 0.75rem;
        }
        
        .complexity-badge {
          font-weight: 600;
          text-transform: capitalize;
        }
        
        .time-estimate {
          color: #6b7280;
        }
        
        .admin-required {
          color: #dc2626;
          font-weight: 600;
        }
        
        .remediation-steps {
          margin: 0;
          padding-left: 20px;
        }
        
        .remediation-step {
          margin-bottom: 8px;
          font-size: 0.875rem;
          color: #374151;
          line-height: 1.5;
        }
        
        .error-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        
        .action-btn {
          padding: 8px 16px;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        
        .telemetry-btn {
          background: #3b82f6;
          color: white;
        }
        
        .telemetry-btn:hover {
          background: #2563eb;
        }
        
        .acknowledge-btn {
          background: #10b981;
          color: white;
        }
        
        .acknowledge-btn:hover {
          background: #059669;
        }
        
        .loading {
          padding: 40px;
          text-align: center;
        }
        
        .loading-message {
          color: #6b7280;
          font-size: 0.875rem;
        }
        
        .empty {
          padding: 40px;
          text-align: center;
        }
        
        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }
        
        .empty-icon {
          font-size: 2rem;
        }
        
        .empty-message {
          font-weight: 600;
          color: #10b981;
          font-size: 0.875rem;
        }
        
        .empty-subtitle {
          color: #6b7280;
          font-size: 0.75rem;
        }
        
        @media (max-width: 768px) {
          .breadcrumbs-header {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
          }
          
          .error-header {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
          }
          
          .error-indicators {
            justify-content: space-between;
          }
          
          .error-actions {
            flex-direction: column;
          }
          
          .remediation-header {
            flex-direction: column;
            align-items: stretch;
            gap: 8px;
          }
        }
      `}</style>
    </div>
  );
};

export default ErrorBreadcrumbs;