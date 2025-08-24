import React, { useState, useEffect, useRef } from 'react';

interface MarketData {
  utilization_rate: number;
  volatility: number;
  data_source: string;
}

interface PriceData {
  domain: string;
  spot_index: number;
  ondemand_index: number;
  last_updated: string;
  trend: 'up' | 'down' | 'stable';
  change_percent: number;
  market_data?: MarketData;
}

interface SCUPriceTickerProps {
  selectedDomain?: string;
  compact?: boolean;
  useMarketplaceData?: boolean;
}

const SCUPriceTicker: React.FC<SCUPriceTickerProps> = ({ 
  selectedDomain = 'general', 
  compact = false,
  useMarketplaceData = true
}) => {
  const [priceData, setPriceData] = useState<PriceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  const [marketplaceActive, setMarketplaceActive] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const domains = ['general', 'ml-training', 'hpc', 'web-service'];

  const fetchPriceData = async () => {
    try {
      let results: PriceData[] = [];
      
      // Try marketplace price ticker endpoint first
      if (useMarketplaceData) {
        try {
          const marketplaceResponse = await fetch(
            `/v1/marketplace/price-ticker?domains=${domains.join(',')}&include_trends=true`,
            {
              headers: {
                'X-API-Key': 'demo-key-2024'
              }
            }
          );
          
          if (marketplaceResponse.ok) {
            const marketplaceData = await marketplaceResponse.json();
            
            if (marketplaceData.status === 'success' && marketplaceData.data) {
              results = marketplaceData.data.map((item: any) => ({
                domain: item.domain,
                spot_index: item.spot_index,
                ondemand_index: item.ondemand_index,
                last_updated: item.last_updated,
                trend: item.trend,
                change_percent: item.change_percent,
                market_data: item.market_data
              }));
              setMarketplaceActive(true);
            } else {
              throw new Error('Invalid marketplace response');
            }
          } else {
            throw new Error(`Marketplace API returned ${marketplaceResponse.status}`);
          }
        } catch (marketplaceError) {
          console.warn('Marketplace data unavailable, falling back to standard price API:', marketplaceError);
          setMarketplaceActive(false);
          
          // Fallback to original price-index API
          const pricePromises = domains.map(async (domain) => {
            const response = await fetch(
              `/v1/price-index?domain=${domain}&providers=aws,azure,gcp&include_marketplace=true`,
              {
                headers: {
                  'X-API-Key': 'demo-key-2024'
                }
              }
            );
            
            if (!response.ok) {
              throw new Error(`Failed to fetch prices for ${domain}: ${response.status}`);
            }
            
            const data = await response.json();
            
            // Enhanced trend calculation with marketplace data
            let trend: 'up' | 'down' | 'stable' = 'stable';
            let changePercent = 0;
            
            if (data.enhanced_data?.marketplace_analytics) {
              const analytics = data.enhanced_data.marketplace_analytics;
              const utilization = analytics.utilization_rate || 0.7;
              const volatility = analytics.volatility || 0.1;
              
              // Base trend on market conditions
              if (utilization > 0.85) {
                trend = 'up';
                changePercent = Math.min(volatility * 100 * 1.5, 10.0);
              } else if (utilization < 0.55) {
                trend = 'down';
                changePercent = -Math.min(volatility * 100 * 1.5, 10.0);
              } else {
                trend = 'stable';
                changePercent = (utilization - 0.7) * volatility * 25;
              }
            } else {
              // Fallback to simple calculation
              const previousPrice = data.spotIndexUsdPerScuH * 0.98; // Simulate previous price
              const currentPrice = data.spotIndexUsdPerScuH;
              changePercent = ((currentPrice - previousPrice) / previousPrice) * 100;
              
              if (Math.abs(changePercent) > 0.5) {
                trend = changePercent > 0 ? 'up' : 'down';
              }
            }
            
            return {
              domain,
              spot_index: data.spotIndexUsdPerScuH || data.spot_index,
              ondemand_index: data.ondemandIndexUsdPerScuH || data.ondemand_index,
              last_updated: data.timestamp || new Date().toISOString(),
              trend,
              change_percent: changePercent,
              market_data: data.enhanced_data?.marketplace_analytics ? {
                utilization_rate: data.enhanced_data.marketplace_analytics.utilization_rate,
                volatility: data.enhanced_data.marketplace_analytics.volatility,
                data_source: 'marketplace_integrated'
              } : undefined
            } as PriceData;
          });
          
          results = await Promise.all(pricePromises);
        }
      } else {
        // Use standard price API without marketplace
        const pricePromises = domains.map(async (domain) => {
          const response = await fetch(`/v1/price-index?domain=${domain}&providers=aws,azure,gcp`);
          
          if (!response.ok) {
            throw new Error(`Failed to fetch prices for ${domain}: ${response.status}`);
          }
          
          const data = await response.json();
          
          const previousPrice = data.historical_avg || data.spot_index || data.spotIndexUsdPerScuH;
          const currentPrice = data.spot_index || data.spotIndexUsdPerScuH;
          const changePercent = ((currentPrice - previousPrice) / previousPrice) * 100;
          
          let trend: 'up' | 'down' | 'stable' = 'stable';
          if (Math.abs(changePercent) > 0.5) {
            trend = changePercent > 0 ? 'up' : 'down';
          }
          
          return {
            domain,
            spot_index: data.spot_index || data.spotIndexUsdPerScuH,
            ondemand_index: data.ondemand_index || data.ondemandIndexUsdPerScuH,
            last_updated: data.last_updated || data.timestamp,
            trend,
            change_percent: changePercent
          } as PriceData;
        });
        
        results = await Promise.all(pricePromises);
      }
      
      setPriceData(results);
      setLastFetch(new Date());
      setError(null);
    } catch (err) {
      console.error('Failed to fetch price data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch price data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPriceData();
    // Use shorter interval for real-time marketplace data
    const interval = useMarketplaceData ? 30 * 1000 : 5 * 60 * 1000; // 30s vs 5min
    intervalRef.current = setInterval(fetchPriceData, interval);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [useMarketplaceData]);

  const formatPrice = (price: number): string => {
    return price < 0.01 ? price.toFixed(4) : price.toFixed(3);
  };

  const formatDomainName = (domain: string): string => {
    const names: Record<string, string> = {
      'general': 'General',
      'ml-training': 'ML Training',
      'hpc': 'HPC',
      'web-service': 'Web Service'
    };
    return names[domain] || domain;
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'stable'): string => {
    switch (trend) {
      case 'up': return '↗';
      case 'down': return '↘';
      default: return '→';
    }
  };

  const getTrendColor = (trend: 'up' | 'down' | 'stable'): string => {
    switch (trend) {
      case 'up': return '#ef4444';
      case 'down': return '#10b981';
      default: return '#6b7280';
    }
  };

  if (loading && priceData.length === 0) {
    return (
      <div className="price-ticker">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', color: '#6b7280' }}>
          <div style={{ width: '16px', height: '16px', border: '2px solid #e5e7eb', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 1s linear infinite', marginRight: '12px' }}></div>
          <span>Loading SCU prices...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="price-ticker">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', color: '#ef4444' }}>
          <span>⚠ Price data unavailable</span>
          <button 
            onClick={fetchPriceData}
            style={{ marginLeft: '12px', background: '#2563eb', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '0.875rem', cursor: 'pointer', fontWeight: '500' }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const selectedData = priceData.find(d => d.domain === selectedDomain) || priceData[0];
  
  if (compact && selectedData) {
    return (
      <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', padding: '12px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
            {formatDomainName(selectedData.domain)}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.25rem', fontWeight: '700', color: '#2563eb' }}>
              ${formatPrice(selectedData.spot_index)}
            </span>
            <span style={{ fontSize: '1rem', color: getTrendColor(selectedData.trend) }}>
              {getTrendIcon(selectedData.trend)}
            </span>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
            USD/SCU-h
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ margin: '0', fontSize: '1.25rem', fontWeight: '600', color: '#1f2937' }}>
          Live SCU Pricing
        </h3>
        <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
          {lastFetch && (
            <span>Updated: {lastFetch.toLocaleTimeString()}</span>
          )}
        </div>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '20px' }}>
        {priceData.map((data) => (
          <div 
            key={data.domain}
            style={{ 
              border: `1px solid ${data.domain === selectedDomain ? '#2563eb' : '#e5e7eb'}`,
              borderRadius: '8px', 
              padding: '16px', 
              transition: 'all 0.15s ease',
              background: data.domain === selectedDomain ? '#f8faff' : 'white'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h4 style={{ margin: '0', fontSize: '1rem', fontWeight: '600', color: '#374151' }}>
                {formatDomainName(data.domain)}
              </h4>
              <span 
                style={{ 
                  padding: '4px 8px', 
                  borderRadius: '12px', 
                  fontSize: '0.75rem', 
                  fontWeight: '600',
                  backgroundColor: getTrendColor(data.trend) + '20',
                  color: getTrendColor(data.trend)
                }}
              >
                {getTrendIcon(data.trend)} {Math.abs(data.change_percent).toFixed(1)}%
              </span>
            </div>
            
            <div style={{ display: 'flex', gap: '24px', marginBottom: '12px' }}>
              <div style={{ flex: '1' }}>
                <div style={{ display: 'block', fontSize: '0.875rem', color: '#6b7280', marginBottom: '4px', fontWeight: '500' }}>
                  Spot
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#2563eb' }}>
                  ${formatPrice(data.spot_index)}
                </div>
              </div>
              <div style={{ flex: '1' }}>
                <div style={{ display: 'block', fontSize: '0.875rem', color: '#6b7280', marginBottom: '4px', fontWeight: '500' }}>
                  On-Demand
                </div>
                <div style={{ fontWeight: '700', color: '#1f2937' }}>
                  ${formatPrice(data.ondemand_index)}
                </div>
              </div>
            </div>
            
            <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginBottom: '12px' }}>
              USD per SCU-hour
            </div>
            
            <div style={{ fontSize: '0.875rem', color: '#059669', marginBottom: data.market_data ? '8px' : '0px' }}>
              <span>Spot saves </span>
              <strong>
                {(((data.ondemand_index - data.spot_index) / data.ondemand_index) * 100).toFixed(0)}%
              </strong>
            </div>
            
            {data.market_data && (
              <div style={{ fontSize: '0.75rem', color: '#6b7280', borderTop: '1px solid #e5e7eb', paddingTop: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Utilization:</span>
                  <span style={{ fontWeight: '500', color: data.market_data.utilization_rate > 0.85 ? '#ef4444' : data.market_data.utilization_rate < 0.55 ? '#10b981' : '#6b7280' }}>
                    {(data.market_data.utilization_rate * 100).toFixed(0)}%
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Volatility:</span>
                  <span style={{ fontWeight: '500', color: data.market_data.volatility > 0.15 ? '#ef4444' : '#6b7280' }}>
                    {(data.market_data.volatility * 100).toFixed(1)}%
                  </span>
                </div>
                {marketplaceActive && (
                  <div style={{ marginTop: '4px', fontSize: '0.7rem', color: '#10b981' }}>
                    🟢 Live marketplace data
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid #e5e7eb', fontSize: '0.875rem', color: '#6b7280' }}>
        <div>
          {marketplaceActive ? (
            <span>
              🏪 Marketplace simulation with supply/demand dynamics
            </span>
          ) : (
            <span>Multi-cloud pricing across AWS, Azure, GCP</span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>Auto-refresh: {useMarketplaceData ? '30 seconds' : '5 minutes'}</span>
          {loading && (
            <div style={{ width: '12px', height: '12px', border: '1.5px solid #e5e7eb', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 768px) {
          .price-ticker {
            padding: 16px !important;
          }
        }
      `}</style>
    </div>
  );
};

export default SCUPriceTicker;