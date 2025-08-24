import type { Meta, StoryObj } from '@storybook/react';
import SFPanel from './SFPanel';

const meta: Meta<typeof SFPanel> = {
  title: 'Components/SFPanel',
  component: SFPanel,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Scaling Factor Panel displays scaling factor analysis with curve visualization and efficiency metrics',
      },
    },
  },
  argTypes: {
    params: {
      description: 'Scaling factor curve parameters',
      control: 'object',
    },
    workloadType: {
      description: 'Type of workload being analyzed',
      control: 'select',
      options: ['general', 'ml-training', 'hpc', 'web-service', 'batch', 'inference'],
    },
    topology: {
      description: 'Network topology configuration',
      control: 'select',
      options: ['fat-tree', 'mesh', 'torus', 'dragonfly'],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// Default configuration with good scaling
export const Default: Story = {
  args: {
    params: {
      k: 2.5,
      C: 1.2,
      baseline: 0.75
    },
    workloadType: 'general',
    topology: 'fat-tree'
  },
  parameters: {
    docs: {
      description: {
        story: 'Default scaling factor configuration with good parallel efficiency',
      },
    },
  },
};

// Excellent scaling characteristics
export const ExcellentScaling: Story = {
  args: {
    params: {
      k: 3.2,
      C: 1.1,
      baseline: 0.85
    },
    workloadType: 'hpc',
    topology: 'fat-tree'
  },
  parameters: {
    docs: {
      description: {
        story: 'HPC workload with excellent scaling characteristics and high baseline efficiency',
      },
    },
  },
};

// Poor scaling characteristics
export const PoorScaling: Story = {
  args: {
    params: {
      k: 0.8,
      C: 1.5,
      baseline: 0.45
    },
    workloadType: 'web-service',
    topology: 'mesh'
  },
  parameters: {
    docs: {
      description: {
        story: 'Web service workload with poor scaling characteristics due to synchronization overhead',
      },
    },
  },
};

// ML Training workload
export const MLTraining: Story = {
  args: {
    params: {
      k: 2.8,
      C: 1.15,
      baseline: 0.80
    },
    workloadType: 'ml-training',
    topology: 'fat-tree'
  },
  parameters: {
    docs: {
      description: {
        story: 'Machine Learning training workload with good data parallelism',
      },
    },
  },
};

// Batch processing workload
export const BatchProcessing: Story = {
  args: {
    params: {
      k: 1.8,
      C: 1.25,
      baseline: 0.65
    },
    workloadType: 'batch',
    topology: 'mesh'
  },
  parameters: {
    docs: {
      description: {
        story: 'Batch processing workload with moderate scaling efficiency',
      },
    },
  },
};

// High baseline, moderate scaling
export const HighBaseline: Story = {
  args: {
    params: {
      k: 1.5,
      C: 1.3,
      baseline: 0.90
    },
    workloadType: 'inference',
    topology: 'dragonfly'
  },
  parameters: {
    docs: {
      description: {
        story: 'High single-node efficiency but limited multi-node scaling benefit',
      },
    },
  },
};

// Low baseline, excellent scaling
export const LowBaselineHighScaling: Story = {
  args: {
    params: {
      k: 3.5,
      C: 1.05,
      baseline: 0.30
    },
    workloadType: 'hpc',
    topology: 'torus'
  },
  parameters: {
    docs: {
      description: {
        story: 'Low single-node efficiency but excellent scaling potential - benefits greatly from parallelization',
      },
    },
  },
};

// Network topology comparison - Dragonfly
export const DragonflyTopology: Story = {
  args: {
    params: {
      k: 2.7,
      C: 1.12,
      baseline: 0.78
    },
    workloadType: 'general',
    topology: 'dragonfly'
  },
  parameters: {
    docs: {
      description: {
        story: 'Scaling analysis on Dragonfly network topology',
      },
    },
  },
};

// Network topology comparison - Torus
export const TorusTopology: Story = {
  args: {
    params: {
      k: 2.3,
      C: 1.18,
      baseline: 0.72
    },
    workloadType: 'general',
    topology: 'torus'
  },
  parameters: {
    docs: {
      description: {
        story: 'Scaling analysis on Torus network topology with slightly lower efficiency',
      },
    },
  },
};

// Edge case: Perfect scaling (theoretical)
export const PerfectScaling: Story = {
  args: {
    params: {
      k: 5.0,
      C: 1.0,
      baseline: 1.0
    },
    workloadType: 'theoretical',
    topology: 'ideal'
  },
  parameters: {
    docs: {
      description: {
        story: 'Theoretical perfect scaling scenario (k=5.0, C=1.0, baseline=1.0)',
      },
    },
  },
};

// Edge case: No scaling benefit
export const NoScalingBenefit: Story = {
  args: {
    params: {
      k: 0.1,
      C: 2.0,
      baseline: 0.95
    },
    workloadType: 'sequential',
    topology: 'single-node'
  },
  parameters: {
    docs: {
      description: {
        story: 'Sequential workload with high single-node efficiency but no parallel scaling benefit',
      },
    },
  },
};

// Mobile responsive view
export const MobileView: Story = {
  args: {
    params: {
      k: 2.2,
      C: 1.15,
      baseline: 0.72
    },
    workloadType: 'general',
    topology: 'fat-tree'
  },
  parameters: {
    docs: {
      description: {
        story: 'Mobile-responsive scaling factor panel with stacked layout',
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
    params: {
      k: 2.5,
      C: 1.2,
      baseline: 0.75
    },
    workloadType: 'ml-training',
    topology: 'fat-tree'
  },
  parameters: {
    docs: {
      description: {
        story: 'Tablet-optimized layout with responsive chart sizing',
      },
    },
    viewport: {
      defaultViewport: 'tablet',
    },
  },
};

// Dark theme compatibility
export const DarkTheme: Story = {
  args: {
    params: {
      k: 2.5,
      C: 1.2,
      baseline: 0.75
    },
    workloadType: 'general',
    topology: 'fat-tree'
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

// Accessibility test
export const AccessibilityTest: Story = {
  args: {
    params: {
      k: 2.5,
      C: 1.2,
      baseline: 0.75
    },
    workloadType: 'general',
    topology: 'fat-tree'
  },
  parameters: {
    docs: {
      description: {
        story: 'Comprehensive accessibility test for chart and interactive elements',
      },
    },
    a11y: {
      config: {
        rules: [
          { id: 'color-contrast', enabled: true },
          { id: 'keyboard', enabled: true },
          { id: 'aria-roles', enabled: true },
          { id: 'heading-order', enabled: true },
        ],
      },
    },
  },
};