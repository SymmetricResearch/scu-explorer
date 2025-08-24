import React, { useState, useEffect } from 'react';

interface Benefit {
  icon: string;
  title: string;
  description: string;
  metric: string;
}

interface AnimatedSCUFormulaProps {
  isVisible: boolean;
}

const benefits: Benefit[] = [
  {
    icon: '⚖️',
    title: 'Standardized Comparison',
    description: 'Compare compute resources across AWS, Azure, and GCP using a single, normalized unit.',
    metric: '100% Cross-Platform'
  },
  {
    icon: '💰',
    title: 'Cost Optimization',
    description: 'Identify the most cost-effective resources for your specific workload requirements.',
    metric: 'Up to 60% Savings'
  },
  {
    icon: '🎯',
    title: 'Workload-Aware Pricing',
    description: 'Get accurate performance predictions based on your actual workload characteristics.',
    metric: '95%+ Accuracy'
  }
];

const AnimatedSCUFormula: React.FC<AnimatedSCUFormulaProps> = ({ isVisible }) => {
  const [animationStep, setAnimationStep] = useState(0);

  useEffect(() => {
    if (isVisible) {
      const steps = [0, 1, 2, 3, 4]; // Different animation phases
      let currentStep = 0;
      
      const interval = setInterval(() => {
        setAnimationStep(steps[currentStep % steps.length]);
        currentStep++;
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [isVisible]);

  return (
    <div className="animated-formula">
      <div className="formula-container">
        <div className={`formula-part base ${animationStep >= 1 ? 'highlight' : ''}`}>
          <span className="value">4.2</span>
          <span className="label">Raw SCU</span>
        </div>
        
        <div className="operator">×</div>
        
        <div className={`formula-part wem ${animationStep >= 2 ? 'highlight' : ''}`}>
          <span className="value">0.88</span>
          <span className="label">WEM</span>
        </div>
        
        <div className="operator">×</div>
        
        <div className={`formula-part sf ${animationStep >= 3 ? 'highlight' : ''}`}>
          <span className="value">0.95</span>
          <span className="label">SF</span>
        </div>
        
        <div className="equals">=</div>
        
        <div className={`formula-part result ${animationStep >= 4 ? 'highlight' : ''}`}>
          <span className="value">3.51</span>
          <span className="label">Effective SCU</span>
        </div>
      </div>
      
      <div className="formula-explanation">
        {animationStep === 1 && (
          <div className="explanation-text">
            Raw computing power based on vCPU and memory
          </div>
        )}
        {animationStep === 2 && (
          <div className="explanation-text">
            Workload Efficiency Multiplier for ML training
          </div>
        )}
        {animationStep === 3 && (
          <div className="explanation-text">
            Scaling Factor accounts for multi-node overhead
          </div>
        )}
        {animationStep === 4 && (
          <div className="explanation-text">
            Your actual compute power for this workload
          </div>
        )}
      </div>
    </div>
  );
};

export const WhySCUHero: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [selectedBenefit, setSelectedBenefit] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.3 }
    );

    const heroElement = document.querySelector('.why-scu-hero');
    if (heroElement) {
      observer.observe(heroElement);
    }

    return () => {
      if (heroElement) observer.unobserve(heroElement);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setSelectedBenefit(prev => (prev + 1) % benefits.length);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="why-scu-hero">
      <div className="hero-container">
        <div className="hero-content">
          <div className="hero-text">
            <h1 className="hero-title">
              Why <span className="highlight-text">Standard Compute Units</span>?
            </h1>
            <p className="hero-subtitle">
              Stop guessing. Start optimizing with transparent, workload-aware cloud resource comparison.
            </p>
            
            <div className="traditional-vs-scu">
              <div className="comparison-card traditional">
                <h3>Traditional Approach</h3>
                <div className="comparison-items">
                  <div className="item negative">❌ Manual instance comparison</div>
                  <div className="item negative">❌ Hidden performance variations</div>
                  <div className="item negative">❌ Inconsistent pricing models</div>
                  <div className="item negative">❌ Workload-agnostic decisions</div>
                </div>
              </div>
              
              <div className="comparison-arrow">→</div>
              
              <div className="comparison-card scu">
                <h3>SCU Approach</h3>
                <div className="comparison-items">
                  <div className="item positive">✅ Standardized compute units</div>
                  <div className="item positive">✅ Transparent calculations</div>
                  <div className="item positive">✅ Real-time price optimization</div>
                  <div className="item positive">✅ Workload-specific efficiency</div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="hero-visual">
            <AnimatedSCUFormula isVisible={isVisible} />
          </div>
        </div>
        
        <div className="benefits-section">
          <h2 className="benefits-title">Key Benefits</h2>
          <div className="benefits-grid">
            {benefits.map((benefit, index) => (
              <div 
                key={index}
                className={`benefit-card ${selectedBenefit === index ? 'active' : ''}`}
                onClick={() => setSelectedBenefit(index)}
              >
                <div className="benefit-icon">{benefit.icon}</div>
                <h3 className="benefit-title">{benefit.title}</h3>
                <p className="benefit-description">{benefit.description}</p>
                <div className="benefit-metric">{benefit.metric}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="cta-section">
          <h2>Ready to optimize your cloud costs?</h2>
          <p>Join forward-thinking organizations using SCU for transparent cloud optimization.</p>
          <div className="cta-buttons">
            <button className="cta-btn primary">
              Start Calculating
            </button>
            <button className="cta-btn secondary">
              📊 View Live Demo
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .why-scu-hero {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 80px 20px;
          position: relative;
          overflow: hidden;
        }

        .why-scu-hero::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="20" cy="20" r="2" fill="rgba(255,255,255,0.1)"/><circle cx="80" cy="30" r="1.5" fill="rgba(255,255,255,0.1)"/><circle cx="40" cy="70" r="1" fill="rgba(255,255,255,0.1)"/><circle cx="90" cy="80" r="2.5" fill="rgba(255,255,255,0.1)"/><circle cx="10" cy="50" r="1" fill="rgba(255,255,255,0.1)"/></svg>') repeat;
          animation: floatingDots 20s linear infinite;
        }

        @keyframes floatingDots {
          0% { transform: translateY(0); }
          100% { transform: translateY(-100px); }
        }

        .hero-container {
          max-width: 1200px;
          margin: 0 auto;
          position: relative;
          z-index: 1;
        }

        .hero-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 60px;
          align-items: center;
          margin-bottom: 80px;
        }

        .hero-title {
          font-size: 3rem;
          font-weight: 700;
          margin: 0 0 20px 0;
          line-height: 1.2;
        }

        .highlight-text {
          background: linear-gradient(45deg, #fbbf24, #f59e0b);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .hero-subtitle {
          font-size: 1.25rem;
          margin: 0 0 40px 0;
          opacity: 0.9;
          line-height: 1.6;
        }

        .traditional-vs-scu {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          gap: 20px;
          align-items: center;
        }

        .comparison-card {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          padding: 24px;
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .comparison-card.scu {
          background: rgba(16, 185, 129, 0.2);
          border-color: rgba(16, 185, 129, 0.3);
        }

        .comparison-card h3 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
        }

        .comparison-items {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .item {
          font-size: 0.875rem;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .item.positive {
          color: #d1fae5;
        }

        .item.negative {
          color: #fecaca;
        }

        .comparison-arrow {
          font-size: 2rem;
          font-weight: bold;
          color: #fbbf24;
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }

        .animated-formula {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 32px;
          backdrop-filter: blur(15px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .formula-container {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 20px;
        }

        .formula-part {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 12px 16px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.1);
          transition: all 0.5s ease;
          min-width: 80px;
        }

        .formula-part.highlight {
          background: rgba(251, 191, 36, 0.3);
          border: 2px solid #fbbf24;
          transform: scale(1.05);
          box-shadow: 0 0 20px rgba(251, 191, 36, 0.4);
        }

        .formula-part .value {
          font-size: 1.5rem;
          font-weight: 700;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
        }

        .formula-part .label {
          font-size: 0.75rem;
          opacity: 0.8;
          margin-top: 4px;
        }

        .operator, .equals {
          font-size: 1.5rem;
          font-weight: bold;
          color: #fbbf24;
        }

        .formula-explanation {
          text-align: center;
          min-height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .explanation-text {
          background: rgba(59, 130, 246, 0.2);
          padding: 12px 20px;
          border-radius: 8px;
          font-size: 0.875rem;
          border: 1px solid rgba(59, 130, 246, 0.3);
          animation: fadeInUp 0.5s ease-out;
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .benefits-section {
          margin-bottom: 80px;
        }

        .benefits-title {
          text-align: center;
          font-size: 2.5rem;
          font-weight: 700;
          margin: 0 0 48px 0;
        }

        .benefits-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 32px;
        }

        .benefit-card {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 32px 24px;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s ease;
          border: 2px solid rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
        }

        .benefit-card:hover,
        .benefit-card.active {
          background: rgba(255, 255, 255, 0.2);
          border-color: #fbbf24;
          transform: translateY(-8px);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
        }

        .benefit-icon {
          font-size: 3rem;
          margin-bottom: 16px;
        }

        .benefit-title {
          font-size: 1.25rem;
          font-weight: 600;
          margin: 0 0 12px 0;
        }

        .benefit-description {
          font-size: 0.9375rem;
          opacity: 0.9;
          line-height: 1.5;
          margin: 0 0 16px 0;
        }

        .benefit-metric {
          font-size: 1.125rem;
          font-weight: 700;
          color: #fbbf24;
        }

        .cta-section {
          text-align: center;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          padding: 48px 32px;
          backdrop-filter: blur(15px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .cta-section h2 {
          font-size: 2rem;
          font-weight: 700;
          margin: 0 0 16px 0;
        }

        .cta-section p {
          font-size: 1.125rem;
          opacity: 0.9;
          margin: 0 0 32px 0;
          max-width: 600px;
          margin-left: auto;
          margin-right: auto;
        }

        .cta-buttons {
          display: flex;
          gap: 16px;
          justify-content: center;
          flex-wrap: wrap;
        }

        .cta-btn {
          padding: 16px 32px;
          border-radius: 12px;
          font-size: 1.125rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          border: none;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .cta-btn.primary {
          background: #fbbf24;
          color: #1f2937;
        }

        .cta-btn.primary:hover {
          background: #f59e0b;
          transform: translateY(-2px);
          box-shadow: 0 8px 16px rgba(251, 191, 36, 0.3);
        }

        .cta-btn.secondary {
          background: rgba(255, 255, 255, 0.2);
          color: white;
          border: 2px solid rgba(255, 255, 255, 0.3);
        }

        .cta-btn.secondary:hover {
          background: rgba(255, 255, 255, 0.3);
          border-color: rgba(255, 255, 255, 0.5);
          transform: translateY(-2px);
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .why-scu-hero {
            padding: 60px 16px;
          }

          .hero-content {
            grid-template-columns: 1fr;
            gap: 40px;
            text-align: center;
          }

          .hero-title {
            font-size: 2.25rem;
          }

          .traditional-vs-scu {
            grid-template-columns: 1fr;
            gap: 16px;
          }

          .comparison-arrow {
            transform: rotate(90deg);
          }

          .benefits-grid {
            grid-template-columns: 1fr;
            gap: 24px;
          }

          .benefits-title {
            font-size: 2rem;
          }

          .formula-container {
            gap: 8px;
          }

          .formula-part {
            min-width: 60px;
            padding: 8px 12px;
          }

          .formula-part .value {
            font-size: 1.25rem;
          }

          .cta-buttons {
            flex-direction: column;
            align-items: center;
          }

          .cta-btn {
            width: 100%;
            max-width: 280px;
          }
        }
      `}</style>
    </div>
  );
};

export default WhySCUHero;