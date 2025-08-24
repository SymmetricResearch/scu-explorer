/**
 * @file src/tests/scu-breakdown.test.tsx
 * Regression test to ensure SCUBreakdownDisplay renders dynamic components
 * instead of legacy WEM abbreviations (IE/AE/ME/OE).
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { Provider as ReduxProvider } from 'react-redux';
import configureStore from 'redux-mock-store';
import SCUBreakdownDisplay from '../components/SCUBreakdownDisplay';
import { ConfigProvider } from '../contexts/ConfigContext';
import { vi, describe, test, beforeEach, expect } from 'vitest';

const mockStore = configureStore([]);

// Mock the config API to avoid network calls in tests
vi.mock('../api/configApi', () => ({
  fetchFullConfig: vi.fn(() => Promise.resolve({
    components: [
      { key: 'cpu', label: 'CPU', color: '#4285F4' },
      { key: 'mem', label: 'Memory', color: '#34A853' },
      { key: 'gpu_compute', label: 'GPU Compute', color: '#EA4335' }
    ],
    gpuTypes: {},
    precisions: [],
    architectures: [],
    brand: { primary: '#1976d2', color: {} },
    meta: { specVersion: 'v1.1', coeffSha256: 'test' }
  })),
  ConfigApiError: class extends Error {}
}));

const Wrapper: React.FC<{ store: any; children: React.ReactNode }> = ({ store, children }) => (
  <ReduxProvider store={store}>
    <ConfigProvider>
      {children}
    </ConfigProvider>
  </ReduxProvider>
);

describe('SCUBreakdownDisplay', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders dynamic 14-component keys and excludes WEM abbreviations from breakdown', async () => {
    const store = mockStore({
      scu: {
        result: {
          effective: 8.8967890,
          base: 11.2,
          components: { 
            cpu: 5.1234567, 
            mem: 2.5, 
            gpu_compute: 1.25 
          },
          wem: { IE: 0.98, AE: 1.02, ME: 1.00, OE: 1.00 }, // should not appear in breakdown
        }
      }
    });

    render(<Wrapper store={store}><SCUBreakdownDisplay /></Wrapper>);

    // Wait for config to load
    await screen.findByText('Component Attribution (v1.1)');

    // Should see dynamic labels
    expect(screen.getByText('CPU')).toBeInTheDocument();
    expect(screen.getByText('Memory')).toBeInTheDocument();
    expect(screen.getByText('GPU Compute')).toBeInTheDocument();

    // Values should be rounded to 6 decimals
    expect(screen.getByText('5.123457')).toBeInTheDocument();
    expect(screen.getByText('2.500000')).toBeInTheDocument();
    expect(screen.getByText('1.250000')).toBeInTheDocument();

    // Should NOT see legacy WEM abbreviations as component items in breakdown
    const breakdownSection = screen.getByText('Component Attribution (v1.1)').parentElement;
    expect(breakdownSection).not.toHaveTextContent('IE');
    expect(breakdownSection).not.toHaveTextContent('AE');
    expect(breakdownSection).not.toHaveTextContent('ME');
    expect(breakdownSection).not.toHaveTextContent('OE');
  });

  test('shows WEM multipliers in advanced section only', async () => {
    const store = mockStore({
      scu: {
        result: {
          effective: 8.8967890,
          base: 11.2,
          components: { cpu: 5.0 },
          wem: { IE: 0.98, AE: 1.02, ME: 1.00, OE: 1.00 },
        }
      }
    });

    render(<Wrapper store={store}><SCUBreakdownDisplay /></Wrapper>);

    // Switch to advanced view
    const advancedButton = screen.getByText('Advanced');
    advancedButton.click();

    // WEM should appear in advanced section with proper heading
    await screen.findByText('Advanced — WEM Multipliers');
    
    // WEM values should be visible in advanced section
    expect(screen.getByText('0.980000')).toBeInTheDocument();
    expect(screen.getByText('1.020000')).toBeInTheDocument();
  });

  test('filters out zero components and sorts by contribution', async () => {
    const store = mockStore({
      scu: {
        result: {
          effective: 10.0,
          base: 10.0,
          components: { 
            cpu: 8.5,           // largest - should be first
            mem: 1.5,           // second largest
            storage: 0.0,       // zero - should be filtered out
            gpu_compute: 0.0000000001 // very small - should be filtered out (less than 1e-9)
          },
        }
      }
    });

    render(<Wrapper store={store}><SCUBreakdownDisplay /></Wrapper>);

    await screen.findByText('Component Attribution (v1.1)');

    // Should show CPU and Memory but not storage or tiny gpu_compute
    expect(screen.getByText('CPU')).toBeInTheDocument();
    expect(screen.getByText('Memory')).toBeInTheDocument();
    expect(screen.queryByText('Storage')).not.toBeInTheDocument();
    
    // GPU Compute should not appear since 0.0000001 is below epsilon threshold of 1e-9
    const allText = screen.getByText('Component Attribution (v1.1)').parentElement?.textContent || '';
    expect(allText).not.toContain('GPU Compute');

    // Values should be ordered by magnitude
    const componentItems = screen.getByText('Component Attribution (v1.1)')
      .parentElement?.querySelectorAll('.component-item');
    
    expect(componentItems).toHaveLength(2);
    expect(componentItems?.[0]).toHaveTextContent('CPU');
    expect(componentItems?.[0]).toHaveTextContent('8.500000');
    expect(componentItems?.[1]).toHaveTextContent('Memory');
    expect(componentItems?.[1]).toHaveTextContent('1.500000');
  });

  test('handles missing components gracefully', async () => {
    const store = mockStore({
      scu: {
        result: {
          effective: 5.0,
          base: 5.0,
          // no components field
        }
      }
    });

    render(<Wrapper store={store}><SCUBreakdownDisplay /></Wrapper>);

    // Should not render component attribution section at all
    expect(screen.queryByText('Component Attribution (v1.1)')).not.toBeInTheDocument();
  });
});