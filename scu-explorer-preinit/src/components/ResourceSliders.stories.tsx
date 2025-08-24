import type { Meta, StoryObj } from '@storybook/react';
import { action } from '@storybook/addon-actions';
import ResourceSliders from './ResourceSliders';

const meta: Meta<typeof ResourceSliders> = {
  title: 'Components/ResourceSliders',
  component: ResourceSliders,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Interactive resource allocation sliders for CPU and memory configuration',
      },
    },
  },
  argTypes: {
    vcpu: {
      control: { type: 'range', min: 1, max: 128, step: 1 },
      description: 'Number of virtual CPUs',
    },
    memory: {
      control: { type: 'range', min: 1, max: 512, step: 1 },
      description: 'Memory in GB',
    },
    onResourceChange: {
      action: 'resource-changed',
      description: 'Callback when resource values change',
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// Standard configuration
export const Default: Story = {
  args: {
    vcpu: 4,
    memory: 16,
    onResourceChange: action('resource-changed'),
  },
  parameters: {
    docs: {
      description: {
        story: 'Standard resource configuration with 4 vCPU and 16GB memory',
      },
    },
  },
};

// Minimum configuration
export const Minimum: Story = {
  args: {
    vcpu: 1,
    memory: 1,
    onResourceChange: action('resource-changed'),
  },
  parameters: {
    docs: {
      description: {
        story: 'Minimum viable resource configuration',
      },
    },
  },
};

// High-end configuration
export const HighEnd: Story = {
  args: {
    vcpu: 64,
    memory: 256,
    onResourceChange: action('resource-changed'),
  },
  parameters: {
    docs: {
      description: {
        story: 'High-end resource configuration for demanding workloads',
      },
    },
  },
};

// GPU instance simulation
export const GPUInstance: Story = {
  args: {
    vcpu: 32,
    memory: 128,
    onResourceChange: action('resource-changed'),
  },
  parameters: {
    docs: {
      description: {
        story: 'Resource configuration typical for GPU compute instances',
      },
    },
  },
};

// Memory-optimized configuration
export const MemoryOptimized: Story = {
  args: {
    vcpu: 8,
    memory: 64,
    onResourceChange: action('resource-changed'),
  },
  parameters: {
    docs: {
      description: {
        story: 'Memory-optimized configuration (high memory-to-CPU ratio)',
      },
    },
  },
};

// Accessibility test - keyboard navigation
export const KeyboardNavigation: Story = {
  args: {
    vcpu: 4,
    memory: 16,
    onResourceChange: action('resource-changed'),
  },
  parameters: {
    docs: {
      description: {
        story: 'Test keyboard navigation and screen reader compatibility',
      },
    },
    a11y: {
      config: {
        rules: [
          { id: 'keyboard-navigation', enabled: true },
          { id: 'focus-management', enabled: true },
        ],
      },
    },
  },
  play: async ({ canvasElement }) => {
    // Test keyboard navigation
    const sliders = canvasElement.querySelectorAll('input[type="range"]');
    sliders[0]?.focus();
  },
};