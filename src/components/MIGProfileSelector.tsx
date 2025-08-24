import { Box, Stack, FormControl, InputLabel, Select, MenuItem, Slider, Tooltip, Typography } from '@mui/material';
import { useConfig } from '../contexts/ConfigContext';

export interface MigProps {
  gpuType: string;
  gpuCount: number;
  migProfile?: string;
  onChange: (next: { gpuType?: string; gpuCount?: number; migProfile?: string }) => void;
}

export default function MIGProfileSelector({ gpuType, gpuCount, migProfile, onChange }: MigProps) {
  const { config } = useConfig();
  
  const gpuTypes = config?.gpuTypes || {};
  const availableGpuTypes = Object.keys(gpuTypes);
  const profiles = gpuType && gpuTypes[gpuType] ? gpuTypes[gpuType] : [];

  return (
    <Stack spacing={2}>
      <FormControl fullWidth>
        <InputLabel id="gpu-type">GPU Type</InputLabel>
        <Select labelId="gpu-type" label="GPU Type" value={gpuType ?? ''} onChange={e => onChange({ gpuType: String(e.target.value) })}>
          {availableGpuTypes.map(type => (
            <MenuItem key={type} value={type}>{type}</MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl fullWidth disabled={!gpuType}>
        <InputLabel id="mig-profile">MIG Profile</InputLabel>
        <Select labelId="mig-profile" label="MIG Profile" value={migProfile ?? ''} onChange={e => onChange({ migProfile: String(e.target.value) })}>
          {profiles.map(profile => (
            <Tooltip key={profile.key} title={`${profile.label} • Compute: ${(profile.compute_fraction * 100).toFixed(1)}% • VRAM: ${(profile.vram_fraction * 100).toFixed(1)}%`}>
              <MenuItem value={profile.key}>{profile.label}</MenuItem>
            </Tooltip>
          ))}
        </Select>
      </FormControl>

      <Box>
        <Typography gutterBottom>GPU Count: {gpuCount}</Typography>
        <Slider min={0} max={8} step={1} value={gpuCount} onChange={(_, v) => onChange({ gpuCount: Number(v) })}/>
      </Box>
    </Stack>
  );
}