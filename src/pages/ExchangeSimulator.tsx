import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Switch,
  FormControlLabel,
  Slider,
  Alert,
} from '@mui/material';
import { TrendingUp, TrendingDown, TrendingFlat } from '@mui/icons-material';
import { useExchangeSim } from '../contexts/ExchangeSimContext';
import { API_BASE_URL } from '../config';

interface PriceTicker {
  domain: string;
  current_price: number;
  change_24h: number;
  change_percent: number;
  volume_24h: number;
  high_24h: number;
  low_24h: number;
  last_updated: string;
}

function normalizeTickers(rawTickers: any[]): PriceTicker[] {
  if (!Array.isArray(rawTickers)) {
    return [];
  }
  
  return rawTickers.map((ticker: any) => ({
    domain: ticker.domain || 'unknown',
    current_price: Number(ticker.current_price || ticker.currentPrice || 0),
    change_24h: Number(ticker.change_24h || ticker.change24h || 0),
    change_percent: Number(ticker.change_percent || ticker.changePercent || 0),
    volume_24h: Number(ticker.volume_24h || ticker.volume24h || 0),
    high_24h: Number(ticker.high_24h || ticker.high24h || 0),
    low_24h: Number(ticker.low_24h || ticker.low24h || 0),
    last_updated: ticker.last_updated || ticker.lastUpdated || new Date().toISOString(),
  }));
}

const ExchangeSimulator: React.FC = () => {
  const { state, updateTickers, updatePriceIndex, setAutoRefresh, setRefreshRate } = useExchangeSim();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMarketData = useCallback(async () => {
    if (loading) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Fetch price ticker data
      const tickerResponse = await fetch(`${API_BASE_URL}/v1/marketplace/price-ticker?domains=${state.selectedDomains.join(',')}&include_trends=true`);
      if (!tickerResponse.ok) {
        throw new Error(`Ticker API error: ${tickerResponse.status}`);
      }
      const tickerData = await tickerResponse.json();
      const normalizedTickers = normalizeTickers(tickerData.tickers || []);
      updateTickers(normalizedTickers);

      // Fetch price index data
      const indexResponse = await fetch(`${API_BASE_URL}/v1/price-index?domain=general&providers=aws,azure,gcp&include_marketplace=true`);
      if (!indexResponse.ok) {
        throw new Error(`Price index API error: ${indexResponse.status}`);
      }
      const indexData = await indexResponse.json();
      updatePriceIndex(indexData.data || []);

    } catch (err) {
      console.error('Failed to fetch market data:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [state.selectedDomains, loading, updateTickers, updatePriceIndex]);

  // Auto-refresh effect
  useEffect(() => {
    if (state.autoRefresh && state.refreshRate > 0) {
      const interval = setInterval(fetchMarketData, state.refreshRate);
      return () => clearInterval(interval);
    }
  }, [state.autoRefresh, state.refreshRate, fetchMarketData]);

  // Initial load
  useEffect(() => {
    fetchMarketData();
  }, []);

  const getTrendIcon = (changePercent: number) => {
    if (changePercent > 0.5) return <TrendingUp color="success" />;
    if (changePercent < -0.5) return <TrendingDown color="error" />;
    return <TrendingFlat color="disabled" />;
  };

  const getTrendColor = (changePercent: number) => {
    if (changePercent > 0.5) return 'success';
    if (changePercent < -0.5) return 'error';
    return 'default';
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        SCU Exchange Simulator
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Control Panel */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={4}>
              <FormControlLabel
                control={
                  <Switch
                    checked={state.autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                  />
                }
                label="Auto Refresh"
              />
            </Grid>
            <Grid item xs={12} md={8}>
              <Typography gutterBottom>Refresh Rate: {state.refreshRate / 1000}s</Typography>
              <Slider
                value={state.refreshRate}
                onChange={(_, value) => setRefreshRate(value as number)}
                min={1000}
                max={30000}
                step={1000}
                marks={[
                  { value: 1000, label: '1s' },
                  { value: 5000, label: '5s' },
                  { value: 10000, label: '10s' },
                  { value: 30000, label: '30s' },
                ]}
                disabled={!state.autoRefresh}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Current SCU Display */}
      {state.currentSCU && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Current SCU Configuration
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">
                  Base SCU
                </Typography>
                <Typography variant="h6">
                  {state.currentSCU.baseScuV1?.toFixed(4) || 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">
                  Effective SCU
                </Typography>
                <Typography variant="h6">
                  {state.currentSCU.effectiveScuV1?.toFixed(4) || 'N/A'}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Price Tickers */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Live Price Tickers
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Domain</TableCell>
                  <TableCell align="right">Current Price</TableCell>
                  <TableCell align="right">24h Change</TableCell>
                  <TableCell align="right">24h Volume</TableCell>
                  <TableCell align="center">Trend</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {state.tickers.map((ticker, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <Chip label={ticker.domain} size="small" />
                    </TableCell>
                    <TableCell align="right">
                      ${ticker.current_price.toFixed(4)}
                    </TableCell>
                    <TableCell align="right">
                      <Typography
                        color={getTrendColor(ticker.change_percent)}
                        variant="body2"
                      >
                        {ticker.change_percent > 0 ? '+' : ''}
                        {ticker.change_percent.toFixed(2)}%
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      {ticker.volume_24h.toLocaleString()}
                    </TableCell>
                    <TableCell align="center">
                      {getTrendIcon(ticker.change_percent)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {state.tickers.length === 0 && !loading && (
            <Typography color="text.secondary" align="center" sx={{ py: 2 }}>
              No ticker data available
            </Typography>
          )}
        </CardContent>
      </Card>

      {/* Price Index Summary */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Price Index Summary
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Provider</TableCell>
                  <TableCell>Region</TableCell>
                  <TableCell align="right">Price per SCU</TableCell>
                  <TableCell>Availability</TableCell>
                  <TableCell>Trend</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {state.priceIndex.slice(0, 10).map((entry, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <Chip label={entry.provider} size="small" />
                    </TableCell>
                    <TableCell>{entry.region}</TableCell>
                    <TableCell align="right">
                      ${entry.price_per_scu?.toFixed(4) || 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={entry.availability}
                        size="small"
                        color={entry.availability === 'high' ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell>{entry.trend}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {state.priceIndex.length === 0 && !loading && (
            <Typography color="text.secondary" align="center" sx={{ py: 2 }}>
              No price index data available
            </Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default ExchangeSimulator;