import { Button, Stack } from '@mui/material';
import type { SCUResponseV11 } from '../types/scuV11';

const EX_SIM_URL = 'http://localhost:3000/dashboard';

export function MarketplaceInterface({ result, provider }:{ result: SCUResponseV11; provider: string }) {
  const openExchangeSim = () => {
    const params = new URLSearchParams({
      effective_scu: String(result.effectiveScuV1),
      coeff: result.coeffVersion,
      provider,
      components: JSON.stringify(result.components)
    });
    window.open(`${EX_SIM_URL}?${params.toString()}`, '_blank', 'noopener');
  };

  const postMessage = () => {
    const payload = {
      type: 'SCU_V11_CONTEXT',
      provider,
      spec: result.specVersion,
      coeffVersion: result.coeffVersion,
      effectiveScu: result.effectiveScuV1,
      components: result.components
    };
    // optional richer bridge
    window.open(EX_SIM_URL, '_blank', 'noopener');
    setTimeout(() => window.postMessage(payload, '*'), 750);
  };

  return (
    <Stack direction="row" spacing={2}>
      <Button variant="contained" onClick={openExchangeSim}>View in Exchange Sim</Button>
      <Button variant="outlined" onClick={postMessage}>Send Context (postMessage)</Button>
    </Stack>
  );
}