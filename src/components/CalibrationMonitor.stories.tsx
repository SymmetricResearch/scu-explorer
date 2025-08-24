import type { Meta, StoryObj } from '@storybook/react';
import CalibrationMonitor from './CalibrationMonitor';

const meta: Meta<typeof CalibrationMonitor> = {
  title: 'Components/CalibrationMonitor',
  component: CalibrationMonitor,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Model calibration monitor with coefficient management, history tracking, and validation metrics',
      },
    },
  },
  argTypes: {
    autoRefresh: {
      control: 'boolean',
      description: 'Enable automatic data refresh',
    },
    refreshInterval: {
      control: { type: 'number', min: 5000, max: 60000, step: 1000 },
      description: 'Refresh interval in milliseconds',
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// Default calibration monitor
export const Default: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 15000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Standard calibration monitor with all features enabled',
      },
    },
  },
};

// Manual refresh only
export const ManualRefreshOnly: Story = {
  args: {
    autoRefresh: false,
    refreshInterval: 30000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Calibration monitor with automatic refresh disabled for manual control',
      },
    },
  },
};

// Model drift detected
export const ModelDriftDetected: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 10000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Monitor showing multiple workload types with detected model drift',
      },
    },
    mockData: {
      driftDetected: true,
      affectedWorkloads: ['ai.training', 'hpc.simulation'],
    },
  },
};

// High validation accuracy
export const HighAccuracy: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 20000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Monitor showing high model validation accuracy and stability',
      },
    },
    mockData: {
      validationAccuracy: 0.97,
      validationStatus: 'valid',
    },
  },
};

// Critical validation issues
export const CriticalValidation: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 5000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Monitor showing critical validation issues requiring immediate attention',
      },
    },
    mockData: {
      validationStatus: 'critical',
      validationAccuracy: 0.79,
    },
  },
};

// Calibration in progress
export const CalibrationInProgress: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 15000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Monitor during active calibration process',
      },
    },
    mockData: {
      calibrationInProgress: true,
    },
  },
};

// Recent calibration history
export const RecentCalibrations: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 25000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Monitor showing extensive calibration history with performance trends',
      },
    },
    mockData: {
      extensiveHistory: true,
    },
  },
};

// Single workload focus
export const SingleWorkloadFocus: Story = {
  args: {
    autoRefresh: false,
    refreshInterval: 30000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Monitor focused on a single workload type for detailed analysis',
      },
    },
    mockData: {
      focusWorkload: 'ai.training',
    },
  },
};

// Loading state
export const Loading: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 15000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Loading state while fetching calibration data',
      },
    },
    mockData: {
      loading: true,
    },
  },
};

// Error state
export const ErrorState: Story = {
  args: {
    autoRefresh: false,
    refreshInterval: 15000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Error state when calibration data cannot be loaded',
      },
    },
    mockData: {
      error: 'Failed to fetch calibration data',
    },
  },
};

// Mobile responsive view
export const MobileView: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 20000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Mobile-responsive calibration monitor with stacked layout',
      },
    },
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};

// Tablet view
export const TabletView: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 15000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Tablet-optimized calibration monitor layout',
      },
    },
    viewport: {
      defaultViewport: 'tablet',
    },
  },
};

// Accessibility test
export const AccessibilityTest: Story = {
  args: {
    autoRefresh: false,
    refreshInterval: 15000,
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Accessibility test for form controls, tables, and interactive elements',
      },
    },
    a11y: {
      config: {
        rules: [
          { id: 'color-contrast', enabled: true },
          { id: 'keyboard', enabled: true },
          { id: 'form-field-multiple-labels', enabled: true },
          { id: 'table-th-scope', enabled: true },
          { id: 'button-name', enabled: true },
        ],
      },
    },
  },
};

// Performance monitoring
export const PerformanceMonitoring: Story = {
  args: {
    autoRefresh: true,
    refreshInterval: 5000, // High frequency for performance testing
    onCoefficientUpdate: (workloadType: string, newValue: number) => {
      console.log('Coefficient updated:', workloadType, newValue);
    },
    onCalibrationTrigger: (triggerType: string) => {
      console.log('Calibration triggered:', triggerType);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'High-frequency updates for performance monitoring and testing',
      },
    },
  },
};