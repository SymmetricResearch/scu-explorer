import React, { useState, useEffect, useRef } from 'react';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  target: string;
  position: 'top' | 'bottom' | 'left' | 'right';
  content?: React.ReactNode;
}

interface OnboardingOverlayProps {
  isVisible: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

const onboardingSteps: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to SCU Explorer!',
    description: 'Your gateway to understanding Standard Compute Units and optimizing cloud costs.',
    target: '.app-header',
    position: 'bottom',
    content: (
      <div className="welcome-content">
        <div className="feature-highlights">
          <div className="highlight">
            <span className="highlight-icon">🧮</span>
            <span>Interactive SCU Calculator</span>
          </div>
          <div className="highlight">
            <span className="highlight-icon">💰</span>
            <span>Real-time Price Comparisons</span>
          </div>
          <div className="highlight">
            <span className="highlight-icon">📊</span>
            <span>Transparent Calculations</span>
          </div>
        </div>
      </div>
    )
  },
  {
    id: 'calculator',
    title: 'Start with the Calculator',
    description: 'Adjust CPU and memory to see how SCU values change in real-time.',
    target: '.resource-sliders',
    position: 'right'
  },
  {
    id: 'scu-breakdown',
    title: 'Understanding SCU Components',
    description: 'Hover over any metric to see detailed explanations of how SCU is calculated.',
    target: '.scu-metrics',
    position: 'left',
    content: (
      <div className="formula-preview">
        <div className="formula-box">
          <code>SCU = RawSCU × WEM × SF</code>
        </div>
        <div className="formula-explanation">
          Each component is optimized for your specific workload type.
        </div>
      </div>
    )
  },
  {
    id: 'pricing',
    title: 'Compare Live Pricing',
    description: 'See real-time pricing across AWS, Azure, and GCP with instant savings calculations.',
    target: '.nav-tab:nth-child(4)',
    position: 'bottom'
  },
  {
    id: 'data-trust',
    title: 'Verify Data Sources',
    description: 'All calculations use verified coefficients. Check the SHA hash and GitHub sources for full transparency.',
    target: '.data-provenance-card',
    position: 'left'
  }
];

