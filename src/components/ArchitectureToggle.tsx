import { ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { useConfig } from '../contexts/ConfigContext';

export function ArchitectureToggle({ value, onChange }:{ value:'x86_64'|'arm64'; onChange:(v:'x86_64'|'arm64')=>void }) {
  const { config } = useConfig();
  const architectures = config?.architectures || [];
  
  return (
    <ToggleButtonGroup
      value={value}
      exclusive
      onChange={(_, v) => v && onChange(v)}
      aria-label="architecture"
    >
      {architectures.map(arch => (
        <Tooltip key={arch.key} title={`${arch.label} • ratio ${arch.ratio.toFixed(2)}`}>
          <ToggleButton value={arch.key}>{arch.label}</ToggleButton>
        </Tooltip>
      ))}
    </ToggleButtonGroup>
  );
}