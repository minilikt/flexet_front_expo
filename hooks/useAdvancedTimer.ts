import { useState, useEffect, useCallback } from 'react';

export const useAdvancedTimer = (initialTime: number, isActive: boolean) => {
  const [time, setTime] = useState(initialTime);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let interval: number;
    
    if (isActive && isRunning && time > 0) {
      interval = window.setInterval(() => {
        setTime(prev => prev - 1);
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isActive, isRunning, time]);

  const pause = useCallback(() => setIsRunning(false), []);
  const resume = useCallback(() => setIsRunning(true), []);
  const reset = useCallback((newTime: number = initialTime) => {
    setTime(newTime);
    setIsRunning(true);
  }, [initialTime]);

  return { time, isRunning, pause, resume, reset };
};