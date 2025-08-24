import { useState, useEffect, useCallback, useRef } from 'react';

export interface PredictionAccuracyData {
  timestamp: string;
  predicted_scu: number;
  actual_scu: number;
  accuracy_percentage: number;
  error_margin: number;
  provider: string;
  workload_type: string;
  confidence_interval: {
    lower_bound: number;
    upper_bound: number;
  };
  prediction_features: {
    vcpu: number;
    memory: number;
    gpu_count: number;
    workload_complexity: number;
  };
}

export interface AccuracyMetrics {
  overall_accuracy: number;
  provider_breakdown: {
    [provider: string]: {
      accuracy: number;
      sample_count: number;
      avg_error: number;
      trend: 'improving' | 'degrading' | 'stable';
    };
  };
  workload_breakdown: {
    [workload: string]: {
      accuracy: number;
      sample_count: number;
      avg_error: number;
      complexity_score: number;
    };
  };
  recent_trend: 'improving' | 'degrading' | 'stable';
  prediction_confidence: number;
  last_updated: string;
}

export interface PredictionFeedbackFilters {
  timeRange?: '1h' | '6h' | '24h' | '7d' | '30d';
  provider?: string;
  workloadType?: string;
  accuracyThreshold?: number; // Minimum accuracy to include
  confidenceThreshold?: number; // Minimum confidence to include
}

export interface UsePredictionFeedbackOptions {
  filters?: PredictionFeedbackFilters;
  autoRefresh?: boolean;
  refreshInterval?: number; // milliseconds
  onAccuracyDrop?: (accuracy: number, threshold: number) => void;
  onProviderIssue?: (provider: string, accuracy: number) => void;
}

