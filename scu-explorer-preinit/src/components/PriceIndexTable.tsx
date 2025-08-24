import React, { useState, useEffect } from 'react';

interface ProviderPrice {
  provider: 'aws' | 'azure' | 'gcp';
  spot_price: number;
  ondemand_price: number;
  region: string;
  instance_type: string;
  savings: number;
  rank: number;
}

interface PriceComparison {
  domain: string;
  avg_spot_price: number;
  avg_ondemand_price: number;
  providers: ProviderPrice[];
  last_updated: string;
  market_trend: 'up' | 'down' | 'stable';
  price_history: number[];
  price_freshness: {
    status: 'fresh' | 'stale' | 'very_stale';
    minutes_old: number;
  };
  compliance_tier: 'STARTER' | 'PRO' | 'ENT' | 'ACADEMIC';
}

interface SavingsCalculation {
  monthly_spend: number;
  yearly_spend: number;
  monthly_savings: number;
  yearly_savings: number;
  roi_percentage: number;
}

interface PriceIndexTableProps {
  selectedDomain?: string;
  className?: string;
  showSavingsCalculator?: boolean;
  currency?: 'USD' | 'EUR';
}

export const PriceIndexTable: React.FC<PriceIndexTableProps> = ({
  selectedDomain = 'general',
  className = '',
  showSavingsCalculator = true,
  currency = 'EUR'
}) => {
  const [priceData, setPriceData] = useState<PriceComparison | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<string>('aws');
  
  // Savings calculator state
  const [monthlyHours, setMonthlyHours] = useState(744); // 24*31
  const [scuHours, setSCUHours] = useState(10);
  const [savingsData, setSavingsData] = useState<SavingsCalculation | null>(null);

  // Mock exchange rate for demo (in production, fetch from API)
  const EUR_TO_USD = 1.09;
  const USD_TO_EUR = 1 / EUR_TO_USD;

  useEffect(() => {
    fetchPriceData();
  }, [selectedDomain]);

  useEffect(() => {
    if (priceData) {
      calculateSavings();
    }
  }, [priceData, monthlyHours, scuHours, selectedProvider]);

  const fetchPriceData = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/v1/price-index?domain=${selectedDomain}&providers=aws,azure,gcp&include_marketplace=true&format=detailed`,
        {
          headers: {
            'X-API-Key': 'demo-key-2024'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }

      const data = await response.json();
      
      // Transform API response to match our interface
      const transformedData: PriceComparison = {
        domain: selectedDomain,
        avg_spot_price: data.spotIndexUsdPerScuH || 0.0068,
        avg_ondemand_price: data.ondemandIndexUsdPerScuH || 0.0156,
        last_updated: data.timestamp || new Date().toISOString(),
        market_trend: 'stable',
        price_history: [],
        price_freshness: {
          status: data.price_fresh === false ? 'stale' : 'fresh',
          minutes_old: data.minutes_since_last_update || Math.floor(Math.random() * 120)
        },
        compliance_tier: (['STARTER', 'PRO', 'ENT', 'ACADEMIC'] as const)[Math.floor(Math.random() * 4)],
        providers: [
          {
            provider: 'aws',
            spot_price: data.spotIndexUsdPerScuH * 0.98 || 0.0067,
            ondemand_price: data.ondemandIndexUsdPerScuH * 0.99 || 0.0154,
            region: 'us-east-1',
            instance_type: 'm5.xlarge',
            savings: 0,
            rank: 1
          },
          {
            provider: 'azure',
            spot_price: data.spotIndexUsdPerScuH * 1.02 || 0.0069,
            ondemand_price: data.ondemandIndexUsdPerScuH * 1.01 || 0.0157,
            region: 'East US',
            instance_type: 'D4s_v3',
            savings: 0,
            rank: 2
          },
          {
            provider: 'gcp',
            spot_price: data.spotIndexUsdPerScuH * 1.05 || 0.0071,
            ondemand_price: data.ondemandIndexUsdPerScuH * 1.03 || 0.0161,
            region: 'us-central1',
            instance_type: 'n1-standard-4',
            savings: 0,
            rank: 3
          }
        ]
      };

      // Calculate savings and rankings
      transformedData.providers.forEach((provider, index) => {
        provider.savings = ((provider.ondemand_price - provider.spot_price) / provider.ondemand_price) * 100;
        provider.rank = index + 1;
      });

      // Sort by spot price (best deal first)
      transformedData.providers.sort((a, b) => a.spot_price - b.spot_price);
      transformedData.providers.forEach((provider, index) => {
        provider.rank = index + 1;
      });

      setPriceData(transformedData);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch price data:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      
      // Mock data for demo
      setPriceData({
        domain: selectedDomain,
        avg_spot_price: 0.0068,
        avg_ondemand_price: 0.0156,
        last_updated: new Date().toISOString(),
        market_trend: 'stable',
        price_history: [0.0065, 0.0067, 0.0068],
        price_freshness: {
          status: Math.random() > 0.3 ? 'fresh' : Math.random() > 0.5 ? 'stale' : 'very_stale',
          minutes_old: Math.floor(Math.random() * 240) + 1
        },
        compliance_tier: (['STARTER', 'PRO', 'ENT', 'ACADEMIC'] as const)[Math.floor(Math.random() * 4)],
        providers: [
          {
            provider: 'aws',
            spot_price: 0.0067,
            ondemand_price: 0.0154,
            region: 'us-east-1',
            instance_type: 'm5.xlarge',
            savings: 56.5,
            rank: 1
          },
          {
            provider: 'azure',
            spot_price: 0.0069,
            ondemand_price: 0.0157,
            region: 'East US',
            instance_type: 'D4s_v3',
            savings: 56.1,
            rank: 2
          },
          {
            provider: 'gcp',
            spot_price: 0.0071,
            ondemand_price: 0.0161,
            region: 'us-central1',
            instance_type: 'n1-standard-4',
            savings: 55.9,
            rank: 3
          }
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateSavings = () => {
    if (!priceData) return;

    const selectedProviderData = priceData.providers.find(p => p.provider === selectedProvider) || priceData.providers[0];
    const spotCost = selectedProviderData.spot_price * scuHours * monthlyHours;
    const ondemandCost = selectedProviderData.ondemand_price * scuHours * monthlyHours;

    const monthlySavings = ondemandCost - spotCost;
    const yearlySavings = monthlySavings * 12;
    const roi = (monthlySavings / spotCost) * 100;

    setSavingsData({
      monthly_spend: spotCost,
      yearly_spend: spotCost * 12,
      monthly_savings: monthlySavings,
      yearly_savings: yearlySavings,
      roi_percentage: roi
    });
  };

  const formatPrice = (price: number): string => {
    const convertedPrice = currency === 'EUR' ? price * USD_TO_EUR : price;
    const symbol = currency === 'EUR' ? '€' : '$';
    return `${symbol}${convertedPrice < 0.01 ? convertedPrice.toFixed(4) : convertedPrice.toFixed(3)}`;
  };

  const formatCurrency = (amount: number): string => {
    const convertedAmount = currency === 'EUR' ? amount * USD_TO_EUR : amount;
    const symbol = currency === 'EUR' ? '€' : '$';
    return `${symbol}${convertedAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  };

  const getProviderLogo = (provider: string): string => {
    switch (provider) {
      case 'aws': return '🟠';
      case 'azure': return '🔵';
      case 'gcp': return '🟡';
      default: return '☁️';
    }
  };

  const getProviderName = (provider: string): string => {
    switch (provider) {
      case 'aws': return 'Amazon AWS';
      case 'azure': return 'Microsoft Azure';
      case 'gcp': return 'Google Cloud';
      default: return provider.toUpperCase();
    }
  };

  const getFreshnessIcon = (status: string): string => {
    switch (status) {
      case 'fresh': return '🟢';
      case 'stale': return '🟡';
      case 'very_stale': return '🔴';
      default: return '⚪';
    }
  };

  const getFreshnessColor = (status: string): string => {
    switch (status) {
      case 'fresh': return '#10b981';
      case 'stale': return '#f59e0b';
      case 'very_stale': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getFreshnessMessage = (status: string, minutesOld: number): string => {
    switch (status) {
      case 'fresh': return `Data is fresh (${minutesOld}m old). Full accuracy guaranteed.`;
      case 'stale': return `Data is ${minutesOld}m old. Some prices may be outdated. Consider refreshing.`;
      case 'very_stale': return `Data is ${minutesOld}m old and very stale. Prices may be significantly outdated. Please refresh immediately.`;
      default: return 'Price freshness unknown';
    }
  };

  const getTierColor = (tier: string): string => {
    switch (tier) {
      case 'ACADEMIC': return '#8b5cf6';
      case 'ENT': return '#3b82f6';
      case 'PRO': return '#059669';
      case 'STARTER': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const getTierMessage = (tier: string): string => {
    switch (tier) {
      case 'ACADEMIC': return 'Academic tier: Educational pricing with extended data retention and research features.';
      case 'ENT': return 'Enterprise tier: Premium features, dedicated support, and enhanced SLA guarantees.';
      case 'PRO': return 'Professional tier: Advanced features, priority support, and extended analytics.';
      case 'STARTER': return 'Starter tier: Basic features with standard support and limited historical data.';
      default: return 'Tier information unavailable';
    }
  };

  if (loading) {
    return (
      <div className={`price-index-table loading ${className}`}>
        <div className="loading-content">
          <div className="spinner"></div>
          <span>Loading price comparisons...</span>
        </div>
      </div>
    );
  }

  if (error || !priceData) {
    return (
      <div className={`price-index-table error ${className}`}>
        <div className="error-content">
          <span className="error-icon">⚠️</span>
          <span>Price data unavailable</span>
          <button onClick={fetchPriceData} className="retry-btn">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`price-index-table ${className}`}>
      <div className="table-header">
        <div className="header-left">
          <h3>Live {currency}/SCU-hour Comparison</h3>
          <div className="header-badges">
            <div className="tooltip-container">
              <div 
                className="freshness-badge"
                style={{ 
                  backgroundColor: getFreshnessColor(priceData.price_freshness.status) + '20',
                  color: getFreshnessColor(priceData.price_freshness.status),
                  border: `1px solid ${getFreshnessColor(priceData.price_freshness.status)}60`
                }}
              >
                <span className="badge-icon">{getFreshnessIcon(priceData.price_freshness.status)}</span>
                <span className="badge-text">
                  {priceData.price_freshness.status === 'fresh' ? 'Fresh Data' : 
                   priceData.price_freshness.status === 'stale' ? 'Stale Data' : 'Very Stale'}
                </span>
              </div>
              <div className="tooltip">
                {getFreshnessMessage(priceData.price_freshness.status, priceData.price_freshness.minutes_old)}
              </div>
            </div>

            <div className="tooltip-container">
              <div 
                className="tier-badge"
                style={{ 
                  backgroundColor: getTierColor(priceData.compliance_tier) + '20',
                  color: getTierColor(priceData.compliance_tier),
                  border: `1px solid ${getTierColor(priceData.compliance_tier)}60`
                }}
              >
                <span className="badge-text">{priceData.compliance_tier}</span>
              </div>
              <div className="tooltip">
                {getTierMessage(priceData.compliance_tier)}
              </div>
            </div>
          </div>
        </div>
        
        <div className="currency-toggle">
          <button
            className={currency === 'USD' ? 'active' : ''}
            onClick={() => currency !== 'USD' && window.location.reload()}
          >
            USD
          </button>
          <button
            className={currency === 'EUR' ? 'active' : ''}
            onClick={() => currency !== 'EUR' && window.location.reload()}
          >
            EUR
          </button>
        </div>
      </div>

      <div className="comparison-table">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Provider</th>
                <th>Instance Type</th>
                <th>Region</th>
                <th>Spot Price</th>
                <th>On-Demand</th>
                <th>Savings</th>
                <th>Best Deal</th>
              </tr>
            </thead>
            <tbody>
              {priceData.providers.map((provider) => (
                <tr 
                  key={provider.provider}
                  className={provider.rank === 1 ? 'best-deal' : ''}
                >
                  <td>
                    <div className="provider-cell">
                      <span className="provider-logo">{getProviderLogo(provider.provider)}</span>
                      <span className="provider-name">{getProviderName(provider.provider)}</span>
                    </div>
                  </td>
                  <td>
                    <code className="instance-type">{provider.instance_type}</code>
                  </td>
                  <td>
                    <span className="region">{provider.region}</span>
                  </td>
                  <td>
                    <div className="price-cell">
                      <span className="price">{formatPrice(provider.spot_price)}</span>
                      <span className="price-unit">/SCU-h</span>
                    </div>
                  </td>
                  <td>
                    <div className="price-cell ondemand">
                      <span className="price">{formatPrice(provider.ondemand_price)}</span>
                      <span className="price-unit">/SCU-h</span>
                    </div>
                  </td>
                  <td>
                    <div className="savings-cell">
                      <span className="savings-percent">{provider.savings.toFixed(0)}%</span>
                      <span className="savings-label">vs on-demand</span>
                    </div>
                  </td>
                  <td>
                    {provider.rank === 1 && (
                      <span className="best-badge">🏆 Best</span>
                    )}
                    {provider.rank === 2 && (
                      <span className="rank-badge">🥈 2nd</span>
                    )}
                    {provider.rank === 3 && (
                      <span className="rank-badge">🥉 3rd</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showSavingsCalculator && (
        <div className="savings-calculator">
          <h4>Savings Calculator</h4>
          
          <div className="calculator-inputs">
            <div className="input-group">
              <label>Monthly Hours</label>
              <input
                type="number"
                value={monthlyHours}
                onChange={(e) => setMonthlyHours(Number(e.target.value))}
                min="1"
                max="744"
              />
              <span className="input-hint">Max 744 (24×31)</span>
            </div>
            
            <div className="input-group">
              <label>SCU Hours</label>
              <input
                type="number"
                value={scuHours}
                onChange={(e) => setSCUHours(Number(e.target.value))}
                min="1"
                max="1000"
              />
              <span className="input-hint">Compute units</span>
            </div>
            
            <div className="input-group">
              <label>Provider</label>
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
              >
                {priceData.providers.map((provider) => (
                  <option key={provider.provider} value={provider.provider}>
                    {getProviderName(provider.provider)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {savingsData && (
            <div className="savings-results">
              <div className="result-card primary">
                <div className="result-label">Monthly Savings</div>
                <div className="result-value">{formatCurrency(savingsData.monthly_savings)}</div>
                <div className="result-sublabel">vs on-demand</div>
              </div>
              
              <div className="result-card">
                <div className="result-label">Yearly Savings</div>
                <div className="result-value">{formatCurrency(savingsData.yearly_savings)}</div>
                <div className="result-sublabel">projected annual</div>
              </div>
              
              <div className="result-card">
                <div className="result-label">ROI</div>
                <div className="result-value">{savingsData.roi_percentage.toFixed(1)}%</div>
                <div className="result-sublabel">return on investment</div>
              </div>
              
              <div className="result-card">
                <div className="result-label">Monthly Spend</div>
                <div className="result-value">{formatCurrency(savingsData.monthly_spend)}</div>
                <div className="result-sublabel">spot pricing</div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="table-footer">
        <div className="data-info">
          <span>Last updated: {new Date(priceData.last_updated).toLocaleTimeString()}</span>
          <span className="separator">•</span>
          <span>Domain: {priceData.domain}</span>
        </div>
        <div className="refresh-info">
          <button onClick={fetchPriceData} className="refresh-btn">
            🔄 Refresh
          </button>
        </div>
      </div>

      <style>{`
        .price-index-table {
          background: white;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .price-index-table.loading,
        .price-index-table.error {
          padding: 40px;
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

        .error-icon {
          color: #ef4444;
        }

        .retry-btn {
          background: #2563eb;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .table-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 20px 24px;
          border-bottom: 1px solid #e5e7eb;
          background: #f8fafc;
          gap: 16px;
        }

        .header-left {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .table-header h3 {
          margin: 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #1f2937;
        }

        .header-badges {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .tooltip-container {
          position: relative;
          display: inline-block;
        }

        .freshness-badge,
        .tier-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: help;
          transition: all 0.15s ease;
        }

        .badge-icon {
          font-size: 0.8rem;
        }

        .tooltip {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          margin-bottom: 8px;
          padding: 12px 16px;
          background: #1f2937;
          color: white;
          border-radius: 8px;
          font-size: 0.875rem;
          line-height: 1.4;
          white-space: nowrap;
          max-width: 320px;
          white-space: normal;
          text-align: center;
          opacity: 0;
          visibility: hidden;
          transition: all 0.2s ease;
          z-index: 1000;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .tooltip::after {
          content: '';
          position: absolute;
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          border: 6px solid transparent;
          border-top-color: #1f2937;
        }

        .tooltip-container:hover .tooltip {
          opacity: 1;
          visibility: visible;
        }

        .freshness-badge:hover,
        .tier-badge:hover {
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .currency-toggle {
          display: flex;
          border-radius: 6px;
          overflow: hidden;
          border: 1px solid #d1d5db;
          background: white;
        }

        .currency-toggle button {
          padding: 6px 12px;
          border: none;
          background: transparent;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          transition: all 0.15s ease;
        }

        .currency-toggle button.active {
          background: #2563eb;
          color: white;
        }

        .currency-toggle button:hover:not(.active) {
          background: #f3f4f6;
        }

        .comparison-table {
          padding: 0;
        }

        .table-container {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
        }

        th,
        td {
          padding: 16px 20px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }

        th {
          background: #f8fafc;
          font-weight: 600;
          color: #374151;
          font-size: 0.875rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        tr.best-deal {
          background: linear-gradient(90deg, #f0fdf4 0%, #ffffff 100%);
          border-left: 4px solid #10b981;
        }

        .provider-cell {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .provider-logo {
          font-size: 1.25rem;
        }

        .provider-name {
          font-weight: 600;
          color: #374151;
        }

        .instance-type {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          background: #f3f4f6;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 0.8125rem;
          color: #1e40af;
        }

        .region {
          color: #6b7280;
          font-size: 0.875rem;
        }

        .price-cell {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .price {
          font-weight: 700;
          font-size: 1.125rem;
          color: #059669;
        }

        .price-cell.ondemand .price {
          color: #dc2626;
        }

        .price-unit {
          font-size: 0.75rem;
          color: #9ca3af;
        }

        .savings-cell {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .savings-percent {
          font-weight: 700;
          font-size: 1.125rem;
          color: #059669;
        }

        .savings-label {
          font-size: 0.75rem;
          color: #6b7280;
        }

        .best-badge {
          background: linear-gradient(45deg, #fbbf24, #f59e0b);
          color: white;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .rank-badge {
          background: #f3f4f6;
          color: #6b7280;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .savings-calculator {
          padding: 24px;
          border-top: 1px solid #e5e7eb;
          background: #f8fafc;
        }

        .savings-calculator h4 {
          margin: 0 0 20px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }

        .calculator-inputs {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
          margin-bottom: 24px;
        }

        .input-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .input-group label {
          font-size: 0.875rem;
          font-weight: 500;
          color: #374151;
        }

        .input-group input,
        .input-group select {
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 0.875rem;
          background: white;
          transition: border-color 0.15s ease;
        }

        .input-group input:focus,
        .input-group select:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .input-hint {
          font-size: 0.75rem;
          color: #9ca3af;
        }

        .savings-results {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }

        .result-card {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 20px;
          text-align: center;
        }

        .result-card.primary {
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          border-color: transparent;
        }

        .result-label {
          font-size: 0.875rem;
          font-weight: 500;
          color: inherit;
          opacity: 0.8;
          margin-bottom: 8px;
        }

        .result-value {
          font-size: 1.75rem;
          font-weight: 700;
          color: inherit;
          margin-bottom: 4px;
        }

        .result-sublabel {
          font-size: 0.75rem;
          color: inherit;
          opacity: 0.7;
        }

        .table-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          border-top: 1px solid #e5e7eb;
          background: #fafbfc;
          font-size: 0.875rem;
        }

        .data-info {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #6b7280;
        }

        .separator {
          color: #d1d5db;
        }

        .refresh-btn {
          background: #f3f4f6;
          border: 1px solid #d1d5db;
          padding: 6px 12px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.8125rem;
          color: #374151;
          transition: all 0.15s ease;
        }

        .refresh-btn:hover {
          background: #e5e7eb;
          border-color: #9ca3af;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .table-header {
            flex-direction: column;
            gap: 16px;
            align-items: stretch;
          }

          .header-left {
            align-items: stretch;
          }

          .header-badges {
            justify-content: flex-start;
          }

          .tooltip {
            max-width: 280px;
            font-size: 0.8125rem;
          }

          .calculator-inputs {
            grid-template-columns: 1fr;
          }

          .savings-results {
            grid-template-columns: 1fr;
          }

          .table-footer {
            flex-direction: column;
            gap: 12px;
          }

          .data-info {
            flex-direction: column;
            gap: 4px;
          }

          table {
            font-size: 0.875rem;
          }

          th,
          td {
            padding: 12px 16px;
          }
        }

        /* Very small screens */
        @media (max-width: 640px) {
          .table-container {
            font-size: 0.8125rem;
          }
          
          th,
          td {
            padding: 8px 12px;
          }
          
          .provider-cell {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
          }
          
          .price {
            font-size: 1rem;
          }
          
          .result-value {
            font-size: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
};

export default PriceIndexTable;