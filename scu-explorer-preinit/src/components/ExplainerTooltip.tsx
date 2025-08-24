import React, { useState, useRef, useEffect } from 'react';

export interface ExplainerTooltipProps {
  term: 'SCU' | 'WEM' | 'SF' | 'RawSCU' | 'IE' | 'AE' | 'ME' | 'OE' | 'EffectiveSCU';
  children: React.ReactNode;
  className?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

interface TooltipContent {
  title: string;
  simple: string;
  detailed: string;
  formula?: string;
  examples?: string[];
}

const tooltipData: Record<ExplainerTooltipProps['term'], TooltipContent> = {
  SCU: {
    title: 'Standard Compute Unit',
    simple: 'A normalized measure of computing power that makes it easy to compare resources across different cloud providers.',
    detailed: 'SCU standardizes computing resources by considering CPU performance, memory, and workload-specific optimizations. It eliminates the complexity of comparing different instance types by providing a single, comparable metric.',
    formula: 'SCU = RawSCU × WEM × SF',
    examples: [
      'AWS m5.large ≈ 4.2 SCU',
      'Azure D2s_v3 ≈ 4.1 SCU',
      'GCP n1-standard-2 ≈ 4.0 SCU'
    ]
  },
  RawSCU: {
    title: 'Raw Standard Compute Unit',
    simple: 'The base computing power before applying workload-specific optimizations.',
    detailed: 'RawSCU represents the fundamental compute capacity based on CPU cores, clock speed, and memory. This is the starting point before considering how well the instance performs for specific workloads.',
    formula: 'RawSCU = f(vCPU, Memory, Base Performance)',
    examples: [
      '4 vCPU + 16GB RAM ≈ 5.2 Raw SCU',
      '8 vCPU + 32GB RAM ≈ 10.8 Raw SCU'
    ]
  },
  WEM: {
    title: 'Workload Efficiency Multiplier',
    simple: 'How well this instance type performs for your specific workload compared to a standard benchmark.',
    detailed: 'WEM accounts for architectural differences that affect performance for specific use cases. ML workloads benefit from tensor optimizations, while web services need different optimizations.',
    formula: 'WEM = IE × AE × ME × OE',
    examples: [
      'GPU instances: WEM = 1.4 for ML training',
      'Memory-optimized: WEM = 1.2 for databases',
      'Compute-optimized: WEM = 0.9 for web servers'
    ]
  },
  IE: {
    title: 'Instruction Efficiency',
    simple: 'How efficiently the CPU processes instructions for your workload type.',
    detailed: 'Different CPU architectures and optimizations perform better for specific instruction patterns. ML workloads benefit from AVX-512, while HPC workloads need different instruction sets.',
    examples: [
      'AVX-512 CPUs: IE = 1.15 for ML',
      'Standard CPUs: IE = 1.0 for general use'
    ]
  },
  AE: {
    title: 'Allocation Efficiency',
    simple: 'How well resources are allocated and shared within the instance.',
    detailed: 'Measures the efficiency of resource allocation between CPU, memory, and I/O. Some instance types have better resource balance than others.',
    examples: [
      'Balanced instances: AE = 1.0',
      'Over-provisioned memory: AE = 0.85'
    ]
  },
  ME: {
    title: 'Memory Efficiency',
    simple: 'How effectively the instance uses memory for your workload patterns.',
    detailed: 'Different workloads have varying memory access patterns. High-memory instances excel at in-memory processing, while standard instances work well for typical applications.',
    examples: [
      'High-memory instances: ME = 1.2 for big data',
      'Standard instances: ME = 1.0 for web apps'
    ]
  },
  OE: {
    title: 'Orchestration Efficiency',
    simple: 'How well the instance handles orchestration and coordination overhead.',
    detailed: 'Accounts for the efficiency of container orchestration, networking, and coordination overhead. Some instances are optimized for container workloads.',
    examples: [
      'Container-optimized: OE = 1.1',
      'Standard instances: OE = 1.0'
    ]
  },
  SF: {
    title: 'Scaling Factor',
    simple: 'Adjustment for performance changes when scaling to multiple instances or larger configurations.',
    detailed: 'Real-world performance doesn\'t scale linearly. Network effects, coordination overhead, and resource contention affect performance as you scale up or out.',
    formula: 'SF = f(cluster_size, network_topology, coordination_overhead)',
    examples: [
      'Single instance: SF = 1.0',
      '10-node cluster: SF = 0.92 (8% overhead)',
      '100-node cluster: SF = 0.85 (15% overhead)'
    ]
  },
  EffectiveSCU: {
    title: 'Effective SCU',
    simple: 'The final SCU value after all optimizations and scaling factors - what you actually get.',
    detailed: 'This is the real-world computing power you can expect, accounting for workload-specific optimizations and scaling effects. Use this for accurate cost and performance comparisons.',
    formula: 'Effective SCU = RawSCU × WEM × SF',
    examples: [
      'AWS m5.xlarge for ML: 8.5 Effective SCU',
      'Same instance for web: 7.2 Effective SCU'
    ]
  }
};

export const ExplainerTooltip: React.FC<ExplainerTooltipProps> = ({
  term,
  children,
  className = '',
  placement: _placement = 'top'
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showDetailed, setShowDetailed] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const content = tooltipData[term];

  const updatePosition = () => {
    if (!triggerRef.current || !tooltipRef.current) return;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;

    let x = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
    let y = triggerRect.top - tooltipRect.height - 8;

    // Adjust for viewport boundaries
    if (x < 8) x = 8;
    if (x + tooltipRect.width > viewportWidth - 8) {
      x = viewportWidth - tooltipRect.width - 8;
    }

    if (y < 8) {
      y = triggerRect.bottom + 8;
    }

    setPosition({ x, y });
  };

  useEffect(() => {
    if (isVisible) {
      updatePosition();
      const handleResize = () => updatePosition();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, [isVisible, showDetailed]);

  return (
    <>
      <div
        ref={triggerRef}
        className={`explainer-trigger ${className}`}
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => {
          setIsVisible(false);
          setShowDetailed(false);
        }}
        onClick={() => setShowDetailed(true)}
      >
        {children}
        <span className="info-icon">ℹ️</span>
      </div>

      {isVisible && (
        <>
          <div className="tooltip-overlay" />
          <div
            ref={tooltipRef}
            className={`explainer-tooltip ${showDetailed ? 'detailed' : ''}`}
            style={{
              position: 'fixed',
              left: position.x,
              top: position.y,
              zIndex: 10000
            }}
          >
            <div className="tooltip-header">
              <h4>{content.title}</h4>
              {!showDetailed && (
                <button
                  className="expand-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDetailed(true);
                  }}
                >
                  📖
                </button>
              )}
            </div>

            <div className="tooltip-content">
              <p className="simple-explanation">
                {showDetailed ? content.detailed : content.simple}
              </p>

              {showDetailed && (
                <>
                  {content.formula && (
                    <div className="formula-section">
                      <h5>Formula</h5>
                      <code className="formula">{content.formula}</code>
                    </div>
                  )}

                  {content.examples && (
                    <div className="examples-section">
                      <h5>Examples</h5>
                      <ul>
                        {content.examples.map((example, index) => (
                          <li key={index}>{example}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="tooltip-actions">
                    <button
                      className="simple-view-btn"
                      onClick={() => setShowDetailed(false)}
                    >
                      Simple View
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      <style>{`
        .explainer-trigger {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          cursor: help;
          transition: all 0.2s ease;
        }

        .explainer-trigger:hover {
          color: #2563eb;
        }

        .info-icon {
          font-size: 0.75rem;
          opacity: 0.7;
          transition: opacity 0.2s ease;
        }

        .explainer-trigger:hover .info-icon {
          opacity: 1;
        }

        .tooltip-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.1);
          z-index: 9999;
        }

        .explainer-tooltip {
          background: white;
          border-radius: 12px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.08);
          max-width: 320px;
          width: max-content;
          padding: 16px;
          font-size: 0.875rem;
          line-height: 1.5;
          animation: tooltipFadeIn 0.2s ease-out;
        }

        .explainer-tooltip.detailed {
          max-width: 420px;
        }

        @keyframes tooltipFadeIn {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .tooltip-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
          padding-bottom: 8px;
          border-bottom: 1px solid #e5e7eb;
        }

        .tooltip-header h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 600;
          color: #1f2937;
        }

        .expand-btn {
          background: none;
          border: none;
          cursor: pointer;
          font-size: 0.875rem;
          padding: 4px;
          border-radius: 4px;
          transition: background-color 0.2s ease;
        }

        .expand-btn:hover {
          background: #f3f4f6;
        }

        .tooltip-content {
          color: #374151;
        }

        .simple-explanation {
          margin: 0 0 12px 0;
        }

        .formula-section {
          margin: 16px 0;
          padding: 12px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .formula-section h5 {
          margin: 0 0 8px 0;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #6b7280;
        }

        .formula {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 0.875rem;
          color: #1e40af;
          background: white;
          padding: 8px 12px;
          border-radius: 6px;
          border: 1px solid #dbeafe;
          display: block;
          font-weight: 600;
        }

        .examples-section {
          margin: 16px 0;
        }

        .examples-section h5 {
          margin: 0 0 8px 0;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #6b7280;
        }

        .examples-section ul {
          margin: 0;
          padding-left: 16px;
          color: #4b5563;
        }

        .examples-section li {
          margin: 4px 0;
          font-size: 0.8125rem;
        }

        .tooltip-actions {
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid #e5e7eb;
          text-align: right;
        }

        .simple-view-btn {
          background: #f3f4f6;
          border: 1px solid #d1d5db;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 0.75rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .simple-view-btn:hover {
          background: #e5e7eb;
          border-color: #9ca3af;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .explainer-tooltip {
            max-width: calc(100vw - 32px);
            left: 16px !important;
            right: 16px;
            width: auto;
          }

          .explainer-tooltip.detailed {
            max-width: calc(100vw - 32px);
          }
        }

        /* Touch-friendly improvements */
        @media (hover: none) and (pointer: coarse) {
          .explainer-trigger {
            padding: 8px;
            margin: -8px;
          }
          
          .info-icon {
            font-size: 1rem;
          }
        }
      `}</style>
    </>
  );
};

export default ExplainerTooltip;