export const usePredictionFeedback = (options: UsePredictionFeedbackOptions = {}) => {
  const {
    filters = { timeRange: '24h' },
    autoRefresh = true,
    refreshInterval = 30000, // 30 seconds
    onAccuracyDrop,
    onProviderIssue
  } = options;

  const [predictionData, setPredictionData] = useState<PredictionAccuracyData[]>([]);
  const [accuracyMetrics, setAccuracyMetrics] = useState<AccuracyMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const previousAccuracyRef = useRef<number>(0);

  // Generate mock prediction data
  const generateMockData = useCallback((): PredictionAccuracyData[] => {
    const providers = ['AWS', 'Azure', 'GCP', 'On-Premise'];
    const workloadTypes = ['ai.training', 'ai.inference', 'hpc.simulation', 'data.analytics', 'web.serving'];
    const data: PredictionAccuracyData[] = [];
    
    // Generate historical data points based on time range
    const dataPoints = filters.timeRange === '1h' ? 12 : 
                      filters.timeRange === '6h' ? 36 :
                      filters.timeRange === '24h' ? 48 :
                      filters.timeRange === '7d' ? 168 : 
                      filters.timeRange === '30d' ? 720 : 48;
    
    const now = new Date();
    const intervalMinutes = filters.timeRange === '1h' ? 5 :
                           filters.timeRange === '6h' ? 10 :
                           filters.timeRange === '24h' ? 30 :
                           filters.timeRange === '7d' ? 60 :
                           filters.timeRange === '30d' ? 240 : 30;
    
    for (let i = dataPoints - 1; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - (i * intervalMinutes * 60000));
      
      providers.forEach(provider => {
        workloadTypes.forEach(workloadType => {
          // Skip if filters don't match
          if (filters.provider && filters.provider !== 'all' && filters.provider !== provider) return;
          if (filters.workloadType && filters.workloadType !== 'all' && filters.workloadType !== workloadType) return;
          
          // Simulate prediction vs actual with some variance and trends
          const baseScu = 50 + Math.random() * 100;
          
          // Different providers have different base accuracy levels
          let baseAccuracy = 0.85 + Math.random() * 0.12; // 85-97%
          if (provider === 'AWS') baseAccuracy += 0.02; // AWS slightly better
          if (provider === 'On-Premise') baseAccuracy -= 0.03; // On-premise slightly worse
          
          // Different workloads have different prediction difficulty
          if (workloadType === 'ai.training') baseAccuracy -= 0.05; // AI training harder to predict
          if (workloadType === 'web.serving') baseAccuracy += 0.03; // Web serving easier to predict
          
          const actualScu = baseScu * (0.9 + Math.random() * 0.2);
          const accuracy = Math.max(0.7, Math.min(0.99, baseAccuracy + (Math.random() - 0.5) * 0.1));
          const predictedScu = actualScu / accuracy;
          const confidence = 0.8 + Math.random() * 0.15; // 80-95%
          
          // Apply confidence and accuracy thresholds
          if (filters.accuracyThreshold && accuracy * 100 < filters.accuracyThreshold) return;
          if (filters.confidenceThreshold && confidence * 100 < filters.confidenceThreshold) return;
          
          const vcpu = Math.floor(2 + Math.random() * 30);
          const memory = Math.floor(8 + Math.random() * 120);
          const gpuCount = workloadType.includes('ai') ? Math.floor(Math.random() * 8) : 0;
          
          data.push({
            timestamp: timestamp.toISOString(),
            predicted_scu: Math.round(predictedScu * 100) / 100,
            actual_scu: Math.round(actualScu * 100) / 100,
            accuracy_percentage: Math.round(accuracy * 100 * 100) / 100,
            error_margin: Math.abs(predictedScu - actualScu),
            provider,
            workload_type: workloadType,
            confidence_interval: {
              lower_bound: Math.round((actualScu * 0.85) * 100) / 100,
              upper_bound: Math.round((actualScu * 1.15) * 100) / 100
            },
            prediction_features: {
              vcpu,
              memory,
              gpu_count: gpuCount,
              workload_complexity: Math.round((Math.random() * 10) * 100) / 100
            }
          });
        });
      });
    }
    
    return data;
  }, [filters]);

  // Calculate comprehensive accuracy metrics
  const calculateAccuracyMetrics = useCallback((data: PredictionAccuracyData[]): AccuracyMetrics => {
    if (data.length === 0) {
      return {
        overall_accuracy: 0,
        provider_breakdown: {},
        workload_breakdown: {},
        recent_trend: 'stable',
        prediction_confidence: 0,
        last_updated: new Date().toISOString()
      };
    }

    // Overall accuracy
    const overallAccuracy = data.reduce((sum, point) => sum + point.accuracy_percentage, 0) / data.length;

    // Provider breakdown
    const providerBreakdown: AccuracyMetrics['provider_breakdown'] = {};
    const providers = Array.from(new Set(data.map(d => d.provider)));
    
    providers.forEach(provider => {
      const providerData = data.filter(d => d.provider === provider);
      const accuracy = providerData.reduce((sum, point) => sum + point.accuracy_percentage, 0) / providerData.length;
      const avgError = providerData.reduce((sum, point) => sum + point.error_margin, 0) / providerData.length;
      
      // Calculate trend for provider
      const splitPoint = Math.floor(providerData.length * 0.7);
      const recentData = providerData.slice(splitPoint);
      const earlierData = providerData.slice(0, splitPoint);
      
      const recentAccuracy = recentData.length > 0 
        ? recentData.reduce((sum, point) => sum + point.accuracy_percentage, 0) / recentData.length
        : accuracy;
      const earlierAccuracy = earlierData.length > 0
        ? earlierData.reduce((sum, point) => sum + point.accuracy_percentage, 0) / earlierData.length
        : accuracy;
      
      const trendDiff = recentAccuracy - earlierAccuracy;
      const trend = trendDiff > 1 ? 'improving' : trendDiff < -1 ? 'degrading' : 'stable';
      
      providerBreakdown[provider] = {
        accuracy: Math.round(accuracy * 100) / 100,
        sample_count: providerData.length,
        avg_error: Math.round(avgError * 100) / 100,
        trend
      };
      
      // Check for provider issues
      if (accuracy < 85 && onProviderIssue) {
        onProviderIssue(provider, accuracy);
      }
    });

    // Workload breakdown
    const workloadBreakdown: AccuracyMetrics['workload_breakdown'] = {};
    const workloadTypes = Array.from(new Set(data.map(d => d.workload_type)));
    
    workloadTypes.forEach(workload => {
      const workloadData = data.filter(d => d.workload_type === workload);
      const accuracy = workloadData.reduce((sum, point) => sum + point.accuracy_percentage, 0) / workloadData.length;
      const avgError = workloadData.reduce((sum, point) => sum + point.error_margin, 0) / workloadData.length;
      const complexityScore = workloadData.reduce((sum, point) => sum + point.prediction_features.workload_complexity, 0) / workloadData.length;
      
      workloadBreakdown[workload] = {
        accuracy: Math.round(accuracy * 100) / 100,
        sample_count: workloadData.length,
        avg_error: Math.round(avgError * 100) / 100,
        complexity_score: Math.round(complexityScore * 100) / 100
      };
    });

    // Overall trend calculation
    const splitPoint = Math.floor(data.length * 0.75);
    const recentData = data.slice(splitPoint);
    const earlierData = data.slice(0, splitPoint);
    
    const recentAccuracy = recentData.length > 0 
      ? recentData.reduce((sum, point) => sum + point.accuracy_percentage, 0) / recentData.length
      : overallAccuracy;
    const earlierAccuracy = earlierData.length > 0
      ? earlierData.reduce((sum, point) => sum + point.accuracy_percentage, 0) / earlierData.length
      : overallAccuracy;
    
    const trendDiff = recentAccuracy - earlierAccuracy;
    const recent_trend = trendDiff > 2 ? 'improving' : trendDiff < -2 ? 'degrading' : 'stable';

    // Check for accuracy drop
    if (overallAccuracy < 85 && onAccuracyDrop) {
      onAccuracyDrop(overallAccuracy, 85);
    }

    return {
      overall_accuracy: Math.round(overallAccuracy * 100) / 100,
      provider_breakdown: providerBreakdown,
      workload_breakdown: workloadBreakdown,
      recent_trend,
      prediction_confidence: Math.min(95, Math.max(60, overallAccuracy - 5)), // Conservative confidence
      last_updated: new Date().toISOString()
    };
  }, [onAccuracyDrop, onProviderIssue]);

  // Fetch prediction data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // In real implementation:
      // const queryParams = new URLSearchParams({
      //   range: filters.timeRange || '24h',
      //   provider: filters.provider || 'all',
      //   workload: filters.workloadType || 'all',
      //   accuracy_threshold: filters.accuracyThreshold?.toString() || '0',
      //   confidence_threshold: filters.confidenceThreshold?.toString() || '0'
      // });
      // const response = await fetch(`/v1/telemetry/prediction-feedback?${queryParams}`);
      // const data = await response.json();
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const mockData = generateMockData();
      const metrics = calculateAccuracyMetrics(mockData);
      
      setPredictionData(mockData);
      setAccuracyMetrics(metrics);
      
      // Track accuracy changes
      if (previousAccuracyRef.current > 0) {
        const accuracyChange = metrics.overall_accuracy - previousAccuracyRef.current;
        if (Math.abs(accuracyChange) > 5) { // 5% change threshold
          console.log(`Prediction accuracy ${accuracyChange > 0 ? 'improved' : 'degraded'} by ${Math.abs(accuracyChange).toFixed(1)}%`);
        }
      }
      previousAccuracyRef.current = metrics.overall_accuracy;
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch prediction feedback data');
      console.error('Prediction feedback fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [generateMockData, calculateAccuracyMetrics]);

  // Get accuracy for specific provider
  const getProviderAccuracy = useCallback((provider: string): number | null => {
    return accuracyMetrics?.provider_breakdown[provider]?.accuracy || null;
  }, [accuracyMetrics]);

  // Get accuracy for specific workload
  const getWorkloadAccuracy = useCallback((workloadType: string): number | null => {
    return accuracyMetrics?.workload_breakdown[workloadType]?.accuracy || null;
  }, [accuracyMetrics]);

  // Get recent predictions
  const getRecentPredictions = useCallback((count: number = 10): PredictionAccuracyData[] => {
    return predictionData.slice(-count);
  }, [predictionData]);

  // Get predictions with low accuracy
  const getLowAccuracyPredictions = useCallback((threshold: number = 80): PredictionAccuracyData[] => {
    return predictionData.filter(p => p.accuracy_percentage < threshold);
  }, [predictionData]);

  // Check if accuracy is declining
  const isAccuracyDeclining = useCallback((): boolean => {
    return (accuracyMetrics?.recent_trend === 'degrading') || 
           ((accuracyMetrics?.overall_accuracy || 100) < 85);
  }, [accuracyMetrics]);

  // Initialize data fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Set up auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;
    
    intervalRef.current = setInterval(fetchData, refreshInterval);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [autoRefresh, refreshInterval, fetchData]);

  return {
    predictionData,
    accuracyMetrics,
    loading,
    error,
    actions: {
      refresh: fetchData,
      getProviderAccuracy,
      getWorkloadAccuracy,
      getRecentPredictions,
      getLowAccuracyPredictions,
      isAccuracyDeclining
    }
  };
};

export default usePredictionFeedback;