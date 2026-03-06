import { useSQLiteContext } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';
import { syncService } from '@/services/syncService';
import { useEffect, useState, useCallback } from 'react';

export function useLocalData() {
  const db = useSQLiteContext();

  const getProfile = useCallback(async () => {
    return localDbService.getUserProfile(db);
  }, [db]);

  const getPlans = useCallback(async () => {
    return localDbService.getWorkoutPlans(db);
  }, [db]);

  const getActiveSession = useCallback(async () => {
    return localDbService.getActiveSession(db);
  }, [db]);

  const getAnalytics = useCallback(
    async (key: string) => {
      return localDbService.getAnalytics(db, key);
    },
    [db]
  );

  const sync = useCallback(async () => {
    return syncService.syncAll(db);
  }, [db]);

  const getActivePlan = useCallback(async () => {
    return localDbService.getActiveWorkoutPlan(db);
  }, [db]);

  const searchExercises = useCallback(
    async (query: string) => {
      return localDbService.searchExercisesLocally(db, query);
    },
    [db]
  );

  const getExerciseById = useCallback(
    async (id: string) => {
      return localDbService.getExerciseById(db, id);
    },
    [db]
  );

  // Phase 1: Critical data getters
  const getPersonalRecords = useCallback(async () => {
    return localDbService.getAnalytics(db, 'personal_records');
  }, [db]);

  const getStreakData = useCallback(async () => {
    return localDbService.getAnalytics(db, 'streak_data');
  }, [db]);

  const getLastWorkout = useCallback(async () => {
    return localDbService.getAnalytics(db, 'last_workout');
  }, [db]);

  const getHeatmapData = useCallback(
    async (days: number = 180) => {
      return localDbService.getAnalytics(db, `heatmap_${days}d`);
    },
    [db]
  );

  // Paused Workout
  const getPausedWorkout = useCallback(async () => {
    return localDbService.getPausedWorkout(db);
  }, [db]);

  const savePausedWorkout = useCallback(
    async (state: any) => {
      return localDbService.savePausedWorkout(db, state);
    },
    [db]
  );

  const clearPausedWorkout = useCallback(async () => {
    return localDbService.clearPausedWorkout(db);
  }, [db]);

  // Active Workout Session (Local-First)
  const getActiveWorkoutSession = useCallback(async () => {
    return localDbService.getActiveWorkoutSession(db);
  }, [db]);

  const saveActiveWorkoutSession = useCallback(
    async (state: any) => {
      return localDbService.saveActiveWorkoutSession(db, state);
    },
    [db]
  );

  const clearActiveWorkoutSession = useCallback(async () => {
    return localDbService.clearActiveWorkoutSession(db);
  }, [db]);

  const updateActiveWorkoutState = useCallback(
    async (state: any) => {
      return localDbService.updateActiveWorkoutState(db, state);
    },
    [db]
  );

  const checkActiveSessionExpiry = useCallback(
    async (timeoutHours?: number) => {
      return localDbService.checkActiveSessionExpiry(db, timeoutHours);
    },
    [db]
  );

  const getNextWorkoutSession = useCallback(async () => {
    return localDbService.getNextWorkoutSession(db);
  }, [db]);

  const getDailyActivityStats = useCallback(async () => {
    return localDbService.getAllDailyActivities(db);
  }, [db]);

  return {
    getProfile,
    getPlans,
    getActivePlan,
    getActiveSession,
    getAnalytics,
    searchExercises,
    // Phase 1: Critical data
    getPersonalRecords,
    getStreakData,
    getLastWorkout,
    getHeatmapData,
    getDailyActivityStats,
    // Paused Workout
    getPausedWorkout,
    savePausedWorkout,
    clearPausedWorkout,
    // Active Workout Session (Local-First)
    getActiveWorkoutSession,
    saveActiveWorkoutSession,
    clearActiveWorkoutSession,
    updateActiveWorkoutState,
    checkActiveSessionExpiry,
    getNextWorkoutSession,
    getExerciseById,
    sync,
  };
}
