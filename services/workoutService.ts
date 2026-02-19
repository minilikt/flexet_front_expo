import api from '@/lib/api';
import { localDbService } from './localDbService';
import { type SQLiteDatabase } from 'expo-sqlite';

export interface WorkoutPlanResponse {
  success: boolean;
  message: string;
  data: {
    plans: Array<{
      id: string;
      name: string;
      goal: string;
      level?: string;
      daysPerWeek: number;
      weeks: number;
      status: string;
      createdAt: string;
      sessions: Array<{
        id: string;
        weekNumber: number;
        dayNumber: number;
        dayLabel?: string;
        focus?: string;
        isCompleted: boolean;
        exercises: Array<{
          id: string;
          exerciseId: string;
          sets: number;
          reps: string;
          weight?: number;
          restMin?: number;
          restMax?: number;
          order: number;
          exercise: {
            id: string;
            name: string;
            gifUrl?: string;
            instructions?: string[];
          };
        }>;
      }>;
    }>;
  };
}

export interface ActiveSessionResponse {
  success: boolean;
  message: string;
  data: {
    session: {
      id: string;
      planId: string;
      weekNumber: number;
      dayNumber: number;
      dayLabel?: string;
      focus?: string;
      isCompleted: boolean;
      exercises: Array<{
        id: string;
        exerciseId: string;
        sets: number;
        reps: string;
        weight?: number;
        restMin?: number;
        restMax?: number;
        order: number;
        isCompleted: boolean;
        exercise: {
          id: string;
          name: string;
          gifUrl?: string;
          instructions?: string[];
        };
      }>;
    };
  };
}

export const workoutService = {
  getPlans: async (db?: SQLiteDatabase): Promise<WorkoutPlanResponse> => {
    console.log('[workoutService] Fetching user plans...');

    // Try local first if db is provided
    if (db) {
      try {
        const localPlans = await localDbService.getWorkoutPlans(db);
        if (localPlans && localPlans.length > 0) {
          console.log('[workoutService] Plans fetched from LOCAL DB');
          return {
            success: true,
            message: 'Plans loaded from local storage',
            data: { plans: localPlans },
          };
        }
      } catch (localError) {
        console.warn('[workoutService] Error fetching local plans:', localError);
      }
    }

    try {
      const response = await api.get('/plans/my-plans');
      console.log('[workoutService] Plans fetched from REMOTE API');

      // Background save to local if db is provided
      if (db && (response.data?.success || response.data?.status === 'success')) {
        localDbService
          .saveWorkoutPlans(db, response.data.data.plans)
          .catch((e) => console.error('[workoutService] Failed to cache plans locally:', e));
      }

      return response.data;
    } catch (error) {
      console.error('[workoutService] Error fetching plans:', error);
      throw error;
    }
  },

  getActiveSession: async (db?: SQLiteDatabase): Promise<ActiveSessionResponse> => {
    console.log('[workoutService] Fetching active session...');

    // Try local first if db is provided
    if (db) {
      try {
        const localSession = await localDbService.getActiveSession(db);
        if (localSession) {
          console.log('[workoutService] Active session fetched from LOCAL DB');
          return {
            success: true,
            message: 'Session loaded from local storage',
            data: { session: localSession },
          };
        }
      } catch (localError) {
        console.warn('[workoutService] Error fetching local active session:', localError);
      }
    }

    try {
      const response = await api.get('/sessions/current');
      console.log('[workoutService] Active session fetched from REMOTE API');

      // Background save to local if db is provided
      if (db && (response.data?.success || response.data?.status === 'success')) {
        localDbService
          .saveActiveSession(db, response.data.data.session)
          .catch((e) => console.error('[workoutService] Failed to cache session locally:', e));
      }

      return response.data;
    } catch (error) {
      console.error('[workoutService] Error fetching active session:', error);
      throw error;
    }
  },
};
