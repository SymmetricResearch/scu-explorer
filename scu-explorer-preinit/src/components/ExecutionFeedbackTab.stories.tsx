import type { Meta, StoryObj } from '@storybook/react';
import ExecutionFeedbackTab from './ExecutionFeedbackTab';

const meta: Meta<typeof ExecutionFeedbackTab> = {
  title: 'Components/ExecutionFeedbackTab',
  component: ExecutionFeedbackTab,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Complete execution feedback loop interface with telemetry, predictions, calibration, and error diagnostics',
      },
    },
  },
  argTypes: {
    onClose: {
      action: 'closed',
      description: 'Callback when tab is closed',
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// Default overview tab
export const DefaultOverview: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Default overview showing system health, quick actions, and alerts',
      },
    },
  },
};

// Prediction feedback focused
export const PredictionFeedback: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Focused on prediction feedback with accuracy metrics and trends',
      },
    },
    mockData: {
      defaultTab: 'predictions',
    },
  },
};

// Live telemetry view
export const LiveTelemetry: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Live telemetry dashboard with real-time metrics and monitoring',
      },
    },
    mockData: {
      defaultTab: 'telemetry',
    },
  },
};

// Model calibration interface
export const ModelCalibration: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Model calibration interface with coefficient management',
      },
    },
    mockData: {
      defaultTab: 'calibration',
    },
  },
};

// Error diagnostics view
export const ErrorDiagnostics: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Error diagnostics interface with breadcrumbs and remediation',
      },
    },
    mockData: {
      defaultTab: 'errors',
    },
  },
};

// Healthy system state
export const HealthySystem: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'System operating in healthy state with high accuracy',
      },
    },
    mockData: {
      systemHealth: 'healthy',
      predictionAccuracy: 96.2,
      calibrationStatus: 'up_to_date',
    },
  },
};

// Warning system state
export const WarningSystem: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'System in warning state with drift detection and accuracy issues',
      },
    },
    mockData: {
      systemHealth: 'warning',
      predictionAccuracy: 88.5,
      calibrationStatus: 'needs_attention',
    },
  },
};

// Critical system state
export const CriticalSystem: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'System in critical state requiring immediate attention',
      },
    },
    mockData: {
      systemHealth: 'critical',
      predictionAccuracy: 82.1,
      calibrationStatus: 'drifting',
      systemLoad: 96.8,
    },
  },
};

// High system load
export const HighSystemLoad: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'System under high load with performance impact alerts',
      },
    },
    mockData: {
      systemLoad: 92.5,
      activeTelemetryStreams: 45,
    },
  },
};

// Model drift detected
export const ModelDriftDetected: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Model drift detected across multiple workload types',
      },
    },
    mockData: {
      calibrationStatus: 'drifting',
      driftedWorkloads: ['ai.training', 'hpc.simulation'],
    },
  },
};

// Auto-refresh disabled
export const ManualRefreshMode: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Manual refresh mode with auto-refresh disabled',
      },
    },
    mockData: {
      autoRefresh: false,
    },
  },
};

// Provider-specific view (AWS)
export const AWSProviderView: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Feedback interface filtered for AWS provider only',
      },
    },
    mockData: {
      selectedProvider: 'AWS',
    },
  },
};

// Multi-provider comparison
export const MultiProviderView: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Multi-provider comparison across AWS, Azure, and GCP',
      },
    },
    mockData: {
      selectedProvider: 'all',
      showProviderBreakdown: true,
    },
  },
};

// Extended time range analysis
export const ExtendedTimeRange: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Extended 30-day time range analysis for long-term trends',
      },
    },
    mockData: {
      defaultTab: 'predictions',
      timeRange: '30d',
    },
  },
};

// Loading system status
export const LoadingSystemStatus: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Loading state while fetching system status and telemetry',
      },
    },
    mockData: {
      loading: true,
    },
  },
};

// Mobile responsive view
export const MobileView: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Mobile-responsive feedback interface with collapsible navigation',
      },
    },
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};

// Tablet view
export const TabletView: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Tablet-optimized layout with responsive tab navigation',
      },
    },
    viewport: {
      defaultViewport: 'tablet',
    },
  },
};

// Accessibility test
export const AccessibilityTest: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Comprehensive accessibility test for tab navigation and interactive elements',
      },
    },
    a11y: {
      config: {
        rules: [
          { id: 'color-contrast', enabled: true },
          { id: 'keyboard', enabled: true },
          { id: 'tab-index', enabled: true },
          { id: 'aria-roles', enabled: true },
          { id: 'heading-order', enabled: true },
        ],
      },
    },
  },
};

// Dark theme compatibility
export const DarkTheme: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Dark theme compatibility test',
      },
    },
    backgrounds: {
      default: 'dark',
      values: [{ name: 'dark', value: '#1f2937' }],
    },
  },
};

// Performance stress test
export const PerformanceTest: Story = {
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'High-frequency updates and large dataset rendering for performance testing',
      },
    },
    mockData: {
      highFrequencyUpdates: true,
      largeDataset: true,
      activeTelemetryStreams: 100,
    },
  },
};