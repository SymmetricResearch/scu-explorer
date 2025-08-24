import { useState, useEffect, useCallback, useRef } from 'react';

export interface WEMCoefficient {
  workload_type: string;
  current_value: number;
  recommended_value: number;
  last_updated: string;
  update_reason: string;
  confidence_score: number;
  drift_detected: boolean;
  performance_impact: number;
}

export interface CalibrationHistory {
  timestamp: string;
  trigger_type: 'automatic' | 'manual' | 'drift_detection' | 'scheduled';
  coefficients_updated: number;
  performance_impact: number;
  accuracy_improvement: number;
  status: 'completed' | 'failed' | 'in_progress';
  duration_ms: number;
  error_message?: string;
}

export interface ModelValidationMetrics {
  cross_validation_score: number;
  prediction_accuracy: number;
  bias_score: number;
  variance_score: number;
  last_validation: string;
  validation_status: 'valid' | 'needs_attention' | 'critical';
  model_version: string;
  sample_count: number;
}

export interface CalibrationStatus {
  coefficients: WEMCoefficient[];
  history: CalibrationHistory[];
  validation: ModelValidationMetrics | null;
  system_status: {
    calibration_in_progress: boolean;
    last_successful_calibration: string | null;
    next_scheduled_calibration: string | null;
    drift_alerts_count: number;
  };
}

export interface UseCalibrationStatusOptions {
  autoRefresh?: boolean;
  refreshInterval?: number; // milliseconds
  enableDriftDetection?: boolean;
  onDriftDetected?: (workloadType: string, coefficient: WEMCoefficient) => void;
  onCalibrationComplete?: (history: CalibrationHistory) => void;
}

