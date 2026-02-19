import { homeService } from './homeService';
import { workoutService } from './workoutService';
import { analyticsService } from './analyticsService';
import { localDbService } from './localDbService';
import { type SQLiteDatabase } from 'expo-sqlite';
import api from '@/lib/api';
import { imageService } from './imageService';
import { logService } from './logService';
import { dailyActivityService } from './dailyActivityService';

export const syncService = {
  /**
   * Performs a full sync of all user data.
   * This is intended to be run during registration, login, and periodically.
   */
  async syncAll(db: SQLiteDatabase, onProgress?: (progress: number) => void) {
    console.log('[syncService] Starting full sync...');
    const stages = 13; // Number of sync operations
    let completed = 0;

    const reportProgress = () => {
      completed++;
      if (onProgress) onProgress(Math.min(completed / stages, 1));
    };

    try {
      // Priority 1: Process any pending offline logs
      await this.processSyncQueue(db);
      reportProgress();

      // Priority 2: Core Workout Data (Critical for UI)
      await Promise.all([
        this.syncWorkoutPlans(db).then(reportProgress),
        this.syncActiveSession(db).then(reportProgress),
      ]);

      // Priority 3: Profile & Analytics (Secondary)
      // Profile sync is now sequential to workout plans as requested
      await this.syncProfile(db).then(reportProgress);

      // Priority 4: Analytics & History
      await Promise.all([
        this.syncAnalyticsAllRanges(db).then(reportProgress),
        this.syncPersonalRecords(db).then(reportProgress),
        this.syncStreakData(db).then(reportProgress),
        this.syncLastWorkout(db).then(reportProgress),
        this.syncHeatmapData(db, 180).then(reportProgress),
        dailyActivityService.syncDailyActivities(db).then(reportProgress),
      ]);

      // Priority 4: Static Data (Exercises) - Can be slow, do last
      await this.syncExercises(db).then(reportProgress);

      // Progress is around 10 now
      reportProgress(); // 11
      reportProgress(); // 12 (buffer)

      console.log('[syncService] Full sync completed.');
    } catch (error) {
      console.error('[syncService] Sync error:', error);
      throw error; // Re-throw to allow caller to handle failure
    }
  },

  async syncProfile(db: SQLiteDatabase) {
    try {
      console.log('[syncService] Fetching profile...');
      const response = await api.get('/users/profile'); // Using direct API for sync
      if (response.data?.success || response.data?.status === 'success') {
        console.log('[syncService] Profile data received');
        await localDbService.saveUserProfile(db, response.data.data.user);
      }
    } catch (error) {
      console.error('[syncService] Profile sync failed:', error);
    }
  },

  async syncWorkoutPlans(db: SQLiteDatabase) {
    try {
      console.log('[syncService] Fetching workout plans...');
      const response = await api.get('/plans/my-plans');
      if (response.data?.success || response.data?.status === 'success') {
        const plans = response.data.data.plans || [];
        console.log(`[syncService] Received ${plans.length} plans from API`);
        await localDbService.saveWorkoutPlans(db, plans);
        this.preFetchPlanGifs(plans);
      } else {
        console.warn('[syncService] Plans sync failed: Invalid response format', response.data);
      }
    } catch (error) {
      console.error('[syncService] Plans sync failed:', error);
    }
  },

  async syncActiveSession(db: SQLiteDatabase) {
    try {
      console.log('[syncService] Fetching active session...');
      const response = await api.get('/sessions/current');
      if (response.data?.success || response.data?.status === 'success') {
        process.env.NODE_ENV === 'development' &&
          console.log(
            '[syncService] Active session data:',
            response.data.data.session ? 'Found' : 'None'
          );
        await localDbService.saveActiveSession(db, response.data.data.session);
        if (response.data.data.session?.exercises) {
          response.data.data.session.exercises.forEach((ex: any) => {
            if (ex.exercise?.gifUrl) imageService.cacheGif(ex.exercise.gifUrl);
          });
        }
      }
    } catch (error) {
      console.error('[syncService] Active session sync failed:', error);
    }
  },

  async syncAnalytics(db: SQLiteDatabase, filter: string) {
    try {
      const [summary, distribution] = await Promise.all([
        analyticsService.getSummary(filter).catch(() => null),
        analyticsService.getMuscleDistribution(filter).catch(() => null),
      ]);

      if (summary) await localDbService.saveAnalytics(db, `summary_${filter}`, summary);
      if (distribution) await localDbService.saveAnalytics(db, `muscles_${filter}`, distribution);
    } catch (error) {
      console.error(`[syncService] Analytics sync failed for ${filter}:`, error);
    }
  },

  async syncTrends(db: SQLiteDatabase, filter: string) {
    const metrics = ['Weight', 'Calories', 'Time'];
    const promises = metrics.map(async (metric) => {
      try {
        const trends = await analyticsService.getTrends(metric, filter);
        if (trends) {
          await localDbService.saveAnalytics(db, `trends_${metric}_${filter}`, trends);
        }
      } catch (e) {
        // Silently fail trends, not critical
      }
    });
    await Promise.all(promises);
  },

  async syncExercises(db: any) {
    try {
      console.log('[syncService] Fetching exercises...');
      // Fetch more exercises for better offline experience
      const response = await api.get('/exercises', { params: { limit: 200 } });
      if (
        (response.data?.success || response.data?.status === 'success') &&
        response.data?.data?.exercises
      ) {
        console.log(
          `[syncService] Received ${response.data.data.exercises.length} exercises from API`
        );
        await localDbService.saveExercises(db, response.data.data.exercises);
        // Cache top 20 exercise GIFs in background
        response.data.data.exercises.slice(0, 20).forEach((ex: any) => {
          if (ex.gifUrl) imageService.cacheGif(ex.gifUrl);
        });
      } else {
        console.warn('[syncService] Exercises sync failed: Invalid response format', response.data);
      }
    } catch (error) {
      console.error('[syncService] Exercises sync failed:', error);
    }
  },

  preFetchPlanGifs(plans: any[]) {
    const activePlan = plans.find((p) => p.status === 'ACTIVE') || plans[0];
    if (!activePlan || !activePlan.sessions) return;

    activePlan.sessions.forEach((session: any) => {
      if (session.exercises) {
        session.exercises.forEach((ex: any) => {
          if (ex.exercise?.gifUrl) {
            imageService.cacheGif(ex.exercise.gifUrl);
          }
        });
      }
    });
  },

  async syncPersonalRecords(db: SQLiteDatabase) {
    try {
      const records = await analyticsService.getPersonalRecords();
      await localDbService.saveAnalytics(db, 'personal_records', records);
    } catch (error) {
      console.error('[syncService] PR sync failed:', error);
    }
  },

  async syncStreakData(db: SQLiteDatabase) {
    try {
      const streakData = await analyticsService.getStreakData();
      await localDbService.saveAnalytics(db, 'streak_data', streakData);
    } catch (error) {
      console.error('[syncService] Streak sync failed:', error);
    }
  },

  async syncLastWorkout(db: SQLiteDatabase) {
    try {
      const lastWorkout = await analyticsService.getLastWorkout();
      if (lastWorkout) {
        await localDbService.saveAnalytics(db, 'last_workout', lastWorkout);
      }
    } catch (error) {
      console.error('[syncService] Last workout sync failed:', error);
    }
  },

  async syncHeatmapData(db: SQLiteDatabase, days: number = 180) {
    try {
      const heatmapData = await analyticsService.getHeatmapData(days);
      await localDbService.saveAnalytics(db, `heatmap_${days}d`, heatmapData);
    } catch (error) {
      console.error('[syncService] Heatmap sync failed:', error);
    }
  },

  async syncAnalyticsAllRanges(db: SQLiteDatabase) {
    const ranges = ['Day', 'Week', 'Month', 'Year'];
    for (const range of ranges) {
      await Promise.all([this.syncAnalytics(db, range), this.syncTrends(db, range)]);
    }
  },

  async processSyncQueue(db: SQLiteDatabase) {
    try {
      const queue = await localDbService.getSyncQueue(db);
      if (queue.length === 0) return;

      console.log(`[syncService] Processing ${queue.length} items from sync queue...`);
      for (const item of queue) {
        try {
          await logService.submitSession(item.payload, db); // Pass db to allow re-queueing if fails again?
          // Wait, if it's already in the queue, we don't want to re-add it.
          // logService.submitSession should be careful.
          await localDbService.removeFromSyncQueue(db, item.id);
        } catch (error) {
          console.error(`[syncService] Failed to process queue item ${item.id}:`, error);
          break; // Stop on error to preserve order
        }
      }
    } catch (error) {
      console.error('[syncService] Queue processing error:', error);
    }
  },
};