export const OnboardingOverlay: React.FC<OnboardingOverlayProps> = ({
  isVisible,
  onComplete,
  onSkip
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);
  const [spotlightPosition, setSpotlightPosition] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isVisible && currentStep < onboardingSteps.length) {
      const step = onboardingSteps[currentStep];
      const element = document.querySelector(step.target) as HTMLElement;
      if (element) {
        setTargetElement(element);
        updateSpotlight(element);
        
        // Scroll element into view
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      }
    }
  }, [currentStep, isVisible]);

  useEffect(() => {
    const handleResize = () => {
      if (targetElement) {
        updateSpotlight(targetElement);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [targetElement]);

  const updateSpotlight = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const padding = 8;
    setSpotlightPosition({
      x: rect.left - padding,
      y: rect.top - padding,
      width: rect.width + (padding * 2),
      height: rect.height + (padding * 2)
    });
  };

  const handleNext = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleStepClick = (stepIndex: number) => {
    setCurrentStep(stepIndex);
  };

  if (!isVisible) return null;

  const currentStepData = onboardingSteps[currentStep];
  const progress = ((currentStep + 1) / onboardingSteps.length) * 100;

  return (
    <div className="onboarding-overlay" ref={overlayRef}>
      {/* Dark overlay with spotlight */}
      <div className="overlay-backdrop">
        <svg className="spotlight-mask" width="100%" height="100%">
          <defs>
            <mask id="spotlight">
              <rect width="100%" height="100%" fill="white" />
              <rect
                x={spotlightPosition.x}
                y={spotlightPosition.y}
                width={spotlightPosition.width}
                height={spotlightPosition.height}
                rx="8"
                fill="black"
              />
            </mask>
          </defs>
          <rect
            width="100%"
            height="100%"
            fill="rgba(0, 0, 0, 0.75)"
            mask="url(#spotlight)"
          />
        </svg>
        
        {/* Animated spotlight border */}
        <div
          className="spotlight-border"
          style={{
            left: spotlightPosition.x,
            top: spotlightPosition.y,
            width: spotlightPosition.width,
            height: spotlightPosition.height
          }}
        />
      </div>

      {/* Tooltip/Card */}
      <div className="onboarding-card">
        <div className="card-header">
          <div className="step-info">
            <span className="step-counter">{currentStep + 1} of {onboardingSteps.length}</span>
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <button className="close-btn" onClick={onSkip}>
            ✕
          </button>
        </div>

        <div className="card-content">
          <h2 className="step-title">{currentStepData.title}</h2>
          <p className="step-description">{currentStepData.description}</p>
          
          {currentStepData.content && (
            <div className="step-content">
              {currentStepData.content}
            </div>
          )}
        </div>

        <div className="card-footer">
          <div className="step-dots">
            {onboardingSteps.map((_, index) => (
              <button
                key={index}
                className={`step-dot ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
                onClick={() => handleStepClick(index)}
              />
            ))}
          </div>
          
          <div className="nav-buttons">
            {currentStep > 0 && (
              <button className="nav-btn secondary" onClick={handlePrevious}>
                Previous
              </button>
            )}
            <button className="nav-btn primary" onClick={handleNext}>
              {currentStep < onboardingSteps.length - 1 ? 'Next' : 'Get Started'}
            </button>
          </div>
        </div>

        <div className="skip-option">
          <button className="skip-btn" onClick={onSkip}>
            Skip tour
          </button>
        </div>
      </div>

      <style>{`
        .onboarding-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 10000;
          pointer-events: none;
        }

        .overlay-backdrop {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: all;
        }

        .spotlight-mask {
          position: absolute;
          top: 0;
          left: 0;
          pointer-events: none;
        }

        .spotlight-border {
          position: absolute;
          border: 3px solid #2563eb;
          border-radius: 8px;
          pointer-events: none;
          animation: spotlightPulse 2s ease-in-out infinite;
          box-shadow: 0 0 20px rgba(37, 99, 235, 0.5);
        }

        @keyframes spotlightPulse {
          0%, 100% {
            border-color: #2563eb;
            box-shadow: 0 0 20px rgba(37, 99, 235, 0.5);
          }
          50% {
            border-color: #3b82f6;
            box-shadow: 0 0 30px rgba(59, 130, 246, 0.8);
          }
        }

        .onboarding-card {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          background: white;
          border-radius: 16px;
          box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25);
          width: 90%;
          max-width: 480px;
          pointer-events: all;
          animation: cardSlideIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        @keyframes cardSlideIn {
          from {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.9);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px 16px;
          border-bottom: 1px solid #e5e7eb;
        }

        .step-info {
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1;
        }

        .step-counter {
          font-size: 0.875rem;
          color: #6b7280;
          font-weight: 600;
        }

        .progress-bar {
          width: 100%;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #2563eb, #3b82f6);
          border-radius: 2px;
          transition: width 0.3s ease;
        }

        .close-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #9ca3af;
          font-size: 1.25rem;
          padding: 4px;
          border-radius: 4px;
          transition: all 0.2s ease;
        }

        .close-btn:hover {
          background: #f3f4f6;
          color: #6b7280;
        }

        .card-content {
          padding: 24px;
        }

        .step-title {
          margin: 0 0 12px 0;
          font-size: 1.5rem;
          font-weight: 700;
          color: #1f2937;
        }

        .step-description {
          margin: 0 0 20px 0;
          color: #6b7280;
          line-height: 1.6;
          font-size: 1rem;
        }

        .step-content {
          margin-top: 20px;
        }

        .welcome-content .feature-highlights {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .highlight {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .highlight-icon {
          font-size: 1.25rem;
        }

        .formula-preview .formula-box {
          background: #f1f5f9;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 16px;
          text-align: center;
          margin-bottom: 12px;
        }

        .formula-preview code {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 1.125rem;
          font-weight: 600;
          color: #1e40af;
        }

        .formula-explanation {
          font-size: 0.875rem;
          color: #64748b;
          text-align: center;
        }

        .card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px;
          background: #f8fafc;
          border-radius: 0 0 16px 16px;
        }

        .step-dots {
          display: flex;
          gap: 8px;
        }

        .step-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          border: none;
          background: #d1d5db;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .step-dot.active {
          background: #2563eb;
          transform: scale(1.2);
        }

        .step-dot.completed {
          background: #10b981;
        }

        .step-dot:hover {
          transform: scale(1.1);
        }

        .nav-buttons {
          display: flex;
          gap: 12px;
        }

        .nav-btn {
          padding: 10px 20px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 0.9375rem;
          cursor: pointer;
          transition: all 0.2s ease;
          border: none;
        }

        .nav-btn.primary {
          background: #2563eb;
          color: white;
        }

        .nav-btn.primary:hover {
          background: #1d4ed8;
          transform: translateY(-1px);
        }

        .nav-btn.secondary {
          background: white;
          color: #6b7280;
          border: 1px solid #d1d5db;
        }

        .nav-btn.secondary:hover {
          background: #f9fafb;
          border-color: #9ca3af;
        }

        .skip-option {
          position: absolute;
          bottom: -40px;
          right: 24px;
        }

        .skip-btn {
          background: none;
          border: none;
          color: #9ca3af;
          font-size: 0.875rem;
          cursor: pointer;
          transition: color 0.2s ease;
        }

        .skip-btn:hover {
          color: #6b7280;
        }

        /* Mobile responsive */
        @media (max-width: 640px) {
          .onboarding-card {
            width: 95%;
            max-width: none;
            margin: 20px;
            position: fixed;
            top: auto;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
          }

          .card-header {
            padding: 16px 20px 12px;
          }

          .card-content {
            padding: 20px;
          }

          .step-title {
            font-size: 1.25rem;
          }

          .card-footer {
            flex-direction: column;
            gap: 16px;
            align-items: stretch;
          }

          .nav-buttons {
            justify-content: space-between;
          }

          .welcome-content .feature-highlights {
            gap: 8px;
          }

          .highlight {
            padding: 10px 12px;
          }
        }
      `}</style>
    </div>
  );
};

export default OnboardingOverlay;