import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { SCUResponseV11 } from '../types/scuV11';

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

interface ExchangeSimState {
  currentSCU: SCUResponseV11 | null;
  priceIndex: any[];
  tickers: PriceTicker[];
  selectedDomains: string[];
  refreshRate: number;
  autoRefresh: boolean;
}

interface ExchangeSimContextValue {
  state: ExchangeSimState;
  updateSCU: (scu: SCUResponseV11) => void;
  updatePriceIndex: (prices: any[]) => void;
  updateTickers: (tickers: PriceTicker[]) => void;
  setSelectedDomains: (domains: string[]) => void;
  setRefreshRate: (rate: number) => void;
  setAutoRefresh: (enabled: boolean) => void;
}

const ExchangeSimContext = createContext<ExchangeSimContextValue | undefined>(undefined);

export function ExchangeSimProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ExchangeSimState>({
    currentSCU: null,
    priceIndex: [],
    tickers: [],
    selectedDomains: ['general', 'compute', 'storage'],
    refreshRate: 5000,
    autoRefresh: false,
  });

  const updateSCU = (scu: SCUResponseV11) => {
    setState(prev => ({ ...prev, currentSCU: scu }));
  };

  const updatePriceIndex = (prices: any[]) => {
    setState(prev => ({ ...prev, priceIndex: prices }));
  };

  const updateTickers = (tickers: PriceTicker[]) => {
    setState(prev => ({ ...prev, tickers: tickers }));
  };

  const setSelectedDomains = (domains: string[]) => {
    setState(prev => ({ ...prev, selectedDomains: domains }));
  };

  const setRefreshRate = (rate: number) => {
    setState(prev => ({ ...prev, refreshRate: rate }));
  };

  const setAutoRefresh = (enabled: boolean) => {
    setState(prev => ({ ...prev, autoRefresh: enabled }));
  };

  const contextValue: ExchangeSimContextValue = {
    state,
    updateSCU,
    updatePriceIndex,
    updateTickers,
    setSelectedDomains,
    setRefreshRate,
    setAutoRefresh,
  };

  return (
    <ExchangeSimContext.Provider value={contextValue}>
      {children}
    </ExchangeSimContext.Provider>
  );
}

export function useExchangeSim() {
  const context = useContext(ExchangeSimContext);
  if (context === undefined) {
    throw new Error('useExchangeSim must be used within an ExchangeSimProvider');
  }
  return context;
}