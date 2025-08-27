import React, { useState, Suspense, lazy } from 'react';
import { Provider } from 'react-redux';
import { LinearProgress } from '@mui/material';
import { store } from './store';
import { DomainProvider } from './context/DomainContext';
import { ExchangeSimProvider } from './contexts/ExchangeSimContext';
import ResourceSliders from './components/ResourceSliders';
import ScuDisplay from './components/ScuDisplay';
import SCUBreakdownDisplay from './components/SCUBreakdownDisplay';
import WorkloadParameterInputs from './components/WorkloadParameterInputs';
import InstanceComparisonTable from './components/InstanceComparisonTable';
import SCUPriceTicker from './components/SCUPriceTicker';
import DomainSelect from './components/DomainSelect';
import SFPanel from './components/SFPanel';
import { DataProvenanceCard } from './components/DataProvenanceCard';
import ProvenanceCard from './components/ProvenanceCard';
import { PriceIndexTable } from './components/PriceIndexTable';
import SystemHealth from './pages/SystemHealth';
import OnboardingOverlay from './components/OnboardingOverlay';
import WhySCUHero from './components/WhySCUHero';
import BusinessValueDemo from './components/BusinessValueDemo';
import { useScalingFactorForDomain } from './hooks/useScalingFactor';
import { useDomain } from './context/DomainContext';
import ExecutionFeedbackTab from './components/ExecutionFeedbackTab';
import CalibrationMonitor from './components/CalibrationMonitor';
import ErrorBreadcrumbs from './components/ErrorBreadcrumbs';
import IntentClassifierInput from './components/IntentClassifierInput';
import { useFeatureFlags } from './hooks/useFeatureFlags';
import { useFeatureFlag } from './hooks/useFeatureFlag';
import './App.css';

// Lazy load v1.1 components
const SCUExplorerV11 = lazy(() => import('./pages/SCUExplorerV11'));
const ExchangeSimulator = lazy(() => import('./pages/ExchangeSimulator'));

interface ResourceRequirements {
  vcpu: number;
  memory: number;
  workloadType?: string;
  runtime_hours?: number;
  gpu_count?: number;
  gpu_type?: string;
  node_count?: number;
  tolerance?: number;
  storage_gb?: number;
  network_bandwidth?: number;
}

interface WorkloadParameters {
  runtime_hours: number;
  gpu_count: number;
  gpu_type: string;
  node_count: number;
  tolerance: number;
  storage_gb: number;
  network_bandwidth: number;
}

type TabType = 'calculator' | 'scaling-factor' | 'comparison' | 'pricing' | 'health' | 'feedback' | 'calibration' | 'provenance' | 'price-index' | 'v11-explorer' | 'exchange-sim';

