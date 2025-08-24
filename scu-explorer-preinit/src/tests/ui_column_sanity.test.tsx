import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import scuReducer from '../store/slices/scuSlice';
import ResourceSliders from '../components/ResourceSliders';
import ScuDisplay from '../components/ScuDisplay';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Create a test store
const createTestStore = () => {
  return configureStore({
    reducer: {
      scu: scuReducer,
    },
  });
};

describe('UI Column Sanity Tests', () => {
  let store: ReturnType<typeof createTestStore>;

  beforeEach(() => {
    store = createTestStore();
    mockFetch.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should display non-zero SCU values when sliders change', async () => {
    // Mock API response with non-zero SCU values
    const mockScuResponse = {
      effective_scu: 9.1800,
      base_scu: 8.5000,
      wem: 1.0800,
      sf: 1.0000,
      calculation_time_ms: 45,
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockScuResponse,
    });

    const mockOnRequirementsChange = vi.fn();
    const initialRequirements = { vcpu: 4, memory: 16, workloadType: 'general' };

    const TestWrapper = () => (
      <Provider store={store}>
        <div>
          <ResourceSliders 
            onRequirementsChange={mockOnRequirementsChange}
            requirements={initialRequirements}
          />
          <ScuDisplay />
        </div>
      </Provider>
    );

    render(<TestWrapper />);

    // Find the vCPU slider
    const vcpuSlider = screen.getByLabelText(/vCPU:/);
    expect(vcpuSlider).toBeTruthy();

    // Change the slider value
    fireEvent.change(vcpuSlider, { target: { value: '8' } });

    // Wait for debounced API call
    await waitFor(
      () => {
        expect(mockFetch).toHaveBeenCalledWith('/v0.9/effective_scu', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ vcpu: 8, memory: 16, workloadType: 'general' }),
        });
      },
      { timeout: 1000 }
    );

    // Wait for UI to update with non-zero SCU values
    await waitFor(
      () => {
        const effectiveScuElement = screen.getByTestId('effective-scu');
        expect(effectiveScuElement).toBeTruthy();
        
        const scuValue = parseFloat(effectiveScuElement.textContent || '0');
        expect(scuValue).toBeGreaterThan(0);
        expect(scuValue).toEqual(9.1800);
      },
      { timeout: 1000 }
    );

    // Verify other SCU components are also non-zero
    const baseScuElement = screen.getByTestId('base-scu');
    const baseScu = parseFloat(baseScuElement.textContent || '0');
    expect(baseScu).toBeGreaterThan(0);

    const wemElement = screen.getByTestId('wem-value');
    const wem = parseFloat(wemElement.textContent || '0');
    expect(wem).toBeGreaterThan(0);
  });

  it('should trigger API calls within acceptable timeframe when memory slider changes', async () => {
    const mockScuResponse = {
      effective_scu: 12.3400,
      base_scu: 11.2000,
      wem: 1.1018,
      sf: 1.0000,
      calculation_time_ms: 32,
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockScuResponse,
    });

    const mockOnRequirementsChange = vi.fn();
    const initialRequirements = { vcpu: 4, memory: 16, workloadType: 'general' };

    const TestWrapper = () => (
      <Provider store={store}>
        <div>
          <ResourceSliders 
            onRequirementsChange={mockOnRequirementsChange}
            requirements={initialRequirements}
          />
          <ScuDisplay />
        </div>
      </Provider>
    );

    render(<TestWrapper />);

    // Find the memory slider
    const memorySlider = screen.getByLabelText(/Memory:/);
    expect(memorySlider).toBeTruthy();

    const startTime = Date.now();

    // Change the memory slider value
    fireEvent.change(memorySlider, { target: { value: '32' } });

    // Wait for API call and verify timing
    await waitFor(
      () => {
        expect(mockFetch).toHaveBeenCalledWith('/v0.9/effective_scu', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ vcpu: 4, memory: 32, workloadType: 'general' }),
        });
        
        const elapsed = Date.now() - startTime;
        expect(elapsed).toBeLessThan(500); // Should be within 500ms as per acceptance criteria
      },
      { timeout: 1000 }
    );

    // Verify SCU display updates with non-zero values
    await waitFor(
      () => {
        const effectiveScuElement = screen.getByTestId('effective-scu');
        const scuValue = parseFloat(effectiveScuElement.textContent || '0');
        expect(scuValue).not.toEqual(0);
        expect(scuValue).toEqual(12.3400);
      },
      { timeout: 1000 }
    );
  });

  it('should handle API errors gracefully', async () => {
    // Mock API failure
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    const mockOnRequirementsChange = vi.fn();
    const initialRequirements = { vcpu: 4, memory: 16, workloadType: 'general' };

    const TestWrapper = () => (
      <Provider store={store}>
        <div>
          <ResourceSliders 
            onRequirementsChange={mockOnRequirementsChange}
            requirements={initialRequirements}
          />
          <ScuDisplay />
        </div>
      </Provider>
    );

    render(<TestWrapper />);

    // Change slider to trigger API call
    const vcpuSlider = screen.getByLabelText(/vCPU:/);
    fireEvent.change(vcpuSlider, { target: { value: '8' } });

    // Wait for error to appear
    await waitFor(
      () => {
        const errorElement = screen.getByTestId('scu-error');
        expect(errorElement).toBeTruthy();
        expect(errorElement.textContent).toContain('Network error');
      },
      { timeout: 1000 }
    );
  });

  it('should debounce rapid slider changes to prevent API flooding', async () => {
    const mockScuResponse = {
      effective_scu: 5.6789,
      base_scu: 5.1000,
      wem: 1.1135,
      sf: 1.0000,
      calculation_time_ms: 28,
    };

    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => mockScuResponse,
    });

    const mockOnRequirementsChange = vi.fn();
    const initialRequirements = { vcpu: 4, memory: 16, workloadType: 'general' };

    const TestWrapper = () => (
      <Provider store={store}>
        <ResourceSliders 
          onRequirementsChange={mockOnRequirementsChange}
          requirements={initialRequirements}
        />
      </Provider>
    );

    render(<TestWrapper />);

    const vcpuSlider = screen.getByLabelText(/vCPU:/);

    // Rapidly change slider values
    fireEvent.change(vcpuSlider, { target: { value: '6' } });
    fireEvent.change(vcpuSlider, { target: { value: '8' } });
    fireEvent.change(vcpuSlider, { target: { value: '10' } });
    fireEvent.change(vcpuSlider, { target: { value: '12' } });

    // Wait for debounce period plus some buffer
    await waitFor(
      () => {
        // Should only have one API call due to debouncing
        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(mockFetch).toHaveBeenCalledWith('/v0.9/effective_scu', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ vcpu: 12, memory: 16, workloadType: 'general' }),
        });
      },
      { timeout: 1000 }
    );
  });
});