import React, { useState, useEffect } from 'react';

interface ROIScenario {
  id: string;
  name: string;
  monthlySpend: number;
  savingsPercent: number;
  timeToValue: number; // months
  description: string;
}

interface CostBreakdown {
  current_monthly: number;
  optimized_monthly: number;
  yearly_savings: number;
  roi_percentage: number;
  payback_months: number;
}

interface BusinessImpact {
  cost_reduction: number;
  efficiency_gain: number;
  time_savings_hours: number;
  decision_confidence: number;
}

const roiScenarios: ROIScenario[] = [
  {
    id: 'startup',
    name: 'Growing Startup',
    monthlySpend: 5000,
    savingsPercent: 35,
    timeToValue: 1,
    description: 'ML training and web services with variable workloads'
  },
  {
    id: 'mid-market',
    name: 'Mid-Market Company',
    monthlySpend: 25000,
    savingsPercent: 28,
    timeToValue: 2,
    description: 'Multi-cloud deployment with batch processing'
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthlySpend: 100000,
    savingsPercent: 22,
    timeToValue: 3,
    description: 'Complex HPC workloads across multiple regions'
  }
];

interface BusinessValueDemoProps {
  className?: string;
}

export const BusinessValueDemo: React.FC<BusinessValueDemoProps> = ({ className = '' }) => {
  const [selectedScenario, setSelectedScenario] = useState(roiScenarios[1]);
  const [customSpend, setCustomSpend] = useState(25000);
  const [customMode, setCustomMode] = useState(false);
  const [costBreakdown, setCostBreakdown] = useState<CostBreakdown | null>(null);
  const [businessImpact, setBusinessImpact] = useState<BusinessImpact | null>(null);
  const [animationStep, setAnimationStep] = useState(0);

  useEffect(() => {
    calculateROI();
  }, [selectedScenario, customSpend, customMode]);

  useEffect(() => {
    // Animation sequence for showing value
    const timer = setTimeout(() => {
      if (animationStep < 4) {
        setAnimationStep(prev => prev + 1);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [animationStep]);

  const calculateROI = () => {
    const monthlySpend = customMode ? customSpend : selectedScenario.monthlySpend;
    const savingsRate = customMode ? 0.25 : selectedScenario.savingsPercent / 100; // Default 25% for custom
    
    const monthlySavings = monthlySpend * savingsRate;
    const optimizedSpend = monthlySpend - monthlySavings;
    const yearlySavings = monthlySavings * 12;
    const implementationCost = monthlySpend * 0.1; // Assume 10% of monthly spend for implementation
    const paybackMonths = implementationCost / monthlySavings;
    const roi = (yearlySavings / implementationCost - 1) * 100;

    setCostBreakdown({
      current_monthly: monthlySpend,
      optimized_monthly: optimizedSpend,
      yearly_savings: yearlySavings,
      roi_percentage: roi,
      payback_months: paybackMonths
    });

    setBusinessImpact({
      cost_reduction: savingsRate * 100,
      efficiency_gain: 40, // Assume 40% efficiency gain from better resource matching
      time_savings_hours: 80, // Hours saved per month on resource planning
      decision_confidence: 95 // Confidence increase with transparent calculations
    });
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatPercent = (value: number): string => {
    return `${value.toFixed(1)}%`;
  };

  return (
    <div className={`business-value-demo ${className}`}>
      <div className="demo-header">
        <h2>Business Value Calculator</h2>
        <p>Calculate your potential savings and ROI with SCU-driven optimization</p>
      </div>

      <div className="scenario-selector">
        <div className="selector-header">
          <h3>Choose Your Scenario</h3>
          <div className="custom-toggle">
            <label>
              <input
                type="checkbox"
                checked={customMode}
                onChange={(e) => setCustomMode(e.target.checked)}
              />
              Custom Values
            </label>
          </div>
        </div>

        {!customMode ? (
          <div className="scenario-cards">
            {roiScenarios.map((scenario) => (
              <div
                key={scenario.id}
                className={`scenario-card ${selectedScenario.id === scenario.id ? 'selected' : ''}`}
                onClick={() => setSelectedScenario(scenario)}
              >
                <h4>{scenario.name}</h4>
                <div className="scenario-spend">{formatCurrency(scenario.monthlySpend)}/month</div>
                <div className="scenario-savings">{formatPercent(scenario.savingsPercent)} potential savings</div>
                <p className="scenario-desc">{scenario.description}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="custom-input">
            <label>Monthly Cloud Spend</label>
            <div className="input-group">
              <span className="currency-symbol">$</span>
              <input
                type="number"
                value={customSpend}
                onChange={(e) => setCustomSpend(Number(e.target.value))}
                min="1000"
                max="1000000"
                step="1000"
              />
              <span className="input-suffix">/month</span>
            </div>
          </div>
        )}
      </div>

      {costBreakdown && businessImpact && (
        <div className="results-section">
          <div className="cost-comparison">
            <h3>Cost Impact Analysis</h3>
            <div className="comparison-chart">
              <div className="cost-bar current">
                <div className="bar-label">Current Monthly Cost</div>
                <div className="bar-container">
                  <div 
                    className="bar-fill current-fill" 
                    style={{ 
                      width: '100%',
                      transform: animationStep >= 1 ? 'scaleX(1)' : 'scaleX(0)'
                    }}
                  />
                  <span className="bar-value">{formatCurrency(costBreakdown.current_monthly)}</span>
                </div>
              </div>
              
              <div className="cost-bar optimized">
                <div className="bar-label">Optimized Monthly Cost</div>
                <div className="bar-container">
                  <div 
                    className="bar-fill optimized-fill" 
                    style={{ 
                      width: `${(costBreakdown.optimized_monthly / costBreakdown.current_monthly) * 100}%`,
                      transform: animationStep >= 2 ? 'scaleX(1)' : 'scaleX(0)'
                    }}
                  />
                  <span className="bar-value">{formatCurrency(costBreakdown.optimized_monthly)}</span>
                </div>
                <div className="savings-indicator">
                  <span className="savings-arrow">↓</span>
                  <span className="savings-amount">
                    Save {formatCurrency(costBreakdown.current_monthly - costBreakdown.optimized_monthly)}/month
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="roi-metrics">
            <h3>Return on Investment</h3>
            <div className="metrics-grid">
              <div className={`metric-card primary ${animationStep >= 3 ? 'animated' : ''}`}>
                <div className="metric-icon">💰</div>
                <div className="metric-value">{formatCurrency(costBreakdown.yearly_savings)}</div>
                <div className="metric-label">Annual Savings</div>
              </div>
              
              <div className={`metric-card ${animationStep >= 3 ? 'animated' : ''}`}>
                <div className="metric-icon">📈</div>
                <div className="metric-value">{formatPercent(costBreakdown.roi_percentage)}</div>
                <div className="metric-label">12-Month ROI</div>
              </div>
              
              <div className={`metric-card ${animationStep >= 3 ? 'animated' : ''}`}>
                <div className="metric-icon">⏱️</div>
                <div className="metric-value">{costBreakdown.payback_months.toFixed(1)} months</div>
                <div className="metric-label">Payback Period</div>
              </div>
              
              <div className={`metric-card ${animationStep >= 3 ? 'animated' : ''}`}>
                <div className="metric-icon">⚡</div>
                <div className="metric-value">{formatPercent(businessImpact.efficiency_gain)}</div>
                <div className="metric-label">Efficiency Gain</div>
              </div>
            </div>
          </div>

          <div className="business-impact">
            <h3>Additional Business Benefits</h3>
            <div className="impact-grid">
              <div className="impact-item">
                <div className="impact-icon">⏰</div>
                <div className="impact-content">
                  <div className="impact-value">{businessImpact.time_savings_hours} hours/month</div>
                  <div className="impact-description">Saved on resource planning and optimization</div>
                </div>
              </div>
              
              <div className="impact-item">
                <div className="impact-icon">🎯</div>
                <div className="impact-content">
                  <div className="impact-value">{formatPercent(businessImpact.decision_confidence)}</div>
                  <div className="impact-description">Decision confidence with transparent calculations</div>
                </div>
              </div>
              
              <div className="impact-item">
                <div className="impact-icon">🚀</div>
                <div className="impact-content">
                  <div className="impact-value">3x faster</div>
                  <div className="impact-description">Resource provisioning and scaling decisions</div>
                </div>
              </div>
              
              <div className="impact-item">
                <div className="impact-icon">🛡️</div>
                <div className="impact-content">
                  <div className="impact-value">100% transparency</div>
                  <div className="impact-description">Full audit trail for compliance and governance</div>
                </div>
              </div>
            </div>
          </div>

          <div className="cta-section">
            <div className="cta-content">
              <h3>Ready to unlock these savings?</h3>
              <p>Join leading organizations optimizing their cloud costs with SCU Explorer.</p>
              <div className="cta-buttons">
                <button className="cta-btn primary">
                  🚀 Start Free Trial
                </button>
                <button className="cta-btn secondary">
                  📞 Book a Demo
                </button>
                <button className="cta-btn tertiary">
                  📊 Download Report
                </button>
              </div>
            </div>
            
            <div className="success-stories">
              <h4>Success Stories</h4>
              <div className="testimonials">
                <div className="testimonial">
                  <div className="testimonial-quote">"SCU Explorer helped us reduce cloud costs by 32% while improving performance."</div>
                  <div className="testimonial-author">- CTO, Mid-Market SaaS Company</div>
                </div>
                <div className="testimonial">
                  <div className="testimonial-quote">"Finally, transparent cloud resource comparison. Game-changer for our FinOps team."</div>
                  <div className="testimonial-author">- Cloud Architect, Fortune 500</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .business-value-demo {
          background: white;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
        }

        .demo-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 32px 24px;
          text-align: center;
        }

        .demo-header h2 {
          margin: 0 0 8px 0;
          font-size: 1.875rem;
          font-weight: 700;
        }

        .demo-header p {
          margin: 0;
          opacity: 0.9;
          font-size: 1.125rem;
        }

        .scenario-selector {
          padding: 24px;
          border-bottom: 1px solid #e5e7eb;
        }

        .selector-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }

        .selector-header h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .custom-toggle {
          display: flex;
          align-items: center;
        }

        .custom-toggle label {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          font-size: 0.875rem;
          color: #6b7280;
        }

        .scenario-cards {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }

        .scenario-card {
          border: 2px solid #e5e7eb;
          border-radius: 12px;
          padding: 20px;
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: center;
        }

        .scenario-card:hover {
          border-color: #3b82f6;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
        }

        .scenario-card.selected {
          border-color: #2563eb;
          background: #eff6ff;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
        }

        .scenario-card h4 {
          margin: 0 0 8px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #1f2937;
        }

        .scenario-spend {
          font-size: 1.25rem;
          font-weight: 700;
          color: #2563eb;
          margin-bottom: 4px;
        }

        .scenario-savings {
          font-size: 0.875rem;
          color: #059669;
          font-weight: 600;
          margin-bottom: 12px;
        }

        .scenario-desc {
          font-size: 0.875rem;
          color: #6b7280;
          margin: 0;
          line-height: 1.4;
        }

        .custom-input {
          max-width: 400px;
          margin: 0 auto;
        }

        .custom-input label {
          display: block;
          margin-bottom: 8px;
          font-weight: 600;
          color: #374151;
        }

        .input-group {
          display: flex;
          align-items: center;
          border: 2px solid #d1d5db;
          border-radius: 8px;
          padding: 12px;
          background: white;
        }

        .currency-symbol {
          color: #6b7280;
          font-weight: 600;
          margin-right: 4px;
        }

        .input-group input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 1.125rem;
          font-weight: 600;
        }

        .input-suffix {
          color: #6b7280;
          margin-left: 8px;
        }

        .results-section {
          padding: 24px;
        }

        .cost-comparison {
          margin-bottom: 32px;
        }

        .cost-comparison h3 {
          margin: 0 0 24px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .comparison-chart {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .cost-bar {
          position: relative;
        }

        .bar-label {
          margin-bottom: 8px;
          font-weight: 600;
          color: #374151;
        }

        .bar-container {
          position: relative;
          height: 48px;
          background: #f3f4f6;
          border-radius: 8px;
          overflow: hidden;
          display: flex;
          align-items: center;
          padding: 0 16px;
        }

        .bar-fill {
          position: absolute;
          left: 0;
          top: 0;
          height: 100%;
          border-radius: 8px;
          transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
          transform-origin: left;
        }

        .current-fill {
          background: linear-gradient(90deg, #ef4444, #dc2626);
        }

        .optimized-fill {
          background: linear-gradient(90deg, #10b981, #059669);
        }

        .bar-value {
          position: relative;
          z-index: 2;
          font-weight: 700;
          color: white;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
        }

        .savings-indicator {
          position: absolute;
          right: 16px;
          top: 50%;
          transform: translateY(-50%);
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(16, 185, 129, 0.1);
          padding: 4px 12px;
          border-radius: 20px;
          border: 1px solid #059669;
        }

        .savings-arrow {
          color: #059669;
          font-weight: bold;
          font-size: 1.125rem;
        }

        .savings-amount {
          color: #059669;
          font-weight: 600;
          font-size: 0.875rem;
        }

        .roi-metrics {
          margin-bottom: 32px;
        }

        .roi-metrics h3 {
          margin: 0 0 24px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }

        .metric-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 20px;
          text-align: center;
          transition: all 0.3s ease;
          transform: translateY(20px);
          opacity: 0;
        }

        .metric-card.animated {
          transform: translateY(0);
          opacity: 1;
        }

        .metric-card.primary {
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          border-color: transparent;
        }

        .metric-icon {
          font-size: 2rem;
          margin-bottom: 12px;
        }

        .metric-value {
          font-size: 1.5rem;
          font-weight: 700;
          margin-bottom: 4px;
        }

        .metric-label {
          font-size: 0.875rem;
          opacity: 0.8;
        }

        .business-impact h3 {
          margin: 0 0 24px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .impact-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
        }

        .impact-item {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .impact-icon {
          font-size: 1.5rem;
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          border-radius: 50%;
          border: 2px solid #e2e8f0;
        }

        .impact-value {
          font-size: 1.125rem;
          font-weight: 700;
          color: #1f2937;
          margin-bottom: 4px;
        }

        .impact-description {
          font-size: 0.875rem;
          color: #6b7280;
          line-height: 1.4;
        }

        .cta-section {
          margin-top: 32px;
          padding: 32px;
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
          border-radius: 12px;
          text-align: center;
        }

        .cta-content h3 {
          margin: 0 0 8px 0;
          font-size: 1.5rem;
          font-weight: 700;
          color: #1f2937;
        }

        .cta-content p {
          margin: 0 0 24px 0;
          color: #6b7280;
          font-size: 1.125rem;
        }

        .cta-buttons {
          display: flex;
          justify-content: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 32px;
        }

        .cta-btn {
          padding: 12px 24px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          border: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .cta-btn.primary {
          background: #2563eb;
          color: white;
        }

        .cta-btn.primary:hover {
          background: #1d4ed8;
          transform: translateY(-2px);
        }

        .cta-btn.secondary {
          background: white;
          color: #2563eb;
          border: 2px solid #2563eb;
        }

        .cta-btn.secondary:hover {
          background: #eff6ff;
        }

        .cta-btn.tertiary {
          background: #6b7280;
          color: white;
        }

        .cta-btn.tertiary:hover {
          background: #4b5563;
        }

        .success-stories h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #1f2937;
        }

        .testimonials {
          display: flex;
          gap: 20px;
        }

        .testimonial {
          flex: 1;
          background: white;
          padding: 20px;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }

        .testimonial-quote {
          font-style: italic;
          color: #374151;
          margin-bottom: 12px;
          line-height: 1.5;
        }

        .testimonial-author {
          font-size: 0.875rem;
          color: #6b7280;
          font-weight: 500;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .scenario-cards {
            grid-template-columns: 1fr;
          }

          .metrics-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .impact-grid {
            grid-template-columns: 1fr;
          }

          .cta-buttons {
            flex-direction: column;
            align-items: center;
          }

          .cta-btn {
            width: 100%;
            max-width: 300px;
          }

          .testimonials {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
};

export default BusinessValueDemo;