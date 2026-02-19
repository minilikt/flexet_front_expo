import api from '@/lib/api';
import { SQLiteDatabase } from 'expo-sqlite';
import { localDbService } from './localDbService';

export interface AnalyticsSummary {
  currentStreak: number;
  strikes: number; // For the "Strikes" UI label
  progressPercent: number;
  totalTonnage: number;
  remainingCount: number;
  caloriesBurned: number;
  totalDuration: number;
  totalWorkouts: number;
}

export interface HeatmapData {
  date: string;
  count: number;
}

export interface ChartData {
  labels: string[];
  datasets: {
    data: number[];
  }[];
}

export interface MuscleDistribution {
  [key: string]: number;
}

export interface ProfileSummary {
  stats: {
    totalWorkouts: number;
    totalHours: number;
    totalExercises: number;
    currentStreak: number;
    consistency: number;
    bmi: number;
    bmiStatus: string;
    goalWeight: number;
  };
  bestOf: {
    name: string;
    weight: number;
    reps: number;
    icon: string;
  }[];
}

export interface PersonalRecord {
  exerciseName: string;
  weight: number;
  reps: number;
  date: string;
  icon?: string;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastWorkoutDate: string;
}

export interface LastWorkoutDetails {
  id: string;
  date: string;
  duration: number;
  exercisesCompleted: number;
  totalExercises: number;
  caloriesBurned: number;
  weightLifted: number;
  planName: string;
  sessionName: string;
}

export const analyticsService = {
  getSummary: async (filter: string, db?: SQLiteDatabase): Promise<AnalyticsSummary> => {
    if (db) {
      const local = await localDbService.getAnalytics(db, `summary_${filter}`);
      if (local) return { ...local, strikes: local.currentStreak };
    }
    console.log(`[analyticsService] Fetching summary for filter: ${filter}`);
    const response = await api.get(`/analytics/summary?filter=${filter}`);
    const summary = response.data.data.summary;
    if (db) await localDbService.saveAnalytics(db, `summary_${filter}`, summary);
    return { ...summary, strikes: summary.currentStreak };
  },

  getTrends: async (metric: string, filter: string, db?: SQLiteDatabase): Promise<ChartData> => {
    if (db) {
      const local = await localDbService.getAnalytics(db, `trends_${metric}_${filter}`);
      if (local) return local;
    }
    console.log(`[analyticsService] Fetching trends for metric: ${metric}, filter: ${filter}`);
    const response = await api.get(`/analytics/trends?metric=${metric}&filter=${filter}`);
    const data = response.data.data;
    if (db) await localDbService.saveAnalytics(db, `trends_${metric}_${filter}`, data);
    return data;
  },

  getMuscleDistribution: async (
    filter: string,
    db?: SQLiteDatabase
  ): Promise<MuscleDistribution> => {
    if (db) {
      const local = await localDbService.getAnalytics(db, `muscles_${filter}`);
      if (local) return local;
    }
    console.log(`[analyticsService] Fetching muscle distribution for filter: ${filter}`);
    const response = await api.get(`/analytics/muscles?filter=${filter}`);
    const distribution = response.data.data.distribution;
    if (db) await localDbService.saveAnalytics(db, `muscles_${filter}`, distribution);
    return distribution;
  },

  getHeatmapData: async (days: number = 90, db?: SQLiteDatabase): Promise<HeatmapData[]> => {
    if (db) {
      const local = await localDbService.getAnalytics(db, `heatmap_${days}d`);
      if (local) return local;
    }
    console.log(`[analyticsService] Fetching heatmap for ${days} days`);
    const response = await api.get(`/analytics/heatmap?days=${days}`);
    const data = response.data.data.data;
    if (db) await localDbService.saveAnalytics(db, `heatmap_${days}d`, data);
    return data;
  },

  getProfileSummary: async (db?: SQLiteDatabase): Promise<ProfileSummary> => {
    if (db) {
      const local = await localDbService.getAnalytics(db, 'profile_summary');
      if (local) return local;
    }
    console.log('[analyticsService] Fetching profile summary');
    const response = await api.get('/analytics/profile-summary');
    const data = response.data.data;
    if (db) await localDbService.saveAnalytics(db, 'profile_summary', data);
    return data;
  },

  getHistory: async (limit: number = 20, offset: number = 0, db?: SQLiteDatabase): Promise<any> => {
    if (db && offset === 0) {
      const local = await localDbService.getAnalytics(db, 'workout_history');
      if (local) return { status: 'success', data: { history: local } };
    }
    console.log(`[analyticsService] Fetching history limit:${limit} offset:${offset}`);
    const response = await api.get(`/analytics/history?limit=${limit}&offset=${offset}`);
    if (db && offset === 0 && (response.data?.success || response.data?.status === 'success'))
      await localDbService.saveAnalytics(db, 'workout_history', response.data.data.history);
    return response.data;
  },

  getPersonalRecords: async (db?: SQLiteDatabase): Promise<PersonalRecord[]> => {
    if (db) {
      const local = await localDbService.getAnalytics(db, 'personal_records');
      if (local) return local;
    }
    const response = await api.get('/analytics/personal-records');
    const records = response.data.data.records || [];
    if (db) await localDbService.saveAnalytics(db, 'personal_records', records);
    return records;
  },

  getStreakData: async (db?: SQLiteDatabase): Promise<StreakData> => {
    if (db) {
      const local = await localDbService.getAnalytics(db, 'streak_data');
      if (local) return local;
    }
    const response = await api.get('/analytics/streak');
    const data = response.data.data;
    if (db) await localDbService.saveAnalytics(db, 'streak_data', data);
    return data;
  },

  getLastWorkout: async (db?: SQLiteDatabase): Promise<LastWorkoutDetails | null> => {
    if (db) {
      const local = await localDbService.getAnalytics(db, 'last_workout');
      if (local) return local;
    }
    const response = await api.get('/analytics/last-workout');
    const workout = response.data.data.workout || null;
    if (db) await localDbService.saveAnalytics(db, 'last_workout', workout);
    return workout;
  },
};
