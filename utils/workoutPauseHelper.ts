/**
 * Utility functions for workout pause/resume functionality
 */

/**
 * Calculate the next midnight timestamp (start of next day)
 */
export const getNextMidnight = (): Date => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow;
};

/**
 * Check if a paused workout has expired
 */
export const isPausedWorkoutExpired = (expiresAt: string): boolean => {
  return new Date(expiresAt) < new Date();
};

/**
 * Format the paused time in a human-readable format
 */
export const formatPausedTime = (pausedAt: string): string => {
  const paused = new Date(pausedAt);
  const now = new Date();
  const diffMs = now.getTime() - paused.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  return `${diffHours}h ago`;
};
