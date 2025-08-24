import type { Meta, StoryObj } from '@storybook/react';
import ProvenanceCard from './ProvenanceCard';

const meta: Meta<typeof ProvenanceCard> = {
  title: 'Components/ProvenanceCard',
  component: ProvenanceCard,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Enhanced provenance card showing model lineage, cryptographic hashes, and trust indicators',
      },
    },
  },
  argTypes: {
    compact: {
      control: 'boolean',
      description: 'Display compact version',
    },
    showTrustBadges: {
      control: 'boolean',
      description: 'Show trust verification badges',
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

// Default full view with high trust
export const Default: Story = {
  args: {
    compact: false,
    showTrustBadges: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Full provenance display with trust badges and verification status',
      },
    },
  },
};

// Compact view for sidebars
export const Compact: Story = {
  args: {
    compact: true,
    showTrustBadges: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Compact version suitable for sidebars and tight spaces',
      },
    },
    layout: 'padded',
  },
};

// No trust badges
export const NoTrustBadges: Story = {
  args: {
    compact: false,
    showTrustBadges: false,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Provenance display without trust badges for minimal UI',
      },
    },
  },
};

// Loading state simulation
export const Loading: Story = {
  args: {
    compact: false,
    showTrustBadges: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Loading state while fetching provenance data',
      },
    },
    mockData: {
      loading: true,
    },
  },
};

// Error state simulation  
export const Error: Story = {
  args: {
    compact: false,
    showTrustBadges: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Error state when provenance data cannot be loaded',
      },
    },
    mockData: {
      error: 'Failed to load provenance information',
    },
  },
};

// Academic tier
export const AcademicTier: Story = {
  args: {
    compact: false,
    showTrustBadges: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Provenance for academic research with educational pricing tier',
      },
    },
    mockData: {
      compliance_tier: 'ACADEMIC',
      trust_score: 0.96,
    },
  },
};

// Enterprise tier with high security
export const EnterpriseTier: Story = {
  args: {
    compact: false,
    showTrustBadges: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Enterprise-grade provenance with enhanced verification',
      },
    },
    mockData: {
      compliance_tier: 'ENT',
      trust_score: 0.99,
      verification_status: {
        hash_verified: true,
        signature_valid: true,
        source_authenticated: true,
        reproducible: true,
      },
    },
  },
};

// Lower trust score scenario
export const CautionTrust: Story = {
  args: {
    compact: false,
    showTrustBadges: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Lower trust score scenario requiring attention',
      },
    },
    mockData: {
      trust_score: 0.82,
      verification_status: {
        hash_verified: true,
        signature_valid: true,
        source_authenticated: false,
        reproducible: true,
      },
    },
  },
};

// Mobile viewport test
export const MobileViewport: Story = {
  args: {
    compact: false,
    showTrustBadges: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Responsive design test on mobile viewport',
      },
    },
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};

// Accessibility test
export const AccessibilityTest: Story = {
  args: {
    compact: false,
    showTrustBadges: true,
    className: '',
  },
  parameters: {
    docs: {
      description: {
        story: 'Test accessibility features including keyboard navigation and screen readers',
      },
    },
    a11y: {
      config: {
        rules: [
          { id: 'color-contrast', enabled: true },
          { id: 'keyboard-navigation', enabled: true },
          { id: 'button-name', enabled: true },
          { id: 'link-name', enabled: true },
        ],
      },
    },
  },
};

// Dark theme compatibility
export const DarkTheme: Story = {
  args: {
    compact: false,
    showTrustBadges: true,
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