export const useCalibrationStatus = (options: UseCalibrationStatusOptions = {}) => {
  const {
    autoRefresh = true,
    refreshInterval = 30000, // 30 seconds
    enableDriftDetection = true,
    onDriftDetected,
    onCalibrationComplete
  } = options;

  const [data, setData] = useState<CalibrationStatus>({
    coefficients: [],
    history: [],
    validation: null,
    system_status: {
      calibration_in_progress: false,
      last_successful_calibration: null,
      next_scheduled_calibration: null,
      drift_alerts_count: 0
    }
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const previousCoefficientsRef = useRef<WEMCoefficient[]>([]);

  // Generate mock calibration data
  const generateMockCoefficients = useCallback((): WEMCoefficient[] => {
    const workloadTypes = ['ai.training', 'ai.inference', 'hpc.simulation', 'hpc.modeling', 'data.analytics', 'web.serving', 'database'];
    
    return workloadTypes.map(workload => {
      const currentValue = 0.8 + Math.random() * 0.4; // 0.8 - 1.2
      const recommendedValue = currentValue + (Math.random() - 0.5) * 0.1; // Small adjustment
      const driftDetected = Math.random() < 0.15; // 15% chance of drift
      const performanceImpact = (Math.random() - 0.5) * 10; // -5% to +5%
      
      return {
        workload_type: workload,
        current_value: Math.round(currentValue * 1000) / 1000,
        recommended_value: Math.round(recommendedValue * 1000) / 1000,
        last_updated: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString(), // Last 7 days
        update_reason: driftDetected ? 'Performance drift detected' : 'Scheduled optimization',
        confidence_score: Math.round((0.7 + Math.random() * 0.25) * 100),
        drift_detected: driftDetected,
        performance_impact: Math.round(performanceImpact * 100) / 100
      };
    });
  }, []);

  const generateMockHistory = useCallback((): CalibrationHistory[] => {
    const history: CalibrationHistory[] = [];
    const now = new Date();
    
    for (let i = 0; i < 15; i++) {
      const timestamp = new Date(now.getTime() - (i * 8 * 60 * 60 * 1000)); // Every 8 hours
      const triggerTypes = ['automatic', 'manual', 'drift_detection', 'scheduled'] as const;
      const statuses = ['completed', 'failed'] as const;
      const status = i === 0 && data.system_status.calibration_in_progress 
        ? 'in_progress' 
        : statuses[Math.floor(Math.random() * 2)];
      
      history.push({
        timestamp: timestamp.toISOString(),
        trigger_type: triggerTypes[Math.floor(Math.random() * triggerTypes.length)],
        coefficients_updated: Math.floor(1 + Math.random() * 7),
        performance_impact: Math.round((Math.random() - 0.5) * 10 * 100) / 100, // -5% to +5%
        accuracy_improvement: Math.round(Math.random() * 3 * 100) / 100, // 0% to 3%
        status,
        duration_ms: Math.floor(30000 + Math.random() * 120000), // 30s to 2.5min
        error_message: status === 'failed' ? 'Insufficient training data for some workload types' : undefined
      });
    }
    
    return history;
  }, [data.system_status.calibration_in_progress]);

  const generateMockValidation = useCallback((): ModelValidationMetrics => {
    const accuracy = 85 + Math.random() * 12; // 85-97%
    const bias = Math.random() * 0.1; // 0-10%
    const variance = Math.random() * 0.15; // 0-15%
    
    let status: 'valid' | 'needs_attention' | 'critical' = 'valid';
    if (accuracy < 90 || bias > 0.07 || variance > 0.12) {
      status = 'needs_attention';
    }
    if (accuracy < 85 || bias > 0.1 || variance > 0.15) {
      status = 'critical';
    }
    
    return {
      cross_validation_score: Math.round(accuracy * 10) / 10,
      prediction_accuracy: Math.round(accuracy * 10) / 10,
      bias_score: Math.round(bias * 1000) / 1000,
      variance_score: Math.round(variance * 1000) / 1000,
      last_validation: new Date(Date.now() - Math.random() * 3600000 * 12).toISOString(), // Last 12 hours
      validation_status: status,
      model_version: `v${Math.floor(1 + Math.random() * 10)}.${Math.floor(Math.random() * 20)}`,
      sample_count: Math.floor(10000 + Math.random() * 50000)
    };
  }, []);

  // Detect drift by comparing coefficients
  const detectDrift = useCallback((newCoefficients: WEMCoefficient[]) => {
    if (!enableDriftDetection || previousCoefficientsRef.current.length === 0) {
      return;
    }

    newCoefficients.forEach(newCoeff => {
      const oldCoeff = previousCoefficientsRef.current.find(c => c.workload_type === newCoeff.workload_type);
      
      if (oldCoeff && !oldCoeff.drift_detected && newCoeff.drift_detected) {
        onDriftDetected?.(newCoeff.workload_type, newCoeff);
      }
    });
  }, [enableDriftDetection, onDriftDetected]);

  // Fetch calibration data
  const fetchCalibrationData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // In real implementation:
      // const [coeffsRes, historyRes, validationRes, statusRes] = await Promise.all([
      //   fetch('/v1/calibration/coefficients'),
      //   fetch('/v1/calibration/history?limit=15'),
      //   fetch('/v1/calibration/validation-metrics'),
      //   fetch('/v1/calibration/system-status')
      // ]);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 600));
      
      const coefficients = generateMockCoefficients();
      const history = generateMockHistory();
      const validation = generateMockValidation();
      
      // Detect drift
      detectDrift(coefficients);
      previousCoefficientsRef.current = coefficients;
      
      const driftCount = coefficients.filter(c => c.drift_detected).length;
      
      setData({
        coefficients,
        history,
        validation,
        system_status: {
          calibration_in_progress: history[0]?.status === 'in_progress' || false,
          last_successful_calibration: history.find(h => h.status === 'completed')?.timestamp || null,
          next_scheduled_calibration: new Date(Date.now() + 86400000).toISOString(), // Next day
          drift_alerts_count: driftCount
        }
      });
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch calibration data');
    } finally {
      setLoading(false);
    }
  }, [generateMockCoefficients, generateMockHistory, generateMockValidation, detectDrift]);

  // Update coefficient
  const updateCoefficient = useCallback(async (workloadType: string, newValue: number): Promise<boolean> => {
    try {
      // In real implementation:
      // await fetch(`/v1/calibration/coefficients/${workloadType}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ value: newValue })
      // });
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 300));
      
      setData(prev => ({
        ...prev,
        coefficients: prev.coefficients.map(coeff => 
          coeff.workload_type === workloadType 
            ? { 
                ...coeff, 
                current_value: newValue, 
                last_updated: new Date().toISOString(),
                drift_detected: false // Reset drift flag after manual update
              }
            : coeff
        )
      }));
      
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update coefficient');
      return false;
    }
  }, []);

  // Trigger calibration
  const triggerCalibration = useCallback(async (triggerType: 'manual' | 'automatic' = 'manual'): Promise<boolean> => {
    try {
      // In real implementation:
      // await fetch('/v1/calibration/trigger', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ trigger_type: triggerType })
      // });
      
      // Set calibration in progress
      setData(prev => ({
        ...prev,
        system_status: {
          ...prev.system_status,
          calibration_in_progress: true
        }
      }));
      
      // Simulate calibration time
      setTimeout(async () => {
        const newHistory: CalibrationHistory = {
          timestamp: new Date().toISOString(),
          trigger_type: triggerType,
          coefficients_updated: Math.floor(2 + Math.random() * 5),
          performance_impact: Math.round((Math.random() * 5) * 100) / 100, // 0% to 5% improvement
          accuracy_improvement: Math.round((Math.random() * 2) * 100) / 100, // 0% to 2% improvement
          status: 'completed',
          duration_ms: 45000 + Math.random() * 60000 // 45s to 105s
        };
        
        setData(prev => ({
          ...prev,
          history: [newHistory, ...prev.history.slice(0, 14)],
          system_status: {
            ...prev.system_status,
            calibration_in_progress: false,
            last_successful_calibration: newHistory.timestamp
          }
        }));
        
        onCalibrationComplete?.(newHistory);
        
        // Refresh all data after calibration
        await fetchCalibrationData();
      }, 3000 + Math.random() * 2000); // 3-5 seconds simulation
      
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to trigger calibration');
      setData(prev => ({
        ...prev,
        system_status: {
          ...prev.system_status,
          calibration_in_progress: false
        }
      }));
      return false;
    }
  }, [onCalibrationComplete, fetchCalibrationData]);

  // Get coefficient by workload type
  const getCoefficient = useCallback((workloadType: string): WEMCoefficient | undefined => {
    return data.coefficients.find(c => c.workload_type === workloadType);
  }, [data.coefficients]);

  // Get coefficients with drift
  const getDriftingCoefficients = useCallback((): WEMCoefficient[] => {
    return data.coefficients.filter(c => c.drift_detected);
  }, [data.coefficients]);

  // Check if calibration is needed
  const isCalibrationNeeded = useCallback((): boolean => {
    return data.system_status.drift_alerts_count > 2 || 
           (data.validation?.validation_status === 'needs_attention') ||
           (data.validation?.prediction_accuracy !== undefined && data.validation.prediction_accuracy < 90);
  }, [data.system_status.drift_alerts_count, data.validation]);

  // Initialize data fetch
  useEffect(() => {
    fetchCalibrationData();
  }, [fetchCalibrationData]);

  // Set up auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;
    
    intervalRef.current = setInterval(fetchCalibrationData, refreshInterval);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [autoRefresh, refreshInterval, fetchCalibrationData]);

  return {
    data,
    loading,
    error,
    actions: {
      refresh: fetchCalibrationData,
      updateCoefficient,
      triggerCalibration,
      getCoefficient,
      getDriftingCoefficients,
      isCalibrationNeeded
    }
  };
};

export default useCalibrationStatus;