import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface SFCurveParams {
  k: number;
  C: number;
  baseline: number;
}

interface SFPanelProps {
  params: SFCurveParams;
  workloadType?: string;
  topology?: string;
}

// Generate scaling factor curve data points
const generateCurveData = (params: SFCurveParams, maxNodes: number = 16) => {
  const { k, C, baseline } = params;
  const data = [];
  
  for (let nodes = 1; nodes <= maxNodes; nodes++) {
    // Scaling factor formula: SF = baseline + (1 - baseline) * (1 - e^(-k * sqrt(n)) / C)
    const sqrtNodes = Math.sqrt(nodes);
    const exponential = Math.exp(-k * sqrtNodes);
    const scalingFactor = baseline + (1 - baseline) * (1 - exponential / C);
    
    // Ensure scaling factor doesn't exceed 1.0
    const clampedSF = Math.min(1.0, Math.max(0.0, scalingFactor));
    
    data.push({
      nodes,
      scalingFactor: Number(clampedSF.toFixed(4)),
      efficiency: Number((clampedSF * 100).toFixed(2))
    });
  }
  
  return data;
};

const SFPanel: React.FC<SFPanelProps> = ({ 
  params, 
  workloadType = 'general', 
  topology = 'fat-tree' 
}) => {
  const curveData = generateCurveData(params);
  
  return (
    <div className="sf-panel">
      <div className="sf-panel-header">
        <h3>Scaling Factor Analysis</h3>
        <div className="sf-params">
          <span className="param">k: {params.k}</span>
          <span className="param">C: {params.C}</span>
          <span className="param">Baseline: {params.baseline}</span>
        </div>
        <div className="sf-metadata">
          <span className="workload">Workload: {workloadType}</span>
          <span className="topology">Topology: {topology}</span>
        </div>
      </div>
      
      <div className="sf-chart-container">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart
            data={curveData}
            margin={{
              top: 20,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
            <XAxis 
              dataKey="nodes" 
              label={{ value: 'Number of Nodes', position: 'insideBottom', offset: -5 }}
              stroke="#666"
            />
            <YAxis 
              domain={[0, 1]}
              label={{ value: 'Scaling Factor', angle: -90, position: 'insideLeft' }}
              stroke="#666"
            />
            <Tooltip 
              formatter={(value: number, name: string) => {
                if (name === 'scalingFactor') {
                  return [`${value}`, 'Scaling Factor'];
                }
                return [`${value}%`, 'Efficiency'];
              }}
              labelFormatter={(label) => `Nodes: ${label}`}
              contentStyle={{
                backgroundColor: '#f8f9fa',
                border: '1px solid #dee2e6',
                borderRadius: '4px'
              }}
            />
            <Line 
              type="monotone" 
              dataKey="scalingFactor" 
              stroke="#2563eb" 
              strokeWidth={2}
              dot={{ fill: '#2563eb', strokeWidth: 2, r: 3 }}
              activeDot={{ r: 5, stroke: '#2563eb', strokeWidth: 2, fill: '#ffffff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      
      <div className="sf-insights">
        <div className="insight">
          <strong>Peak Efficiency:</strong> {Math.max(...curveData.map(d => d.efficiency))}% 
          at {curveData[curveData.length - 1].nodes} nodes
        </div>
        <div className="insight">
          <strong>Single Node:</strong> {curveData[0].efficiency}% efficiency (baseline)
        </div>
        <div className="insight">
          <strong>Scaling Quality:</strong> {
            params.k > 2.0 ? 'Excellent' : 
            params.k > 1.5 ? 'Good' : 
            params.k > 1.0 ? 'Moderate' : 'Poor'
          }
        </div>
      </div>
      
      <style>{`
        .sf-panel {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 20px;
          margin: 16px 0;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .sf-panel-header {
          margin-bottom: 20px;
        }
        
        .sf-panel-header h3 {
          margin: 0 0 12px 0;
          color: #1f2937;
          font-size: 1.25rem;
          font-weight: 600;
        }
        
        .sf-params {
          display: flex;
          gap: 16px;
          margin-bottom: 8px;
        }
        
        .param {
          background: #f3f4f6;
          padding: 4px 8px;
          border-radius: 4px;
          font-family: monospace;
          font-size: 0.875rem;
          color: #374151;
        }
        
        .sf-metadata {
          display: flex;
          gap: 16px;
          font-size: 0.875rem;
          color: #6b7280;
        }
        
        .sf-chart-container {
          margin: 20px 0;
        }
        
        .sf-insights {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
        }
        
        .insight {
          font-size: 0.875rem;
          color: #4b5563;
        }
        
        .insight strong {
          color: #1f2937;
        }
        
        @media (max-width: 768px) {
          .sf-params {
            flex-direction: column;
            gap: 8px;
          }
          
          .sf-metadata {
            flex-direction: column;
            gap: 4px;
          }
        }
      `}</style>
    </div>
  );
};

export default SFPanel;