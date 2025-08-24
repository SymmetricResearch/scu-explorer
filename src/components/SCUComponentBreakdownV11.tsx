import { Card, CardHeader, CardContent, Grid, Chip } from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useConfig } from '../contexts/ConfigContext';

export default function SCUComponentBreakdownV11({ components }:{ components: Record<string, number | undefined> }) {
  const { config } = useConfig();
  const configComponents = config?.components || [];
  
  const componentKeys = new Set(Object.keys(components));
  const missing = configComponents.filter(c => !componentKeys.has(c.key)).map(c => c.key);
  const data = configComponents.map(c => ({ name: c.label, value: components[c.key] ?? 0, fill: c.color }));

  return (
    <Card>
      <CardHeader title="Component Breakdown (v1.1)" subheader={missing.length ? `Missing: ${missing.join(', ')}` : `All ${configComponents.length} components present`} />
      <CardContent>
        <Grid container spacing={2}>
          <Grid item xs={12} md={8}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={data}>
                <XAxis dataKey="name" hide />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" isAnimationActive={false}>
                  {data.map((entry, idx) => <Cell key={idx} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Grid>
          <Grid item xs={12} md={4} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {configComponents.map(c => <Chip key={c.key} label={c.label} sx={{ bgcolor: c.color, color: '#000' }} />)}
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}