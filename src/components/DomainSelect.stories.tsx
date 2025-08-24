import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from '@storybook/addon-actions';
import DomainSelect from './DomainSelect';
import { DomainProvider } from '../context/DomainContext';

const meta: Meta<typeof DomainSelect> = {
  title: 'Components/DomainSelect',
  component: DomainSelect,
  decorators: [
    (Story) => (
      <DomainProvider>
        <div style={{ maxWidth: '400px', padding: '20px' }}>
          <Story />
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Domain selector dropdown for choosing workload types with descriptions and validation',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// Default domain selection
export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Default domain selector with general purpose workload selected',
      },
    },
  },
};

// All domain types showcase
export const AllDomains: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Showcase of all available domain options and their descriptions',
      },
    },
    mockData: {
      showAllOptions: true,
    },
  },
};

// ML Training selected
export const MLTrainingSelected: Story = {
  decorators: [
    (Story) => (
      <DomainProvider initialDomain="ml-training">
        <div style={{ maxWidth: '400px', padding: '20px' }}>
          <Story />
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'Machine Learning training domain selected with GPU-focused description',
      },
    },
  },
};

// HPC domain selected
export const HPCSelected: Story = {
  decorators: [
    (Story) => (
      <DomainProvider initialDomain="hpc">
        <div style={{ maxWidth: '400px', padding: '20px' }}>
          <Story />
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'High Performance Computing domain with simulation workload focus',
      },
    },
  },
};

// Web service domain
export const WebServiceSelected: Story = {
  decorators: [
    (Story) => (
      <DomainProvider initialDomain="web-service">
        <div style={{ maxWidth: '400px', padding: '20px' }}>
          <Story />
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'Web service domain for API and web application workloads',
      },
    },
  },
};

// Batch processing domain
export const BatchProcessingSelected: Story = {
  decorators: [
    (Story) => (
      <DomainProvider initialDomain="batch">
        <div style={{ maxWidth: '400px', padding: '20px' }}>
          <Story />
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'Batch processing domain for data pipeline workloads',
      },
    },
  },
};

// ML Inference domain
export const InferenceSelected: Story = {
  decorators: [
    (Story) => (
      <DomainProvider initialDomain="inference">
        <div style={{ maxWidth: '400px', padding: '20px' }}>
          <Story />
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'ML inference domain for real-time prediction workloads',
      },
    },
  },
};

// Focus state
export const Focused: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Domain selector in focused state showing visual feedback',
      },
    },
    pseudo: { focus: true },
  },
};

// Hover state
export const Hovered: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Domain selector in hover state with border color change',
      },
    },
    pseudo: { hover: true },
  },
};

// Limited domains (custom provider)
export const LimitedDomains: Story = {
  decorators: [
    (Story) => {
      // Mock context with limited domains
      const MockDomainProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
        const [domain, setDomain] = React.useState('general');
        const availableDomains = ['general', 'ml-training', 'hpc'];
        
        return (
          <div style={{ maxWidth: '400px', padding: '20px' }}>
            {React.cloneElement(children as React.ReactElement, {
              context: { domain, setDomain, availableDomains }
            })}
          </div>
        );
      };
      
      return (
        <MockDomainProvider>
          <Story />
        </MockDomainProvider>
      );
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'Domain selector with limited available options (only general, ML training, and HPC)',
      },
    },
  },
};

// Mobile responsive view
export const MobileView: Story = {
  decorators: [
    (Story) => (
      <DomainProvider>
        <div style={{ maxWidth: '320px', padding: '16px' }}>
          <Story />
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'Mobile-responsive domain selector with touch-friendly sizing',
      },
    },
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};

// Tablet view
export const TabletView: Story = {
  decorators: [
    (Story) => (
      <DomainProvider>
        <div style={{ maxWidth: '600px', padding: '20px' }}>
          <Story />
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'Tablet-optimized layout with appropriate sizing',
      },
    },
    viewport: {
      defaultViewport: 'tablet',
    },
  },
};

// Dark theme compatibility
export const DarkTheme: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Dark theme compatibility test for domain selector',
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
  parameters: {
    docs: {
      description: {
        story: 'Comprehensive accessibility test for form controls and labels',
      },
    },
    a11y: {
      config: {
        rules: [
          { id: 'color-contrast', enabled: true },
          { id: 'keyboard', enabled: true },
          { id: 'label', enabled: true },
          { id: 'select-name', enabled: true },
          { id: 'aria-roles', enabled: true },
        ],
      },
    },
  },
};

// Form validation state (error)
export const ValidationError: Story = {
  decorators: [
    (Story) => (
      <DomainProvider>
        <div style={{ maxWidth: '400px', padding: '20px' }}>
          <Story />
          <div style={{ 
            color: '#dc2626', 
            fontSize: '0.75rem', 
            marginTop: '4px',
            display: 'block'
          }}>
            Please select a valid workload domain
          </div>
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'Domain selector with validation error state and error message',
      },
    },
  },
};

// Form validation state (success)
export const ValidationSuccess: Story = {
  decorators: [
    (Story) => (
      <DomainProvider initialDomain="ml-training">
        <div style={{ maxWidth: '400px', padding: '20px' }}>
          <Story />
          <div style={{ 
            color: '#16a34a', 
            fontSize: '0.75rem', 
            marginTop: '4px',
            display: 'block'
          }}>
            ✓ Domain selected successfully
          </div>
        </div>
      </DomainProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'Domain selector with validation success state and confirmation message',
      },
    },
  },
};

// Interactive demo with change logging
export const InteractiveDemo: Story = {
  decorators: [
    (Story) => {
      const [selectedDomain, setSelectedDomain] = React.useState('general');
      
      const handleDomainChange = (domain: string) => {
        setSelectedDomain(domain);
        action('domain-changed')(domain);
      };
      
      return (
        <div style={{ maxWidth: '400px', padding: '20px' }}>
          <Story />
          <div style={{
            marginTop: '16px',
            padding: '12px',
            backgroundColor: '#f3f4f6',
            borderRadius: '6px',
            fontSize: '0.875rem'
          }}>
            <strong>Selected:</strong> {selectedDomain}
            <br />
            <em>Check the Actions panel to see change events</em>
          </div>
        </div>
      );
    },
  ],
  parameters: {
    docs: {
      description: {
        story: 'Interactive demo showing domain selection changes and event logging',
      },
    },
  },
};