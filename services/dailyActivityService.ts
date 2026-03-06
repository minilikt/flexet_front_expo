import { SQLiteDatabase } from 'expo-sqlite';
import { localDbService } from './localDbService';
import api from '@/lib/api';
import { format } from 'date-fns';

export interface DailyActivity {
  date: string;
  activeMinutes: number;
  active_minutes?: number;
  workoutsCount: number;
  workouts_count?: number;
  successScore: number;
  success_score?: number;
  caloriesBurned: number;
  calories_burned?: number;
  exercisesCount: number;
  exercises_count?: number;
  hourlyDistribution?: any;
}

export const dailyActivityService = {
  getDailyStats: async (db: SQLiteDatabase, date: string): Promise<DailyActivity | null> => {
    // Try local first
    const local = await localDbService.getDailyActivity(db, date);
    if (local) {
      return {
        date: local.date,
        activeMinutes: local.active_minutes,
        active_minutes: local.active_minutes,
        workoutsCount: local.workouts_count,
        workouts_count: local.workouts_count,
        successScore: local.success_score,
        success_score: local.success_score,
        caloriesBurned: local.calories_burned || 0,
        calories_burned: local.calories_burned || 0,
        exercisesCount: local.exercises_count || 0,
        exercises_count: local.exercises_count || 0,
      };
    }
    return null;
  },

  getAllDailyStats: async (db: SQLiteDatabase): Promise<DailyActivity[]> => {
    const local = await localDbService.getAllDailyActivities(db);
    return local.map((l: any) => ({
      date: l.date,
      activeMinutes: l.active_minutes,
      active_minutes: l.active_minutes,
      workoutsCount: l.workouts_count,
      workouts_count: l.workouts_count,
      successScore: l.success_score,
      success_score: l.success_score,
      caloriesBurned: l.calories_burned || 0,
      calories_burned: l.calories_burned || 0,
      exercisesCount: l.exercises_count || 0,
      exercises_count: l.exercises_count || 0,
    }));
  },

  syncDailyActivities: async (db: SQLiteDatabase): Promise<void> => {
    try {
      const response = await api.get('/analytics/daily-activity');
      if (response.data?.success) {
        const activities = response.data.data.activities;
        for (const activity of activities) {
          const dateStr = typeof activity.date === 'string' ? activity.date.split('T')[0] : format(new Date(activity.date), 'yyyy-MM-dd');
          await localDbService.saveDailyActivity(db, {
            date: dateStr,
            activeMinutes: activity.activeMinutes,
            workoutsCount: activity.workoutsCount,
            successScore: activity.successScore,
            caloriesBurned: activity.caloriesBurned,
            exercisesCount: activity.exercisesCount || 0,
            hourlyDistribution: activity.hourlyDistribution,
          });
        }
      }
    } catch (error) {
      console.error('[dailyActivityService] Sync failed:', error);
    }
  },

  /**
   * Optimistically updates today's stats in local SQLite.
   * Useful for immediate UI updates after a workout.
   */
  updateTodayStats: async (
    db: SQLiteDatabase,
    activeMinutes: number,
    workoutsCount: number = 1,
    caloriesBurned: number = 0,
    exercisesCount: number = 0
  ): Promise<void> => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const current = await dailyActivityService.getDailyStats(db, today);

    await localDbService.saveDailyActivity(db, {
      date: today,
      activeMinutes: (current?.activeMinutes || 0) + activeMinutes,
      workoutsCount: (current?.workoutsCount || 0) + workoutsCount,
      caloriesBurned: (current?.caloriesBurned || 0) + caloriesBurned,
      exercisesCount: (current?.exercisesCount || 0) + exercisesCount,
      successScore: 100, // TODO: Calculate real success score if needed
    });
  },
};
