import { useState, useEffect } from 'react';
import { z } from 'zod';
import { API_BASE_URL } from '../config';

// Zod schema for SF curve parameters
const SFCurveResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  k: z.number(),
  C: z.number(),
  baseline: z.number(),
  workload_type: z.string(),
  topology: z.string(),
  nodes: z.number()
});

export type SFCurveResponse = z.infer<typeof SFCurveResponseSchema>;

export interface SFCurveRequest {
  workload_type: string;
  topology?: string;
  nodes?: number;
}

export interface SFCurveParams {
  k: number;
  C: number;
  baseline: number;
}

export interface UseScalingFactorResult {
  params: SFCurveParams | null;
  loading: boolean;
  error: string | null;
  fetchParams: (request: SFCurveRequest) => Promise<void>;
}

// API_BASE_URL now imported from config

export const useScalingFactor = (): UseScalingFactorResult => {
  const [params, setParams] = useState<SFCurveParams | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchParams = async (request: SFCurveRequest) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/v1/sf_curve_params`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workload_type: request.workload_type,
          topology: request.topology || 'fat-tree',
          nodes: request.nodes || 1
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Validate response with Zod
      const validatedData = SFCurveResponseSchema.parse(data);
      
      setParams({
        k: validatedData.k,
        C: validatedData.C,
        baseline: validatedData.baseline
      });

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Error fetching SF curve parameters:', err);
    } finally {
      setLoading(false);
    }
  };

  // Default parameters for immediate UI display
  useEffect(() => {
    if (!params) {
      setParams({
        k: 1.8,
        C: 4.5,
        baseline: 0.92
      });
    }
  }, [params]);

  return {
    params,
    loading,
    error,
    fetchParams
  };
};

// Convenience hook that automatically fetches based on domain changes
export const useScalingFactorForDomain = (
  domain: string,
  topology: string = 'fat-tree',
  nodes: number = 4
): UseScalingFactorResult => {
  const scalingFactor = useScalingFactor();

  useEffect(() => {
    if (domain) {
      scalingFactor.fetchParams({
        workload_type: domain,
        topology,
        nodes
      });
    }
  }, [domain, topology, nodes]);

  return scalingFactor;
};