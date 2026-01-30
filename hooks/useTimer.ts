import { useState, useEffect, useCallback } from 'react';

export const useTimer = (initialTime: number, isActive: boolean) => {
  const [time, setTime] = useState(initialTime);
  
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    if (isActive && time > 0) {
      interval = setInterval(() => {
        setTime(prev => prev - 1);
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isActive, time]);

  const reset = useCallback((newTime: number = initialTime) => {
    setTime(newTime);
  }, [initialTime]);

  const adjust = useCallback((adjustment: number) => {
    setTime(prev => Math.max(0, prev + adjustment));
  }, []);

  return { time, setTime, reset, adjust };
};
