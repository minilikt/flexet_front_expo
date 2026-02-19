import { SQLiteDatabase } from 'expo-sqlite';
import { localDbService } from './localDbService';
import api from '@/lib/api';

export interface DailyActivity {
  date: string;
  activeMinutes: number;
  workoutsCount: number;
  successScore: number;
}

export const dailyActivityService = {
  getDailyStats: async (db: SQLiteDatabase, date: string): Promise<DailyActivity | null> => {
    // Try local first
    const local = await localDbService.getDailyActivity(db, date);
    if (local) {
      return {
        date: local.date,
        activeMinutes: local.active_minutes,
        workoutsCount: local.workouts_count,
        successScore: local.success_score,
      };
    }
    return null;
  },

  getAllDailyStats: async (db: SQLiteDatabase): Promise<DailyActivity[]> => {
    const local = await localDbService.getAllDailyActivities(db);
    return local.map((l: any) => ({
      date: l.date,
      activeMinutes: l.active_minutes,
      workoutsCount: l.workouts_count,
      successScore: l.success_score,
    }));
  },

  syncDailyActivities: async (db: SQLiteDatabase): Promise<void> => {
    try {
      const response = await api.get('/analytics/daily-activity');
      if (response.data?.success) {
        const activities = response.data.data.activities;
        for (const activity of activities) {
          await localDbService.saveDailyActivity(db, {
            date: activity.date.split('T')[0], // Ensure YYYY-MM-DD
            activeMinutes: activity.activeMinutes,
            workoutsCount: activity.workoutsCount,
            successScore: activity.successScore,
          });
        }
      }
    } catch (error) {
      console.error('[dailyActivityService] Sync failed:', error);
    }
  },
};
