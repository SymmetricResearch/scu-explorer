import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface DomainContextType {
  domain: string;
  setDomain: (domain: string) => void;
  availableDomains: string[];
}

const defaultDomains = [
  'general',
  'ml-training', 
  'hpc',
  'web-service',
  'batch',
  'inference'
];

const DomainContext = createContext<DomainContextType | undefined>(undefined);

export const DomainProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [domain, setDomain] = useState<string>('general');

  const contextValue: DomainContextType = {
    domain,
    setDomain,
    availableDomains: defaultDomains
  };

  return (
    <DomainContext.Provider value={contextValue}>
      {children}
    </DomainContext.Provider>
  );
};

export const useDomain = (): DomainContextType => {
  const context = useContext(DomainContext);
  if (!context) {
    throw new Error('useDomain must be used within a DomainProvider');
  }
  return context;
};