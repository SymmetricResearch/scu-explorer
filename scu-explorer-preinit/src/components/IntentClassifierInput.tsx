import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useDomain } from '../context/DomainContext';

interface ClassificationResult {
  domain: string;
  confidence: number;
  reasoning: string[];
  alternatives: Array<[string, number]>;
}

interface DomainSuggestion {
  domain: string;
  confidence: number;
  displayName: string;
  description: string;
}

const IntentClassifierInput: React.FC = () => {
  const { domain, setDomain } = useDomain();
  const [inputText, setInputText] = useState('');
  const [suggestions, setSuggestions] = useState<DomainSuggestion[]>([]);
  const [isClassifying, setIsClassifying] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<DomainSuggestion | null>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  const domainDisplayNames: Record<string, string> = {
    'general': 'General Purpose',
    'ml-training': 'ML Training',
    'hpc': 'HPC Simulation',
    'web-service': 'Web Service',
    'data-analytics': 'Data Analytics',
    'batch': 'Batch Processing',
    'inference': 'ML Inference'
  };

  const domainDescriptions: Record<string, string> = {
    'general': 'General purpose mixed workloads',
    'ml-training': 'Machine Learning training with GPU acceleration',
    'hpc': 'High Performance Computing simulation workloads',
    'web-service': 'Web service and API workloads with variable traffic',
    'data-analytics': 'Data analytics and ETL pipeline workloads',
    'batch': 'Batch processing and data pipeline workloads',
    'inference': 'ML inference and real-time prediction workloads'
  };

  const classifyIntent = useCallback(async (text: string): Promise<ClassificationResult | null> => {
    if (text.length < 3) return null;

    try {
      const response = await fetch('/api/v1/classify-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error('Classification failed');
      }

      return await response.json();
    } catch (error) {
      console.warn('Intent classification failed:', error);
      return null;
    }
  }, []);

  const handleInputChange = useCallback((value: string) => {
    setInputText(value);
    
    // Clear previous debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Debounce classification
    debounceRef.current = setTimeout(async () => {
      if (value.length >= 3) {
        setIsClassifying(true);
        const result = await classifyIntent(value);
        
        if (result) {
          const newSuggestions: DomainSuggestion[] = [
            {
              domain: result.domain,
              confidence: result.confidence,
              displayName: domainDisplayNames[result.domain] || result.domain,
              description: domainDescriptions[result.domain] || ''
            }
          ];

          // Add alternatives
          result.alternatives.forEach(([altDomain, altConfidence]) => {
            if (altConfidence > 0.3) {
              newSuggestions.push({
                domain: altDomain,
                confidence: altConfidence,
                displayName: domainDisplayNames[altDomain] || altDomain,
                description: domainDescriptions[altDomain] || ''
              });
            }
          });

          setSuggestions(newSuggestions);
          
          // Auto-select highest confidence suggestion if > 70%
          if (result.confidence > 0.7) {
            setSelectedSuggestion(newSuggestions[0]);
          }
        } else {
          setSuggestions([]);
          setSelectedSuggestion(null);
        }
        
        setIsClassifying(false);
      } else {
        setSuggestions([]);
        setSelectedSuggestion(null);
      }
    }, 500);
  }, [classifyIntent]);

  const handleSuggestionClick = useCallback((suggestion: DomainSuggestion) => {
    setSelectedSuggestion(suggestion);
    setDomain(suggestion.domain);
    
    // Track analytics
    if (typeof (window as any).gtag !== 'undefined') {
      (window as any).gtag('event', 'intent_classifier_suggestion_click', {
        suggested_domain: suggestion.domain,
        confidence: suggestion.confidence,
        input_text_length: inputText.length
      });
    }
  }, [setDomain, inputText.length]);

  const handleManualOverride = useCallback((newDomain: string) => {
    setDomain(newDomain);
    setSelectedSuggestion(null);
    
    // Track manual override
    if (typeof (window as any).gtag !== 'undefined') {
      (window as any).gtag('event', 'intent_classifier_manual_override', {
        original_domain: selectedSuggestion?.domain,
        override_domain: newDomain,
        had_suggestions: suggestions.length > 0
      });
    }
  }, [setDomain, selectedSuggestion, suggestions.length]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 0.8) return '#10b981'; // green-500
    if (confidence >= 0.6) return '#f59e0b'; // amber-500  
    return '#ef4444'; // red-500
  };

  const getConfidenceLabel = (confidence: number): string => {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    return 'Low';
  };

  return (
    <div className="intent-classifier-input">
      <label htmlFor="workload-description" className="input-label">
        Describe your workload
        <button
          type="button"
          className="tooltip-trigger"
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
          onClick={() => setShowTooltip(!showTooltip)}
        >
          ?
        </button>
        {showTooltip && (
          <div className="tooltip">
            Describe what your application does, what technologies you use, or paste code snippets. 
            The AI will suggest the most appropriate workload domain.
          </div>
        )}
      </label>
      
      <div className="input-container">
        <textarea
          id="workload-description"
          value={inputText}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="e.g., 'Training a neural network with TensorFlow on large datasets' or 'REST API serving real-time predictions'"
          className="workload-input"
          rows={3}
          maxLength={500}
        />
        
        {isClassifying && (
          <div className="classification-status">
            <div className="spinner" />
            Analyzing...
          </div>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="suggestions-container">
          <div className="suggestions-header">
            <span className="suggestions-title">Domain Suggestions</span>
            <span className="suggestions-subtitle">Based on your description</span>
          </div>
          
          <div className="suggestions-list">
            {suggestions.map((suggestion, index) => (
              <div
                key={`${suggestion.domain}-${index}`}
                className={`suggestion-chip ${selectedSuggestion?.domain === suggestion.domain ? 'selected' : ''}`}
                onClick={() => handleSuggestionClick(suggestion)}
              >
                <div className="suggestion-content">
                  <span className="suggestion-name">{suggestion.displayName}</span>
                  <div className="confidence-indicator">
                    <div 
                      className="confidence-bar"
                      style={{ 
                        width: `${suggestion.confidence * 100}%`,
                        backgroundColor: getConfidenceColor(suggestion.confidence)
                      }}
                    />
                    <span className="confidence-text">
                      {getConfidenceLabel(suggestion.confidence)} ({Math.round(suggestion.confidence * 100)}%)
                    </span>
                  </div>
                </div>
                <div className="suggestion-description">{suggestion.description}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual override dropdown */}
      <div className="manual-override">
        <label htmlFor="manual-domain-select" className="override-label">
          Or choose manually:
        </label>
        <select
          id="manual-domain-select"
          value={domain}
          onChange={(e) => handleManualOverride(e.target.value)}
          className="domain-selector"
        >
          {Object.entries(domainDisplayNames).map(([domainKey, displayName]) => (
            <option key={domainKey} value={domainKey}>
              {displayName}
            </option>
          ))}
        </select>
      </div>

      {selectedSuggestion && (
        <div className="selected-domain-info">
          <div className="info-header">
            <span className="domain-icon">🎯</span>
            Selected: <strong>{selectedSuggestion.displayName}</strong>
            <span className="confidence-badge" style={{ backgroundColor: getConfidenceColor(selectedSuggestion.confidence) }}>
              {Math.round(selectedSuggestion.confidence * 100)}%
            </span>
          </div>
          <p className="domain-description">{selectedSuggestion.description}</p>
        </div>
      )}

      <style>{`
        .intent-classifier-input {
          margin: 20px 0;
          padding: 16px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .input-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 500;
          color: #374151;
          margin-bottom: 8px;
          font-size: 0.875rem;
        }

        .tooltip-trigger {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #3b82f6;
          color: white;
          border: none;
          font-size: 0.75rem;
          cursor: help;
          position: relative;
        }

        .tooltip {
          position: absolute;
          top: 25px;
          left: 0;
          background: #1f2937;
          color: white;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 0.75rem;
          width: 250px;
          z-index: 10;
          line-height: 1.4;
        }

        .tooltip::before {
          content: '';
          position: absolute;
          top: -4px;
          left: 12px;
          width: 8px;
          height: 8px;
          background: #1f2937;
          transform: rotate(45deg);
        }

        .input-container {
          position: relative;
          margin-bottom: 16px;
        }

        .workload-input {
          width: 100%;
          padding: 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 0.875rem;
          color: #374151;
          background: white;
          resize: vertical;
          min-height: 80px;
        }

        .workload-input:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .classification-status {
          position: absolute;
          top: 12px;
          right: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
          color: #6b7280;
          font-size: 0.75rem;
        }

        .spinner {
          width: 12px;
          height: 12px;
          border: 2px solid #e5e7eb;
          border-top: 2px solid #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .suggestions-container {
          margin-bottom: 16px;
          padding: 12px;
          background: white;
          border-radius: 6px;
          border: 1px solid #d1d5db;
        }

        .suggestions-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .suggestions-title {
          font-weight: 500;
          color: #374151;
          font-size: 0.875rem;
        }

        .suggestions-subtitle {
          color: #6b7280;
          font-size: 0.75rem;
        }

        .suggestions-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .suggestion-chip {
          padding: 12px;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.15s ease;
          background: white;
        }

        .suggestion-chip:hover {
          border-color: #3b82f6;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .suggestion-chip.selected {
          border-color: #10b981;
          background: #f0fdf4;
        }

        .suggestion-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 4px;
        }

        .suggestion-name {
          font-weight: 500;
          color: #374151;
          font-size: 0.875rem;
        }

        .confidence-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .confidence-bar {
          width: 40px;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          position: relative;
        }

        .confidence-text {
          font-size: 0.75rem;
          color: #6b7280;
          white-space: nowrap;
        }

        .suggestion-description {
          font-size: 0.75rem;
          color: #6b7280;
          line-height: 1.4;
        }

        .manual-override {
          margin-bottom: 16px;
        }

        .override-label {
          display: block;
          font-size: 0.75rem;
          color: #6b7280;
          margin-bottom: 4px;
        }

        .domain-selector {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: white;
          font-size: 0.875rem;
          color: #374151;
        }

        .selected-domain-info {
          padding: 12px;
          background: #f0f9ff;
          border: 1px solid #0ea5e9;
          border-radius: 6px;
        }

        .info-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
          font-size: 0.875rem;
        }

        .domain-icon {
          font-size: 1rem;
        }

        .confidence-badge {
          padding: 2px 6px;
          border-radius: 12px;
          color: white;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .domain-description {
          margin: 0;
          font-size: 0.75rem;
          color: #374151;
          line-height: 1.4;
        }

        @media (max-width: 768px) {
          .workload-input {
            font-size: 16px; /* Prevents zoom on iOS */
          }
          
          .suggestions-list {
            gap: 12px;
          }
          
          .suggestion-content {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
          }
        }
      `}</style>
    </div>
  );
};

export default IntentClassifierInput;