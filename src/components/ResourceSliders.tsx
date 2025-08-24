import React, { useEffect, useState, useCallback } from 'react';
import { useAppDispatch } from '../hooks/redux';
import { calculateScuV11 } from '../store/slices/scuSlice';
import { debounce } from '../utils/debounce';

interface ResourceRequirements {
  vcpu: number;
  memory: number;
  workloadType?: string;
}

interface ResourceSlidersProps {
  onRequirementsChange: (reqs: ResourceRequirements) => void;
  requirements: ResourceRequirements;
}

const ResourceSliders: React.FC<ResourceSlidersProps> = ({ 
  onRequirementsChange, 
  requirements 
}) => {
  const dispatch = useAppDispatch();
  const [localReqs, setLocalReqs] = useState<ResourceRequirements>(requirements);

  // Debounced function to dispatch API call
  const debouncedDispatch = useCallback(
    debounce((reqs: ResourceRequirements) => {
      console.log('🔄 Dispatching SCU calculation for:', reqs);
      dispatch(calculateScuV11(reqs));
    }, 250), // 250ms debounce to prevent API flooding
    [dispatch]
  );

  // Effect to trigger API call when requirements change
  useEffect(() => {
    console.log('📊 Requirements changed:', localReqs);
    onRequirementsChange(localReqs);
    debouncedDispatch(localReqs);
  }, [localReqs, onRequirementsChange, debouncedDispatch]);

  const handleVcpuChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newVcpu = parseFloat(event.target.value);
    setLocalReqs(prev => ({ ...prev, vcpu: newVcpu }));
  };

  const handleMemoryChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newMemory = parseFloat(event.target.value);
    setLocalReqs(prev => ({ ...prev, memory: newMemory }));
  };

  const handleWorkloadTypeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newWorkloadType = event.target.value;
    setLocalReqs(prev => ({ ...prev, workloadType: newWorkloadType }));
  };

  return (
    <div className="resource-sliders">
      <h3>Resource Configuration</h3>
      
      <div className="slider-group">
        <label htmlFor="vcpu-slider">
          vCPU: <span data-testid="vcpu-value">{localReqs.vcpu}</span>
        </label>
        <input
          id="vcpu-slider"
          name="vcpu"
          type="range"
          min="1"
          max="32"
          step="0.5"
          value={localReqs.vcpu}
          onChange={handleVcpuChange}
          className="resource-slider"
        />
      </div>

      <div className="slider-group">
        <label htmlFor="memory-slider">
          Memory: <span data-testid="memory-value">{localReqs.memory}</span> GB
        </label>
        <input
          id="memory-slider"
          name="memory"
          type="range"
          min="1"
          max="128"
          step="1"
          value={localReqs.memory}
          onChange={handleMemoryChange}
          className="resource-slider"
        />
      </div>

      <div className="slider-group">
        <label htmlFor="workload-selector">Workload Type:</label>
        <select
          id="workload-selector"
          value={localReqs.workloadType || 'general'}
          onChange={handleWorkloadTypeChange}
          className="workload-selector"
        >
          <option value="general">General Compute</option>
          <option value="memory-optimized">Memory Optimized</option>
          <option value="cpu-optimized">CPU Optimized</option>
          <option value="gpu-compute">GPU Compute</option>
        </select>
      </div>
    </div>
  );
};

export default ResourceSliders;