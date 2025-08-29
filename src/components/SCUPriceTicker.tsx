import React, { useState, useEffect, useRef } from 'react';

// --- BEGIN: robust marketplace helpers and safe number formatting ---

type DomainEntry = {
  domain: string;
  spot_index?: number;
  ondemand_index?: number;
  spotIndexUsdPerScuH?: number;
  historical_avg?: number;
  trend?: 'up' | 'down' | 'stable';
  change_percent?: number;
  last_updated?: string;
  market_data?: any;
};

type MarketplaceSuccess = {
  status: 'success' | 'ok';
  data: DomainEntry[];
  metadata?: unknown;
};

type MarketplaceFlat = {
  domain?: string;
  spot_index?: number;
  ondemand_index?: number;
  spotIndexUsdPerScuH?: number;
  historical_avg?: number;
  tickers?: unknown[];
  metadata?: unknown;
};

type MarketplaceLegacy = {
  tickers: Array<{
    provider?: string;
    price_per_scu?: number;
    spot_index?: number;
    ondemand_index?: number;
  }>;
  metadata?: unknown;
};

type MarketplaceResponse = MarketplaceSuccess | MarketplaceFlat | MarketplaceLegacy;

const isFiniteNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);

const N = (v: unknown): number | undefined => {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return isFiniteNumber(n) ? n : undefined;
};

const formatPrice = (v?: number, digits = 4): string =>
  isFiniteNumber(v) ? v.toFixed(digits) : '—';

/**
 * Normalize *any* marketplace payload into a consistent array of domain entries.
 * Accepts:
 *  - { status:'success'|'ok', data:[{domain, spot_index,...}] }
 *  - { spot_index, ondemand_index, ... } (flat)
 *  - { tickers:[{price_per_scu|spot_index|ondemand_index}], ... } (legacy)
 */
function normalizeMarketplace(
  raw: MarketplaceResponse,
  activeDomain = 'general'
): DomainEntry[] {
  // Case 1: { status, data: DomainEntry[] }
  if (
    (raw as MarketplaceSuccess)?.data &&
    Array.isArray((raw as MarketplaceSuccess).data)
  ) {
    return (raw as MarketplaceSuccess).data.map((d) => ({
      domain: d.domain ?? activeDomain,
      spot_index: N(d.spot_index),
      ondemand_index: N(d.ondemand_index),
      spotIndexUsdPerScuH: N(d.spotIndexUsdPerScuH ?? d.spot_index),
      historical_avg: N(d.historical_avg ?? d.spot_index),
      trend: d.trend ?? 'stable',
      change_percent: N(d.change_percent) ?? 0,
      last_updated: d.last_updated,
      market_data: d.market_data,
    }));
  }

  // Case 2: flat object with indexes
  const flat = raw as MarketplaceFlat;
  if (
    flat &&
    (typeof flat.spot_index !== 'undefined' ||
      typeof flat.ondemand_index !== 'undefined')
  ) {
    return [
      {
        domain: flat.domain ?? activeDomain,
        spot_index: N(flat.spot_index),
        ondemand_index: N(flat.ondemand_index),
        spotIndexUsdPerScuH: N(flat.spotIndexUsdPerScuH ?? flat.spot_index),
        historical_avg: N(flat.historical_avg ?? flat.spot_index),
        trend: 'stable',
        change_percent: 0,
        last_updated: new Date().toISOString(),
      },
    ];
  }

  // Case 3: legacy tickers → derive simple indexes by averaging
  const legacy = raw as MarketplaceLegacy;
  if (legacy?.tickers && Array.isArray(legacy.tickers)) {
    const avg = (
      key: 'price_per_scu' | 'spot_index' | 'ondemand_index'
    ): number | undefined => {
      const vals = legacy.tickers
        .map((t) => N((t as any)[key]))
        .filter((x): x is number => isFiniteNumber(x));
      if (!vals.length) return undefined;
      return vals.reduce((a, b) => a + b, 0) / vals.length;
    };

    const spot = avg('spot_index') ?? avg('price_per_scu');
    const ondemand = avg('ondemand_index') ?? spot;

    return [
      {
        domain: activeDomain,
        spot_index: N(spot),
        ondemand_index: N(ondemand),
        spotIndexUsdPerScuH: N(spot),
        historical_avg: N(spot),
        trend: 'stable',
        change_percent: 0,
        last_updated: new Date().toISOString(),
      },
    ];
  }

  return [];
}

