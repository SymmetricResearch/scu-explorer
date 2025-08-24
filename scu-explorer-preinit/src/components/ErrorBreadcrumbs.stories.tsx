import type { Meta, StoryObj } from '@storybook/react';
import ErrorBreadcrumbs from './ErrorBreadcrumbs';

const meta: Meta<typeof ErrorBreadcrumbs> = {
  title: 'Components/ErrorBreadcrumbs',
  component: ErrorBreadcrumbs,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Error diagnostics component with human-readable error causes and actionable remediation steps',
      },
    },
  },
  argTypes: {
    maxErrors: {
      control: { type: 'number', min: 1, max: 50 },
      description: 'Maximum number of errors to display',
    },
    showOnlyRecent: {
      control: 'boolean',
      description: 'Show only errors from the last 24 hours',
    },
    className: {
      control: 'text',
      description: 'Additional CSS class name',
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// Default view with multiple errors
export const Default: Story = {
  args: {
    maxErrors: 10,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Standard error breadcrumbs display with various error types and severities',
      },
    },
  },
};

// Critical errors only
export const CriticalErrors: Story = {
  args: {
    maxErrors: 5,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Display showing only critical errors requiring immediate attention',
      },
    },
    mockData: {
      filterSeverity: 'critical',
    },
  },
};

// Pricing-related errors
export const PricingErrors: Story = {
  args: {
    maxErrors: 8,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Errors related to pricing data freshness and validation',
      },
    },
    mockData: {
      filterCategory: 'pricing',
    },
  },
};

// Scaling factor saturation errors
export const ScalingErrors: Story = {
  args: {
    maxErrors: 6,
    showOnlyRecent: false,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Errors related to scaling factor saturation and architectural limits',
      },
    },
    mockData: {
      filterCategory: 'scaling',
    },
  },
};

// Network and API errors
export const NetworkErrors: Story = {
  args: {
    maxErrors: 7,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Network connectivity and API timeout related errors',
      },
    },
    mockData: {
      filterCategory: 'network',
    },
  },
};

// Empty state - no errors
export const NoErrors: Story = {
  args: {
    maxErrors: 10,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Empty state when no errors are detected - system operating normally',
      },
    },
    mockData: {
      emptyState: true,
    },
  },
};

// Loading state
export const Loading: Story = {
  args: {
    maxErrors: 10,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Loading state while fetching error diagnostics',
      },
    },
    mockData: {
      loading: true,
    },
  },
};

// Single expanded error
export const ExpandedError: Story = {
  args: {
    maxErrors: 3,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Error item expanded to show technical details and remediation steps',
      },
    },
    mockData: {
      expandedError: 'price-fresh-001',
    },
  },
};

// Mobile responsive view
export const MobileView: Story = {
  args: {
    maxErrors: 5,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Mobile-responsive error display with stacked layout',
      },
    },
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};

// High error volume
export const HighVolume: Story = {
  args: {
    maxErrors: 25,
    showOnlyRecent: false,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'High volume of errors to test pagination and performance',
      },
    },
  },
};

// Mixed severity levels
export const MixedSeverity: Story = {
  args: {
    maxErrors: 12,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Mix of low, medium, high, and critical severity errors',
      },
    },
    mockData: {
      includeMixedSeverity: true,
    },
  },
};

// Accessibility test
export const AccessibilityTest: Story = {
  args: {
    maxErrors: 8,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Accessibility test for keyboard navigation, screen readers, and color contrast',
      },
    },
    a11y: {
      config: {
        rules: [
          { id: 'color-contrast', enabled: true },
          { id: 'keyboard', enabled: true },
          { id: 'button-name', enabled: true },
          { id: 'heading-order', enabled: true },
          { id: 'list', enabled: true },
        ],
      },
    },
  },
};

// Error with telemetry links
export const TelemetryIntegration: Story = {
  args: {
    maxErrors: 4,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Errors with telemetry integration links for deeper investigation',
      },
    },
    mockData: {
      includeTelemetryLinks: true,
    },
  },
};

// Admin-required remediation
export const AdminRequired: Story = {
  args: {
    maxErrors: 6,
    showOnlyRecent: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Errors requiring admin privileges for remediation',
      },
    },
    mockData: {
      adminRequired: true,
    },
  },
};

// Dark theme compatibility
export const DarkTheme: Story = {
  args: {
    maxErrors: 8,
    showOnlyRecent: true,
    className: 'dark-theme',
  },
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