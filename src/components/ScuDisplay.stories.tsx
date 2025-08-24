import type { Meta, StoryObj } from '@storybook/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ScuDisplay from './ScuDisplay';
import scuSlice from '../store/slices/scuSlice';

const mockStore = configureStore({
  reducer: {
    scu: scuSlice,
  },
  preloadedState: {
    scu: {
      effective_scu: 9.18,
      isLoading: false,
      error: null,
      breakdown: {
        base_scu: 8.2,
        scaling_factor: 1.12,
        workload_efficiency: 0.95,
        resource_utilization: 0.88,
      },
    },
  },
});

const meta: Meta<typeof ScuDisplay> = {
  title: 'Components/ScuDisplay',
  component: ScuDisplay,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Main SCU calculation display component with breakdown visualization',
      },
    },
  },
  decorators: [
    (Story) => (
      <Provider store={mockStore}>
        <Story />
      </Provider>
    ),
  ],
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// Default state with calculated SCU value
export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Standard SCU display with calculated value and breakdown',
      },
    },
  },
};

// Loading state
export const Loading: Story = {
  decorators: [
    (Story) => {
      const loadingStore = configureStore({
        reducer: { scu: scuSlice },
        preloadedState: {
          scu: {
            effective_scu: 0,
            isLoading: true,
            error: null,
            breakdown: null,
          },
        },
      });
      return (
        <Provider store={loadingStore}>
          <Story />
        </Provider>
      );
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'SCU display in loading state with spinner',
      },
    },
  },
};

// Error state
export const Error: Story = {
  decorators: [
    (Story) => {
      const errorStore = configureStore({
        reducer: { scu: scuSlice },
        preloadedState: {
          scu: {
            effective_scu: 0,
            isLoading: false,
            error: 'Failed to calculate SCU value',
            breakdown: null,
          },
        },
      });
      return (
        <Provider store={errorStore}>
          <Story />
        </Provider>
      );
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'SCU display showing error state',
      },
    },
  },
};

// High performance workload
export const HighPerformance: Story = {
  decorators: [
    (Story) => {
      const highPerfStore = configureStore({
        reducer: { scu: scuSlice },
        preloadedState: {
          scu: {
            effective_scu: 24.67,
            isLoading: false,
            error: null,
            breakdown: {
              base_scu: 22.5,
              scaling_factor: 1.35,
              workload_efficiency: 0.98,
              resource_utilization: 0.92,
            },
          },
        },
      });
      return (
        <Provider store={highPerfStore}>
          <Story />
        </Provider>
      );
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'SCU display for high-performance computing workload',
      },
    },
  },
};

// Zero SCU (edge case)
export const ZeroSCU: Story = {
  decorators: [
    (Story) => {
      const zeroStore = configureStore({
        reducer: { scu: scuSlice },
        preloadedState: {
          scu: {
            effective_scu: 0.0,
            isLoading: false,
            error: null,
            breakdown: {
              base_scu: 0,
              scaling_factor: 0,
              workload_efficiency: 0,
              resource_utilization: 0,
            },
          },
        },
      });
      return (
        <Provider store={zeroStore}>
          <Story />
        </Provider>
      );
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'Edge case: SCU display showing zero value (should not happen in production)',
      },
    },
  },
};