// --- END: robust marketplace helpers and safe number formatting ---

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
      
      // 1) Try marketplace price ticker endpoint first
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
            const entries = normalizeMarketplace(marketplaceData, selectedDomain);
            
            if (entries.length > 0) {
              results = entries.map(entry => ({
                domain: entry.domain!,
                spot_index: entry.spot_index ?? 0,
                ondemand_index: entry.ondemand_index ?? 0,
                last_updated: entry.last_updated ?? new Date().toISOString(),
                trend: (entry.trend ?? 'stable') as 'up' | 'down' | 'stable',
                change_percent: entry.change_percent ?? 0,
                market_data: entry.market_data
              }));
              setMarketplaceActive(true);
            } else {
              throw new Error('No normalized marketplace data');
            }
          } else {
            throw new Error(`Marketplace API returned ${marketplaceResponse.status}`);
          }
        } catch (marketplaceError) {
          console.warn('Marketplace data unavailable, falling back to standard price API:', marketplaceError);
          setMarketplaceActive(false);
          
          // 2) Fallback: standard price index per domain
          const pricePromises = domains.map(async (domain) => {
            try {
              const response = await fetch(
                `/v1/price-index?domain=${domain}&providers=aws,azure,gcp&include_marketplace=true`,
                {
                  headers: {
                    'X-API-Key': 'demo-key-2024'
                  }
                }
              );
              
              if (!response.ok) {
                console.warn(`Failed to fetch prices for ${domain}: ${response.status}`);
                return null;
              }
              
              const data = await response.json();
              
              // Safe extraction of price data
              const spot = N(data.spotIndexUsdPerScuH ?? data.spot_index) ?? 0;
              const ondemand = N(data.ondemandIndexUsdPerScuH ?? data.ondemand_index) ?? spot * 1.2;
              const historical = N(data.historical_avg) ?? spot;
              
              // Enhanced trend calculation with marketplace data
              let trend: 'up' | 'down' | 'stable' = 'stable';
              let changePercent = 0;
              
              if (data.enhanced_data?.marketplace_analytics) {
                const analytics = data.enhanced_data.marketplace_analytics;
                const utilization = analytics.utilization_rate || 0.7;
                const volatility = analytics.volatility || 0.1;
                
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
                // Simple trend calculation
                const previousPrice = historical || (spot * 0.98);
                changePercent = ((spot - previousPrice) / previousPrice) * 100;
                
                if (Math.abs(changePercent) > 0.5) {
                  trend = changePercent > 0 ? 'up' : 'down';
                }
              }
              
              return {
                domain,
                spot_index: spot,
                ondemand_index: ondemand,
                last_updated: data.timestamp || new Date().toISOString(),
                trend,
                change_percent: changePercent,
                market_data: data.enhanced_data?.marketplace_analytics ? {
                  utilization_rate: data.enhanced_data.marketplace_analytics.utilization_rate,
                  volatility: data.enhanced_data.marketplace_analytics.volatility,
                  data_source: 'marketplace_integrated'
                } : undefined
              };
            } catch (domainError) {
              console.warn(`Error fetching ${domain} price data:`, domainError);
              return null;
            }
          });
          
          const domainResults = await Promise.all(pricePromises);
          results = domainResults.filter((r): r is PriceData => r !== null);
        }
      } else {
        // 3) Non-marketplace mode: use standard price API
        const pricePromises = domains.map(async (domain) => {
          try {
            const response = await fetch(`/v1/price-index?domain=${domain}&providers=aws,azure,gcp`);
            
            if (!response.ok) {
              console.warn(`Failed to fetch prices for ${domain}: ${response.status}`);
              return null;
            }
            
            const data = await response.json();
            
            const spot = N(data.spot_index ?? data.spotIndexUsdPerScuH) ?? 0;
            const ondemand = N(data.ondemand_index ?? data.ondemandIndexUsdPerScuH) ?? spot * 1.2;
            const historical = N(data.historical_avg) ?? spot;
            
            const changePercent = historical ? ((spot - historical) / historical) * 100 : 0;
            let trend: 'up' | 'down' | 'stable' = 'stable';
            if (Math.abs(changePercent) > 0.5) {
              trend = changePercent > 0 ? 'up' : 'down';
            }
            
            return {
              domain,
              spot_index: spot,
              ondemand_index: ondemand,
              last_updated: data.last_updated || data.timestamp || new Date().toISOString(),
              trend,
              change_percent: changePercent
            };
          } catch (domainError) {
            console.warn(`Error fetching ${domain} price data:`, domainError);
            return null;
          }
        });
        
        const domainResults = await Promise.all(pricePromises);
        results = domainResults.filter((r): r is PriceData => r !== null);
      }
      
      // 4) Last resort: provide empty safe entries for all domains
      if (results.length === 0) {
        results = domains.map(domain => ({
          domain,
          spot_index: 0,
          ondemand_index: 0,
          last_updated: new Date().toISOString(),
          trend: 'stable' as const,
          change_percent: 0
        }));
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
                {getTrendIcon(data.trend)} {formatPrice(Math.abs(data.change_percent), 1)}%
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
                {formatPrice(((data.ondemand_index - data.spot_index) / data.ondemand_index) * 100, 0)}%
              </strong>
            </div>
            
            {data.market_data && (
              <div style={{ fontSize: '0.75rem', color: '#6b7280', borderTop: '1px solid #e5e7eb', paddingTop: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Utilization:</span>
                  <span style={{ fontWeight: '500', color: data.market_data.utilization_rate > 0.85 ? '#ef4444' : data.market_data.utilization_rate < 0.55 ? '#10b981' : '#6b7280' }}>
                    {formatPrice(data.market_data.utilization_rate * 100, 0)}%
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Volatility:</span>
                  <span style={{ fontWeight: '500', color: data.market_data.volatility > 0.15 ? '#ef4444' : '#6b7280' }}>
                    {formatPrice(data.market_data.volatility * 100, 1)}%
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