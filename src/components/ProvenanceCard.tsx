import React, { useState, useEffect } from 'react';

interface ProvenanceMetadata {
  coeff_sha: string;
  dataset_sha: string;
  training_run_id: string;
  model_version: string;
  training_date: string;
  validation_score: number;
  source_links: {
    coefficients: string;
    dataset: string;
    training_logs: string;
    validation_report: string;
  };
  verification_status: {
    hash_verified: boolean;
    signature_valid: boolean;
    source_authenticated: boolean;
    reproducible: boolean;
  };
  trust_score: number;
  compliance_tier: 'STARTER' | 'PRO' | 'ENT' | 'ACADEMIC';
}

interface ProvenanceCardProps {
  className?: string;
  compact?: boolean;
  showTrustBadges?: boolean;
  onHashCopy?: (hash: string) => void;
}

const ProvenanceCard: React.FC<ProvenanceCardProps> = ({
  className = '',
  compact = false,
  showTrustBadges = true,
  onHashCopy
}) => {
  const [provenanceData, setProvenanceData] = useState<ProvenanceMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Mock provenance data generation
  const generateMockProvenance = (): ProvenanceMetadata => {
    return {
      coeff_sha: 'sha256:a1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456',
      dataset_sha: 'sha256:f6e5d4c3b2a1098765432109876543210987654321fedcba0987654321fedcba',
      training_run_id: 'run_20250808_142035_gpu_cluster_v3',
      model_version: 'v2.1.0',
      training_date: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      validation_score: 0.94 + Math.random() * 0.05, // 94-99%
      source_links: {
        coefficients: 'https://github.com/scu-research/coefficients/blob/main/v2.1.0/coeffs.json',
        dataset: 'https://github.com/scu-research/datasets/blob/main/training-v2.1.0.parquet',
        training_logs: 'https://wandb.ai/scu-research/training-runs/run_20250808_142035',
        validation_report: 'https://github.com/scu-research/reports/blob/main/validation-v2.1.0.pdf'
      },
      verification_status: {
        hash_verified: true,
        signature_valid: true,
        source_authenticated: Math.random() > 0.1, // 90% success rate
        reproducible: Math.random() > 0.05 // 95% success rate
      },
      trust_score: 0.92 + Math.random() * 0.07, // 92-99%
      compliance_tier: (['STARTER', 'PRO', 'ENT', 'ACADEMIC'] as const)[Math.floor(Math.random() * 4)]
    };
  };

  useEffect(() => {
    const fetchProvenance = async () => {
      setLoading(true);
      try {
        // In real implementation:
        // const response = await fetch('/v1/scu_model_hash');
        // const data = await response.json();
        
        await new Promise(resolve => setTimeout(resolve, 400));
        
        setProvenanceData(generateMockProvenance());
        setError(null);
      } catch (err) {
        console.error('Failed to fetch provenance data:', err);
        setError('Failed to load provenance information');
      } finally {
        setLoading(false);
      }
    };

    fetchProvenance();
  }, []);

  const formatHash = (hash: string, length: number = 16): string => {
    const cleanHash = hash.replace('sha256:', '');
    return `${cleanHash.slice(0, length)}...${cleanHash.slice(-8)}`;
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedHash(type);
      onHashCopy?.(text);
      
      setTimeout(() => setCopiedHash(null), 2000);
    } catch (err) {
      console.warn('Clipboard API not available');
    }
  };

  const getTrustBadgeColor = (score: number): string => {
    if (score >= 0.95) return '#10b981'; // Green
    if (score >= 0.85) return '#f59e0b'; // Orange
    return '#ef4444'; // Red
  };

  const getTrustBadgeText = (score: number): string => {
    if (score >= 0.95) return 'VERIFIED';
    if (score >= 0.85) return 'TRUSTED';
    return 'CAUTION';
  };

  const getComplianceTierColor = (tier: string): string => {
    switch (tier) {
      case 'ACADEMIC': return '#8b5cf6';
      case 'ENT': return '#3b82f6';
      case 'PRO': return '#059669';
      case 'STARTER': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const renderVerificationStatus = (status: ProvenanceMetadata['verification_status']) => {
    const checks = [
      { key: 'hash_verified', label: 'Hash Verified', status: status.hash_verified },
      { key: 'signature_valid', label: 'Signature Valid', status: status.signature_valid },
      { key: 'source_authenticated', label: 'Source Authenticated', status: status.source_authenticated },
      { key: 'reproducible', label: 'Reproducible', status: status.reproducible }
    ];

    return checks.map(check => (
      <div key={check.key} className={`verification-check ${check.status ? 'passed' : 'failed'}`}>
        <span className="check-icon">{check.status ? '✅' : '❌'}</span>
        <span className="check-label">{check.label}</span>
      </div>
    ));
  };

  if (loading) {
    return (
      <div className={`provenance-card loading ${className}`}>
        <div className="loading-content">
          <div className="spinner"></div>
          <span>Loading provenance data...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`provenance-card error ${className}`}>
        <div className="error-content">
          <span className="error-icon">⚠️</span>
          <span className="error-message">{error}</span>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  if (!provenanceData) {
    return null;
  }

  if (compact) {
    return (
      <div className={`provenance-card compact ${className}`}>
        <div className="compact-header">
          <h4>Model Lineage</h4>
          {showTrustBadges && (
            <div 
              className="trust-badge"
              style={{ 
                backgroundColor: getTrustBadgeColor(provenanceData.trust_score) + '20',
                color: getTrustBadgeColor(provenanceData.trust_score),
                border: `1px solid ${getTrustBadgeColor(provenanceData.trust_score)}60`
              }}
            >
              {getTrustBadgeText(provenanceData.trust_score)}
            </div>
          )}
        </div>
        
        <div className="compact-content">
          <div className="hash-row">
            <span className="hash-label">Model:</span>
            <code 
              className="hash-value clickable"
              onClick={() => copyToClipboard(provenanceData.coeff_sha, 'coeff')}
              title="Click to copy coefficient hash"
            >
              {formatHash(provenanceData.coeff_sha, 8)}
            </code>
            {copiedHash === 'coeff' && <span className="copied-indicator">Copied!</span>}
          </div>
          
          <div className="hash-row">
            <span className="hash-label">Dataset:</span>
            <code 
              className="hash-value clickable"
              onClick={() => copyToClipboard(provenanceData.dataset_sha, 'dataset')}
              title="Click to copy dataset hash"
            >
              {formatHash(provenanceData.dataset_sha, 8)}
            </code>
            {copiedHash === 'dataset' && <span className="copied-indicator">Copied!</span>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`provenance-card ${className}`}>
      <div className="card-header">
        <div className="header-left">
          <h3>Model Lineage & Provenance</h3>
          <div className="model-version">
            <span className="version-label">Version:</span>
            <span className="version-value">{provenanceData.model_version}</span>
          </div>
        </div>
        
        {showTrustBadges && (
          <div className="trust-indicators">
            <div 
              className="trust-badge"
              style={{ 
                backgroundColor: getTrustBadgeColor(provenanceData.trust_score) + '20',
                color: getTrustBadgeColor(provenanceData.trust_score),
                border: `1px solid ${getTrustBadgeColor(provenanceData.trust_score)}60`
              }}
            >
              <span className="trust-icon">🛡️</span>
              {getTrustBadgeText(provenanceData.trust_score)}
            </div>
            
            <div 
              className="compliance-badge"
              style={{ 
                backgroundColor: getComplianceTierColor(provenanceData.compliance_tier) + '20',
                color: getComplianceTierColor(provenanceData.compliance_tier),
                border: `1px solid ${getComplianceTierColor(provenanceData.compliance_tier)}60`
              }}
            >
              {provenanceData.compliance_tier}
            </div>
          </div>
        )}
      </div>

      <div className="card-content">
        <div className="hashes-section">
          <h4>Cryptographic Hashes</h4>
          
          <div className="hash-item">
            <div className="hash-header">
              <span className="hash-type">Coefficient SHA</span>
              <button 
                className="copy-btn"
                onClick={() => copyToClipboard(provenanceData.coeff_sha, 'coeff')}
                aria-label="Copy coefficient hash to clipboard"
                title="Copy to clipboard"
              >
                {copiedHash === 'coeff' ? '✓' : '📋'}
              </button>
            </div>
            <code className="hash-display">
              {provenanceData.coeff_sha}
            </code>
          </div>

          <div className="hash-item">
            <div className="hash-header">
              <span className="hash-type">Dataset SHA</span>
              <button 
                className="copy-btn"
                onClick={() => copyToClipboard(provenanceData.dataset_sha, 'dataset')}
                aria-label="Copy dataset hash to clipboard"
                title="Copy to clipboard"
              >
                {copiedHash === 'dataset' ? '✓' : '📋'}
              </button>
            </div>
            <code className="hash-display">
              {provenanceData.dataset_sha}
            </code>
          </div>

          <div className="training-info">
            <div className="info-item">
              <span className="info-label">Training Run:</span>
              <code className="info-value">{provenanceData.training_run_id}</code>
            </div>
            <div className="info-item">
              <span className="info-label">Training Date:</span>
              <span className="info-value">
                {new Date(provenanceData.training_date).toLocaleString()}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Validation Score:</span>
              <span className="info-value score">
                {(provenanceData.validation_score * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        <div className="verification-section">
          <h4>Verification Status</h4>
          <div className="verification-grid">
            {renderVerificationStatus(provenanceData.verification_status)}
          </div>
        </div>

        <div className="sources-section">
          <h4>Source Links</h4>
          <div className="source-links">
            <a 
              href={provenanceData.source_links.coefficients}
              target="_blank"
              rel="noopener noreferrer"
              className="source-link"
            >
              <span className="link-icon">📄</span>
              <span>Coefficients</span>
              <span className="external-icon">↗</span>
            </a>
            
            <a 
              href={provenanceData.source_links.dataset}
              target="_blank"
              rel="noopener noreferrer"
              className="source-link"
            >
              <span className="link-icon">📊</span>
              <span>Training Dataset</span>
              <span className="external-icon">↗</span>
            </a>
            
            <a 
              href={provenanceData.source_links.training_logs}
              target="_blank"
              rel="noopener noreferrer"
              className="source-link"
            >
              <span className="link-icon">📈</span>
              <span>Training Logs</span>
              <span className="external-icon">↗</span>
            </a>
            
            <a 
              href={provenanceData.source_links.validation_report}
              target="_blank"
              rel="noopener noreferrer"
              className="source-link"
            >
              <span className="link-icon">📋</span>
              <span>Validation Report</span>
              <span className="external-icon">↗</span>
            </a>
          </div>
        </div>
      </div>

      <style>{`
        .provenance-card {
          background: white;
          border-radius: 12px;
          border: 2px solid #e5e7eb;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
          transition: all 0.2s ease;
        }
        
        .provenance-card:hover {
          border-color: #d1d5db;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
        }
        
        .provenance-card.compact {
          padding: 16px;
          border-radius: 8px;
        }
        
        .compact-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        
        .compact-header h4 {
          margin: 0;
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
        }
        
        .compact-content {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .hash-row {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.75rem;
        }
        
        .hash-label {
          color: #6b7280;
          font-weight: 500;
          min-width: 50px;
        }
        
        .hash-value {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          background: #f3f4f6;
          padding: 2px 6px;
          border-radius: 4px;
          color: #1e40af;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        
        .hash-value:hover {
          background: #e5e7eb;
        }
        
        .copied-indicator {
          color: #10b981;
          font-weight: 600;
          font-size: 0.6875rem;
        }
        
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 24px 24px 16px 24px;
          border-bottom: 1px solid #e5e7eb;
        }
        
        .header-left h3 {
          margin: 0 0 8px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }
        
        .model-version {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
        }
        
        .version-label {
          color: #6b7280;
        }
        
        .version-value {
          font-weight: 600;
          color: #1f2937;
        }
        
        .trust-indicators {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .trust-badge,
        .compliance-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          text-align: center;
        }
        
        .card-content {
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 32px;
        }
        
        .hashes-section h4,
        .verification-section h4,
        .sources-section h4 {
          margin: 0 0 16px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }
        
        .hash-item {
          margin-bottom: 16px;
          padding: 16px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }
        
        .hash-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        
        .hash-type {
          font-weight: 600;
          color: #374151;
          font-size: 0.875rem;
        }
        
        .copy-btn {
          background: #3b82f6;
          color: white;
          border: none;
          padding: 4px 8px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.75rem;
          transition: background 0.15s ease;
        }
        
        .copy-btn:hover {
          background: #2563eb;
        }
        
        .hash-display {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 0.75rem;
          color: #1e40af;
          word-break: break-all;
          line-height: 1.4;
        }
        
        .training-info {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 16px;
        }
        
        .info-item {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 0.875rem;
        }
        
        .info-label {
          color: #6b7280;
          font-weight: 500;
          min-width: 100px;
        }
        
        .info-value {
          color: #1f2937;
          font-weight: 500;
        }
        
        .info-value.score {
          color: #10b981;
          font-weight: 600;
        }
        
        .verification-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
        }
        
        .verification-check {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 0.875rem;
        }
        
        .verification-check.passed {
          background: #d1fae5;
          color: #065f46;
        }
        
        .verification-check.failed {
          background: #fee2e2;
          color: #991b1b;
        }
        
        .check-icon {
          font-size: 0.75rem;
        }
        
        .source-links {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
        }
        
        .source-link {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          color: #374151;
          text-decoration: none;
          font-size: 0.875rem;
          font-weight: 500;
          transition: all 0.15s ease;
        }
        
        .source-link:hover {
          background: #e2e8f0;
          border-color: #cbd5e1;
          transform: translateY(-1px);
        }
        
        .link-icon {
          font-size: 1rem;
        }
        
        .external-icon {
          margin-left: auto;
          color: #6b7280;
          font-size: 0.75rem;
        }
        
        .loading,
        .error {
          padding: 24px;
          text-align: center;
        }
        
        .loading-content,
        .error-content {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: #6b7280;
        }
        
        .spinner {
          width: 20px;
          height: 20px;
          border: 2px solid #e5e7eb;
          border-top: 2px solid #2563eb;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        .error-content {
          flex-direction: column;
          gap: 16px;
        }
        
        .error-content button {
          padding: 8px 16px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
        }
        
        @media (max-width: 768px) {
          .card-header {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .trust-indicators {
            flex-direction: row;
            justify-content: space-between;
          }
          
          .verification-grid {
            grid-template-columns: 1fr;
          }
          
          .source-links {
            grid-template-columns: 1fr;
          }
          
          .card-content {
            padding: 16px;
            gap: 24px;
          }
        }
      `}</style>
    </div>
  );
};

export default ProvenanceCard;