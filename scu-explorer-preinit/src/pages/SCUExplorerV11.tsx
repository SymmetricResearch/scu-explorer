import { useState } from 'react';
import { Container, Grid, Paper, Typography, Button, Stack, TextField } from '@mui/material';
import { useFeatureFlags } from '../hooks/useFeatureFlags';
import MIGProfileSelector from '../components/MIGProfileSelector';
import { PrecisionSelector } from '../components/PrecisionSelector';
import { ArchitectureToggle } from '../components/ArchitectureToggle';
import SCUComponentBreakdownV11 from '../components/SCUComponentBreakdownV11';
import { MarketplaceInterface } from '../components/MarketplaceInterface';
import { SCUV11Client } from '../api/scuV11Client';
import type { ResourceRequirementsV11, SCUResponseV11 } from '../types/scuV11';

const client = new SCUV11Client();

export default function SCUExplorerV11() {
  const flags = useFeatureFlags();
  const [vcpu, setVcpu] = useState(4);
  const [memory, setMemory] = useState(16);
  const [gpuType, setGpuType] = useState('NVIDIA A100 80GB');
  const [gpuCount, setGpuCount] = useState(1);
  const [migProfile, setMigProfile] = useState('7g.79gb');
  const [precision, setPrecision] = useState('fp32');
  const [architecture, setArchitecture] = useState<'x86_64'|'arm64'>('x86_64');
  const [result, setResult] = useState<SCUResponseV11 | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const req: ResourceRequirementsV11 = {
        vcpu,
        memory,
        gpu_type: gpuType,
        gpu_count: gpuCount,
        gpu_mig_profile: migProfile,
        precision: precision as any,
        architecture,
        workloadType: 'ml_training'
      };
      const response = await client.calculate(req);
      setResult(response);
    } catch (error) {
      console.error('Calculate error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!flags.SCU_V1_1) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h4" gutterBottom>SCU v1.1 Explorer</Typography>
          <Typography variant="body1" color="text.secondary">
            Advanced v1.1 mode is currently disabled by policy.
          </Typography>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h3" gutterBottom>SCU v1.1 Explorer</Typography>
      
      <Grid container spacing={3}>
        {/* Configuration Panel */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>Resource Configuration</Typography>
            
            <Stack spacing={3}>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="vCPU"
                  type="number"
                  value={vcpu}
                  onChange={e => setVcpu(Number(e.target.value))}
                  fullWidth
                />
                <TextField
                  label="Memory (GB)"
                  type="number"
                  value={memory}
                  onChange={e => setMemory(Number(e.target.value))}
                  fullWidth
                />
              </Stack>

              {flags.MIG_PROFILES && (
                <MIGProfileSelector
                  gpuType={gpuType}
                  gpuCount={gpuCount}
                  migProfile={migProfile}
                  onChange={({ gpuType: newGpuType, gpuCount: newGpuCount, migProfile: newMigProfile }) => {
                    if (newGpuType !== undefined) setGpuType(newGpuType);
                    if (newGpuCount !== undefined) setGpuCount(newGpuCount);
                    if (newMigProfile !== undefined) setMigProfile(newMigProfile);
                  }}
                />
              )}

              {flags.PRECISION_CONTROLS && (
                <PrecisionSelector value={precision} onChange={setPrecision} />
              )}

              {flags.ARCHITECTURE_TOGGLES && (
                <Stack>
                  <Typography variant="subtitle2" gutterBottom>Architecture</Typography>
                  <ArchitectureToggle value={architecture} onChange={setArchitecture} />
                </Stack>
              )}

              <Button 
                variant="contained" 
                size="large" 
                onClick={handleCalculate}
                disabled={loading}
                fullWidth
              >
                {loading ? 'Calculating...' : 'Calculate SCU v1.1'}
              </Button>
            </Stack>
          </Paper>
        </Grid>

        {/* Results Panel */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>Results</Typography>
            
            {result ? (
              <Stack spacing={2}>
                <Typography variant="h6">
                  Effective SCU: {result.effectiveScuV1.toFixed(2)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Base SCU: {result.baseScuV1.toFixed(2)} | 
                  Spec: {result.specVersion} | 
                  Coeffs: {result.coeffVersion}
                </Typography>
                
                <MarketplaceInterface result={result} provider="aws" />
              </Stack>
            ) : (
              <Typography variant="body1" color="text.secondary">
                Configure resources and click Calculate to see results
              </Typography>
            )}
          </Paper>
        </Grid>

        {/* Component Breakdown */}
        {result && flags.COMPONENT_BREAKDOWN && (
          <Grid item xs={12}>
            <SCUComponentBreakdownV11 components={result.components} />
          </Grid>
        )}
      </Grid>
    </Container>
  );
}