import api from '@/lib/api';
import { localDbService } from './localDbService';
import { type SQLiteDatabase } from 'expo-sqlite';

export interface LogSubmissionPayload {
  planId: string;
  week: number;
  day: number;
  startedAt: string;
  completedAt: string;
  notes?: string;
  exercises: Array<{
    exerciseId: string;
    timeSpentSec?: number;
    equipmentUsed?: string[];
    notes?: string;
    sets: Array<{
      setIndex: number;
      weight: number;
      reps: number;
      rpe: number;
    }>;
  }>;
}

export const logService = {
  /**
   * Submits a session to the backend.
   * If db is provided and a network error occurs, it queues the session for later sync.
   */
  submitSession: async (payload: LogSubmissionPayload, db?: SQLiteDatabase) => {
    console.log('[logService] Submitting session log...', payload);
    try {
      const response = await api.post('/sessions/complete', payload);
      console.log('[logService] Session submitted successfully:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('[logService] Error submitting session log:', error);

      // If we have a DB and it's likely a network error (not a 4xx validation error)
      if (db && (!error.response || error.response.status >= 500)) {
        console.log('[logService] Network error detected, adding to sync queue...');
        await localDbService.addToSyncQueue(db, payload);
        return {
          success: true,
          message: 'Session queued for offline sync',
          queued: true,
        };
      }

      throw error;
    }
  },
};
