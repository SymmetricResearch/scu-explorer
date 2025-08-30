import { useEffect, useRef } from 'react';

/**
 * Debounced effect hook to prevent rapid API calls during slider interactions.
 * 
 * @param fn - Function to execute after debounce delay
 * @param deps - Dependencies to watch for changes
 * @param delay - Debounce delay in milliseconds (default: 200ms)
 */
export function useDebouncedEffect(fn: () => void, deps: any[], delay = 200) {
  const timeout = useRef<number | undefined>();
  
  useEffect(() => {
    // Clear previous timeout
    if (timeout.current) {
      window.clearTimeout(timeout.current);
    }
    
    // Set new timeout
    timeout.current = window.setTimeout(fn, delay);
    
    // Cleanup function
    return () => {
      if (timeout.current) {
        window.clearTimeout(timeout.current);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}