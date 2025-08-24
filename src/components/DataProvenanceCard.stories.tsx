import type { Meta, StoryObj } from '@storybook/react';
import DataProvenanceCard from './DataProvenanceCard';

const meta: Meta<typeof DataProvenanceCard> = {
  title: 'Components/DataProvenanceCard',
  component: DataProvenanceCard,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Data provenance card showing source information and validation links',
      },
    },
  },
  argTypes: {
    source: {
      control: 'text',
      description: 'Data source identifier',
    },
    lastUpdated: {
      control: 'text',
      description: 'Last update timestamp',
    },
    validationUrl: {
      control: 'text',
      description: 'URL for data validation',
    },
    confidence: {
      control: { type: 'range', min: 0, max: 100, step: 1 },
      description: 'Confidence score (0-100)',
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

// Default state with typical data
export const Default: Story = {
  args: {
    source: 'AWS EC2 Public Dataset',
    lastUpdated: '2025-08-06T10:30:00Z',
    validationUrl: 'https://validation.scu-research.com/aws-ec2-pricing',
    confidence: 95,
  },
  parameters: {
    docs: {
      description: {
        story: 'Standard data provenance display with high confidence score',
      },
    },
  },
};

// Low confidence data
export const LowConfidence: Story = {
  args: {
    source: 'Third-party pricing API',
    lastUpdated: '2025-08-05T14:22:00Z',
    validationUrl: 'https://validation.scu-research.com/third-party-pricing',
    confidence: 67,
  },
  parameters: {
    docs: {
      description: {
        story: 'Data with lower confidence score indicating potential inaccuracy',
      },
    },
  },
};

// Stale data warning
export const StaleData: Story = {
  args: {
    source: 'GCP Compute Engine API',
    lastUpdated: '2025-07-28T09:15:00Z',
    validationUrl: 'https://validation.scu-research.com/gcp-compute',
    confidence: 88,
  },
  parameters: {
    docs: {
      description: {
        story: 'Data that may be stale (over a week old)',
      },
    },
  },
};

// Maximum confidence
export const MaxConfidence: Story = {
  args: {
    source: 'Azure Resource Manager API',
    lastUpdated: '2025-08-07T08:45:00Z',
    validationUrl: 'https://validation.scu-research.com/azure-rm',
    confidence: 100,
  },
  parameters: {
    docs: {
      description: {
        story: 'Data with maximum confidence and recent update',
      },
    },
  },
};

// Validation link accessibility
export const AccessibilityTest: Story = {
  args: {
    source: 'Multi-cloud pricing index',
    lastUpdated: '2025-08-07T07:00:00Z',
    validationUrl: 'https://validation.scu-research.com/multi-cloud',
    confidence: 92,
  },
  parameters: {
    docs: {
      description: {
        story: 'Test accessibility of validation links and screen reader compatibility',
      },
    },
    a11y: {
      config: {
        rules: [
          { id: 'link-purpose', enabled: true },
          { id: 'link-accessibility', enabled: true },
          { id: 'color-contrast', enabled: true },
        ],
      },
    },
  },
};

// No validation URL (edge case)
export const NoValidationUrl: Story = {
  args: {
    source: 'Internal calculation',
    lastUpdated: '2025-08-07T08:00:00Z',
    validationUrl: '',
    confidence: 85,
  },
  parameters: {
    docs: {
      description: {
        story: 'Edge case: provenance card without validation URL',
      },
    },
  },
};