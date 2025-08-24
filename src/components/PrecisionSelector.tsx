import { FormControl, InputLabel, Select, MenuItem, Chip, Stack } from '@mui/material';
import { useConfig } from '../contexts/ConfigContext';

export function PrecisionSelector({ value, onChange }:{ value?: string; onChange:(v:string)=>void }) {
  const { config } = useConfig();
  const precisions = config?.precisions || [];
  
  return (
    <Stack direction="row" spacing={2}>
      <FormControl fullWidth>
        <InputLabel id="precision">Precision</InputLabel>
        <Select labelId="precision" label="Precision" value={value ?? 'fp32'} onChange={e => onChange(String(e.target.value))}>
          {precisions.map(p => <MenuItem key={p.key} value={p.key}>{p.label}</MenuItem>)}
        </Select>
      </FormControl>
      <Chip label={`x${(precisions.find(p=>p.key===value)?.multiplier ?? 1).toFixed(2)}`} />
    </Stack>
  );
}