const AppContent: React.FC = () => {
  const [requirements, setRequirements] = useState<ResourceRequirements>({
    vcpu: 4,
    memory: 16,
    workloadType: 'general',
    runtime_hours: 1,
    gpu_count: 0,
    gpu_type: 'none',
    node_count: 1,
    tolerance: 0.1,
    storage_gb: 100,
    network_bandwidth: 1000
  });
  const [activeTab, setActiveTab] = useState<TabType>('calculator');
  const [viewMode, setViewMode] = useState<'simple' | 'advanced'>('simple');
  const [showOnboarding, setShowOnboarding] = useState(() => {
    // Show onboarding for first-time users
    const hasSeenOnboarding = localStorage.getItem('scu-explorer-onboarding-completed');
    return !hasSeenOnboarding;
  });
  const { domain } = useDomain();
  const { params, loading, error } = useScalingFactorForDomain(domain);
  
  // Feature flags
  const flags = useFeatureFlags();
  const provenanceEnabled = useFeatureFlag('SCU_RANKING_V1');
  const calibrationEnabled = useFeatureFlag('CALIBRATION_MONITOR');
  const errorBreadcrumbsEnabled = useFeatureFlag('ERROR_BREADCRUMBS');
  const intentClassifierEnabled = useFeatureFlag('INTENT_CLASSIFIER');
  const executionFeedbackEnabled = useFeatureFlag('EXECUTION_FEEDBACK');
  const calibrationTabEnabled = useFeatureFlag('CALIBRATION_TAB');
  const provenanceTabEnabled = useFeatureFlag('PROVENANCE_TAB');
  const priceIndexTabEnabled = useFeatureFlag('PRICE_INDEX_TAB');

  const handleRequirementsChange = (newReqs: ResourceRequirements) => {
    setRequirements(newReqs);
  };

  const handleWorkloadParametersChange = (newParams: WorkloadParameters) => {
    // Merge workload parameters into requirements
    setRequirements(prev => ({ ...prev, ...newParams }));
  };

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    localStorage.setItem('scu-explorer-onboarding-completed', 'true');
  };

  const handleOnboardingSkip = () => {
    setShowOnboarding(false);
    localStorage.setItem('scu-explorer-onboarding-completed', 'true');
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>SCU Explorer</h1>
        <p>Interactive Standard Compute Unit Calculator</p>
      </header>
      
      {/* Show hero section only when first loading the app */}
      {activeTab === 'calculator' && (
        <WhySCUHero />
      )}
      
      <nav className="app-nav">
        <button
          className={`nav-tab ${activeTab === 'calculator' ? 'active' : ''}`}
          onClick={() => setActiveTab('calculator')}
        >
          Calculator
        </button>
        {flags.SCU_V1_1 && (
          <button
            className={`nav-tab ${activeTab === 'v11-explorer' ? 'active' : ''}`}
            onClick={() => setActiveTab('v11-explorer')}
          >
            SCU v1.1 🚀
          </button>
        )}
        <button
          className={`nav-tab ${activeTab === 'scaling-factor' ? 'active' : ''}`}
          onClick={() => setActiveTab('scaling-factor')}
        >
          Scaling Analysis
        </button>
        <button
          className={`nav-tab ${activeTab === 'comparison' ? 'active' : ''}`}
          onClick={() => setActiveTab('comparison')}
        >
          Instance Comparison
        </button>
        <button
          className={`nav-tab ${activeTab === 'pricing' ? 'active' : ''}`}
          onClick={() => setActiveTab('pricing')}
        >
          Live Pricing
        </button>
        <button
          className={`nav-tab ${activeTab === 'health' ? 'active' : ''}`}
          onClick={() => setActiveTab('health')}
        >
          System Health
        </button>
        {executionFeedbackEnabled.enabled && (
          <button
            className={`nav-tab ${activeTab === 'feedback' ? 'active' : ''}`}
            onClick={() => setActiveTab('feedback')}
          >
            Execution Feedback
          </button>
        )}
        {calibrationTabEnabled.enabled && (
          <button
            className={`nav-tab ${activeTab === 'calibration' ? 'active' : ''}`}
            onClick={() => setActiveTab('calibration')}
          >
            Calibration
          </button>
        )}
        {provenanceTabEnabled.enabled && (
          <button
            className={`nav-tab ${activeTab === 'provenance' ? 'active' : ''}`}
            onClick={() => setActiveTab('provenance')}
          >
            Provenance
          </button>
        )}
        {priceIndexTabEnabled.enabled && (
          <button
            className={`nav-tab ${activeTab === 'price-index' ? 'active' : ''}`}
            onClick={() => setActiveTab('price-index')}
          >
            Price Index
          </button>
        )}
        <button
          className={`nav-tab ${activeTab === 'exchange-sim' ? 'active' : ''}`}
          onClick={() => setActiveTab('exchange-sim')}
        >
          Exchange Sim 📈
        </button>
      </nav>
      
      <main className="app-main">
        <div className="domain-controls">
          {intentClassifierEnabled.enabled ? (
            <IntentClassifierInput />
          ) : (
            <DomainSelect />
          )}
          {activeTab === 'calculator' && (
            <div className="view-mode-toggle">
              <button
                className={`mode-btn ${viewMode === 'simple' ? 'active' : ''}`}
                onClick={() => setViewMode('simple')}
              >
                Simple View
              </button>
              <button
                className={`mode-btn ${viewMode === 'advanced' ? 'active' : ''}`}
                onClick={() => setViewMode('advanced')}
              >
                Advanced View
              </button>
            </div>
          )}
        </div>
        
        {activeTab === 'calculator' && (
          <div className="calculator-layout">
            <div className="input-section">
              {errorBreadcrumbsEnabled.enabled && (
                <ErrorBreadcrumbs className="error-breadcrumbs-inline" maxErrors={3} showOnlyRecent={true} />
              )}
              <ResourceSliders
                onRequirementsChange={handleRequirementsChange}
                requirements={requirements}
              />
              {viewMode === 'advanced' && (
                <WorkloadParameterInputs
                  onParametersChange={handleWorkloadParametersChange}
                />
              )}
            </div>
            
            <div className="output-section">
              {viewMode === 'simple' ? (
                <ScuDisplay />
              ) : (
                <SCUBreakdownDisplay />
              )}
              {provenanceEnabled.enabled && viewMode === 'advanced' && (
                <div className="provenance-section">
                  <ProvenanceCard 
                    compact={true} 
                    showTrustBadges={false}
                    onHashCopy={(hash) => console.log('Hash copied:', hash)}
                  />
                </div>
              )}
            </div>
          </div>
        )}
        
        {activeTab === 'scaling-factor' && (
          <div className="scaling-analysis">
            {loading && <div className="loading">Loading scaling parameters...</div>}
            {error && <div className="error">Error: {error}</div>}
            {params && !loading && (
              <div className="scaling-content">
                <SFPanel 
                  params={params} 
                  workloadType={domain}
                  topology="fat-tree"
                />
                {calibrationEnabled.enabled && (
                  <div className="calibration-section">
                    <CalibrationMonitor 
                      autoRefresh={true}
                      refreshInterval={30000}
                      onCoefficientUpdate={(workloadType, newValue) => {
                        console.log('Coefficient updated:', workloadType, newValue);
                      }}
                      onCalibrationTrigger={(triggerType) => {
                        console.log('Calibration triggered:', triggerType);
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        
        {activeTab === 'comparison' && (
          <div className="comparison-view">
            <InstanceComparisonTable
              workloadType={domain}
              targetSpecs={{
                vcpu: requirements.vcpu,
                memory: requirements.memory,
                gpu_count: requirements.gpu_count || 0
              }}
            />
          </div>
        )}
        
        {activeTab === 'pricing' && (
          <div className="pricing-view">
            <div className="pricing-layout">
              <div className="pricing-main">
                <SCUPriceTicker
                  selectedDomain={domain}
                  compact={false}
                />
                <PriceIndexTable
                  selectedDomain={domain}
                  showSavingsCalculator={true}
                  currency="EUR"
                />
                <BusinessValueDemo />
              </div>
              <div className="pricing-sidebar">
                <DataProvenanceCard compact={false} />
                <ProvenanceCard 
                  compact={false} 
                  showTrustBadges={true}
                  onHashCopy={(hash) => console.log('Hash copied:', hash)}
                />
              </div>
            </div>
          </div>
        )}
        
        {activeTab === 'health' && (
          <div className="health-view">
            <SystemHealth />
          </div>
        )}
        
        {activeTab === 'feedback' && executionFeedbackEnabled.enabled && (
          <ExecutionFeedbackTab />
        )}
        
        {activeTab === 'feedback' && !executionFeedbackEnabled.enabled && (
          <div className="feature-disabled">
            <div className="disabled-message">
              <h3>Execution Feedback Disabled</h3>
              <p>The execution feedback feature is currently disabled. Enable the feature flag to access detailed execution metrics and feedback.</p>
              <button onClick={executionFeedbackEnabled.toggle} className="enable-feature-btn">
                Enable Execution Feedback
              </button>
            </div>
          </div>
        )}

        {activeTab === 'v11-explorer' && flags.SCU_V1_1 && (
          <Suspense fallback={<LinearProgress />}>
            <SCUExplorerV11 />
          </Suspense>
        )}

        {activeTab === 'v11-explorer' && !flags.SCU_V1_1 && (
          <div className="feature-disabled">
            <div className="disabled-message">
              <h3>SCU v1.1 Explorer Disabled</h3>
              <p>The SCU v1.1 feature is currently disabled. Enable the SCU_V1_1 feature flag to access granular component attribution and enhanced controls.</p>
              <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                <p><strong>v1.1 Features Include:</strong></p>
                <ul>
                  <li>14-component granular attribution</li>
                  <li>MIG profile support for GPU slicing</li>
                  <li>Precision controls (FP32, FP16, BF16, etc.)</li>
                  <li>Architecture toggles (x86-64 vs ARM64)</li>
                  <li>Advanced GPU and storage configuration</li>
                  <li>Interactive component breakdown visualization</li>
                </ul>
              </div>
            </div>
          </div>
        )}
        
        {activeTab === 'calibration' && calibrationTabEnabled.enabled && (
          <div className="calibration-tab-view">
            <CalibrationMonitor 
              autoRefresh={true}
              refreshInterval={30000}
              onCoefficientUpdate={(workloadType, newValue) => {
                console.log('Coefficient updated:', workloadType, newValue);
              }}
              onCalibrationTrigger={(triggerType) => {
                console.log('Calibration triggered:', triggerType);
              }}
            />
          </div>
        )}
        
        {activeTab === 'calibration' && !calibrationTabEnabled.enabled && (
          <div className="feature-disabled">
            <div className="disabled-message">
              <h3>Calibration Tab Disabled</h3>
              <p>The dedicated calibration tab is currently disabled. Enable the feature flag to access calibration management tools.</p>
              <button onClick={calibrationTabEnabled.toggle} className="enable-feature-btn">
                Enable Calibration Tab
              </button>
            </div>
          </div>
        )}
        
        {activeTab === 'provenance' && provenanceTabEnabled.enabled && (
          <div className="provenance-tab-view">
            <div className="provenance-grid">
              <div className="provenance-main">
                <ProvenanceCard 
                  compact={false} 
                  showTrustBadges={true}
                  onHashCopy={(hash) => console.log('Hash copied:', hash)}
                />
              </div>
              <div className="provenance-sidebar">
                <DataProvenanceCard compact={true} />
              </div>
            </div>
          </div>
        )}
        
        {activeTab === 'provenance' && !provenanceTabEnabled.enabled && (
          <div className="feature-disabled">
            <div className="disabled-message">
              <h3>Provenance Tab Disabled</h3>
              <p>The dedicated provenance tab is currently disabled. Enable the feature flag to access data lineage tracking.</p>
              <button onClick={provenanceTabEnabled.toggle} className="enable-feature-btn">
                Enable Provenance Tab
              </button>
            </div>
          </div>
        )}
        
        {activeTab === 'price-index' && priceIndexTabEnabled.enabled && (
          <div className="price-index-tab-view">
            <PriceIndexTable
              selectedDomain={domain}
              showSavingsCalculator={true}
              currency="EUR"
            />
            <SCUPriceTicker
              selectedDomain={domain}
              compact={false}
            />
          </div>
        )}
        
        {activeTab === 'price-index' && !priceIndexTabEnabled.enabled && (
          <div className="feature-disabled">
            <div className="disabled-message">
              <h3>Price Index Tab Disabled</h3>
              <p>The dedicated price index tab is currently disabled. Enable the feature flag to access market data analysis tools.</p>
              <button onClick={priceIndexTabEnabled.toggle} className="enable-feature-btn">
                Enable Price Index Tab
              </button>
            </div>
          </div>
        )}

        {activeTab === 'exchange-sim' && (
          <div className="exchange-sim-view">
            <Suspense fallback={<LinearProgress />}>
              <ExchangeSimulator />
            </Suspense>
          </div>
        )}
      </main>
      
      {/* Onboarding Overlay */}
      <OnboardingOverlay
        isVisible={showOnboarding}
        onComplete={handleOnboardingComplete}
        onSkip={handleOnboardingSkip}
      />
      
      <style>{`
        .app-nav {
          display: flex;
          background: #f8f9fa;
          border-bottom: 1px solid #e5e7eb;
          padding: 0 20px;
          overflow-x: auto;
        }
        
        .nav-tab {
          background: none;
          border: none;
          padding: 12px 16px;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          border-bottom: 2px solid transparent;
          transition: all 0.15s ease;
          white-space: nowrap;
          min-width: fit-content;
        }
        
        .nav-tab:hover {
          color: #374151;
          background: #f3f4f6;
        }
        
        .nav-tab.active {
          color: #2563eb;
          border-bottom-color: #2563eb;
          background: white;
        }
        
        .domain-controls {
          background: white;
          padding: 20px;
          border-bottom: 1px solid #e5e7eb;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
        }
        
        .calculator-layout {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          padding: 20px;
        }
        
        .input-section {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .output-section {
          min-height: 400px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .provenance-section {
          margin-top: 20px;
        }
        
        .error-breadcrumbs-inline {
          margin-bottom: 16px;
        }
        
        .scaling-content {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .calibration-section {
          margin-top: 24px;
        }
        
        .feature-disabled {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          padding: 40px;
        }
        
        .disabled-message {
          text-align: center;
          max-width: 400px;
        }
        
        .disabled-message h3 {
          color: #374151;
          margin-bottom: 12px;
        }
        
        .disabled-message p {
          color: #6b7280;
          margin-bottom: 20px;
          line-height: 1.5;
        }
        
        .enable-feature-btn {
          background: #3b82f6;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        
        .enable-feature-btn:hover {
          background: #2563eb;
        }
        
        .view-mode-toggle {
          display: flex;
          border-radius: 8px;
          overflow: hidden;
          border: 1px solid #e5e7eb;
          background: #f9fafb;
        }
        
        .mode-btn {
          padding: 8px 16px;
          border: none;
          background: transparent;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          transition: all 0.15s ease;
        }
        
        .mode-btn:hover {
          background: #f3f4f6;
        }
        
        .mode-btn.active {
          background: #2563eb;
          color: white;
        }
        
        .scaling-analysis, .comparison-view {
          padding: 20px;
        }
        
        .pricing-view {
          padding: 20px;
          background: #f8fafc;
        }
        
        .pricing-layout {
          display: grid;
          grid-template-columns: 1fr 350px;
          gap: 24px;
          max-width: 1400px;
          margin: 0 auto;
        }
        
        .pricing-main {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .pricing-sidebar {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .health-view {
          padding: 0;
          background: #f8fafc;
        }
        
        .calibration-tab-view {
          padding: 20px;
          background: #f8fafc;
        }
        
        .provenance-tab-view {
          padding: 20px;
          background: #f8fafc;
        }
        
        .provenance-grid {
          display: grid;
          grid-template-columns: 1fr 350px;
          gap: 24px;
          max-width: 1400px;
          margin: 0 auto;
        }
        
        .provenance-main {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .provenance-sidebar {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .price-index-tab-view {
          padding: 20px;
          background: #f8fafc;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .exchange-sim-view {
          padding: 20px;
          background: #f8fafc;
        }
        
        .loading {
          text-align: center;
          padding: 40px;
          color: #6b7280;
        }
        
        .error {
          background: #fef2f2;
          color: #dc2626;
          padding: 12px;
          border-radius: 6px;
          margin: 20px;
          border: 1px solid #fecaca;
        }
        
        @media (max-width: 768px) {
          .calculator-layout {
            grid-template-columns: 1fr;
            gap: 16px;
          }
          
          .domain-controls {
            flex-direction: column;
            align-items: stretch;
          }
          
          .view-mode-toggle {
            align-self: stretch;
          }
          
          .app-nav {
            white-space: nowrap;
          }
          
          .nav-tab {
            min-width: fit-content;
          }
          
          .pricing-layout {
            grid-template-columns: 1fr;
            gap: 16px;
          }
          
          .pricing-sidebar {
            order: -1;
          }
          
          .provenance-grid {
            grid-template-columns: 1fr;
            gap: 16px;
          }
          
          .provenance-sidebar {
            order: -1;
          }
        }
      `}</style>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Provider store={store}>
      <DomainProvider>
        <ExchangeSimProvider>
          <AppContent />
        </ExchangeSimProvider>
      </DomainProvider>
    </Provider>
  );
};

export default App;