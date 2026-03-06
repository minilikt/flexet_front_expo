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
   * Performs a full or lite sync of all user data.
   * This is intended to be run during registration, login, and periodically.
   */
  async syncAll(db: SQLiteDatabase, onProgress?: (progress: number) => void, isLite = false) {
    console.log(`[syncService] Starting ${isLite ? 'lite' : 'full'} sync...`);
    const stages = isLite ? 8 : 14;
    let completed = 0;

    const reportProgress = () => {
      completed++;
      if (onProgress) onProgress(Math.min(completed / stages, 1));
    };

    const runStage = async (name: string, task: () => Promise<any>) => {
      try {
        console.log(`[syncService] Stage: ${name}`);
        await task();
        console.log(`[syncService] Stage: ${name} - DONE`);
      } catch (error) {
        console.error(`[syncService] Stage: ${name} - FAILED`, error);
      } finally {
        reportProgress();
      }
    };

    try {
      // Priority 1: Sync Queue (Outbox) - ALWAYS run this
      await runStage('Sync Queue', () => this.processSyncQueue(db));

      // Priority 2: Core Data
      await Promise.all([
        runStage('Workout Plans', () => this.syncWorkoutPlans(db)),
        runStage('Active Session', () => this.syncActiveSession(db)),
      ]);

      await runStage('Profile', () => this.syncProfile(db));

      // Priority 3: Analytics (Skip some for lite sync)
      if (isLite) {
        // Lite sync only does Week/Day analytics
        await runStage('Lite Analytics', () => Promise.all([
          this.syncAnalytics(db, 'Day'),
          this.syncAnalytics(db, 'Week'),
          this.syncStreakData(db),
          this.syncLastWorkout(db),
          this.syncTrends(db, 'Week'), // Sync trends for current week
          this.syncPersonalRecords(db), // Sync PRs
          this.syncHeatmapData(db, 180), // Sync Heatmap (Consistency)
          this.syncProfileSummary(db), // Sync Profile Summary (Stats)
          dailyActivityService.syncDailyActivities(db), // Added for "Active Days" correct display
        ]));
      } else {
        await Promise.all([
          runStage('All Analytics', () => this.syncAnalyticsAllRanges(db)),
          runStage('PRs', () => this.syncPersonalRecords(db)),
          runStage('Streaks', () => this.syncStreakData(db)),
          runStage('Last Workout', () => this.syncLastWorkout(db)),
          runStage('Heatmap', () => this.syncHeatmapData(db, 180)),
          runStage('Profile Summary', () => this.syncProfileSummary(db)),
          runStage('Daily Activities', () => dailyActivityService.syncDailyActivities(db)),
        ]);
      }

      // Priority 4: Exercises & GIFs
      if (!isLite) {
        await runStage('All Exercise Metadata', () => this.syncRelevantExercises(db));
        await runStage('Sequential GIF Downloads', () => this.syncAllGifsSequentially(db));
      }

      console.log('[syncService] Sync completed.');
    } catch (error) {
      console.error('[syncService] Critical sync error:', error);
      // Don't re-throw for automated background syncs to avoid crashing listeners
    }
  },

  async syncProfile(db: SQLiteDatabase) {
    try {
      console.log('[syncService] Fetching profile...');
      const response = await api.get('/users/profile'); // Using direct API for sync
      if (response.data?.success || response.data?.status === 'success') {
        const remoteProfile = response.data.data.user;
        const localProfile = await localDbService.getUserProfile(db);

        // Normalize workoutDays from backend (UPPERCASE) to UI format (Title Case)
        const normalizeDays = (days: string[] | undefined) => {
          if (!days) return [];
          return days.map(day => {
            const lower = day.toLowerCase();
            return lower.charAt(0).toUpperCase() + lower.slice(1);
          });
        };

        const normalizedRemoteDays = normalizeDays(remoteProfile.workoutDays);

        // Merge: local properties take precedence if backend doesn't have them
        const mergedProfile = {
          ...localProfile,
          ...remoteProfile,
          // Explicitly preserve local fields that we know we care about
          workoutDays: localProfile?.workoutDays?.length > 0
            ? localProfile.workoutDays
            : normalizedRemoteDays,
          bmi: localProfile?.bmi || remoteProfile.bmi,
        };

        console.log('[syncService] Profile data received and merged');
        await localDbService.saveUserProfile(db, mergedProfile);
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
    const metrics = ['Weight', 'Tonnage', 'Calories', 'Time'];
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

  async syncRelevantExercises(db: SQLiteDatabase) {
    try {
      console.log('[syncService] Extracting all exercises from plan libraries...');
      const plans = await localDbService.getWorkoutPlans(db);
      console.log(`[syncService] Found ${plans.length} plans in local DB`);

      const allExercises: any[] = [];
      const seenIds = new Set<string>();

      plans.forEach((plan: any, planIdx: number) => {
        // Hydrate from exerciseLibrary if it exists (check various locations)
        const pData = plan.planJson || plan.plan_json || plan;
        const library = pData.exerciseLibrary || plan.exerciseLibrary || {};

        const libraryCount = Object.keys(library).length;
        console.log(`[syncService] Plan ${plan.id || planIdx} library count: ${libraryCount}`);

        Object.values(library).forEach((ex: any) => {
          if (ex && ex.id && !seenIds.has(ex.id)) {
            allExercises.push(ex);
            seenIds.add(ex.id);
          }
        });

        // Helper to extract from session
        const extractFromSession = (session: any) => {
          if (session.exercises) {
            session.exercises.forEach((exItem: any) => {
              // Handle different exercise item structures
              const ex = exItem.exercise || exItem;
              if (ex && ex.id && !seenIds.has(ex.id)) {
                allExercises.push(ex);
                seenIds.add(ex.id);
              }
            });
          }
        };

        // Check weeks -> sessions -> exercises
        if (pData.weeks) {
          console.log(`[syncService] Plan ${plan.id || planIdx} has ${pData.weeks.length} weeks`);
          pData.weeks.forEach((week: any) => {
            if (week.sessions) {
              week.sessions.forEach(extractFromSession);
            }
          });
        }

        if (pData.sessions) {
          console.log(`[syncService] Plan ${plan.id || planIdx} has ${pData.sessions.length} direct sessions`);
          pData.sessions.forEach(extractFromSession);
        }
      });

      // Fallback: Check active session for exercises
      const activeSession = await localDbService.getActiveWorkoutSession(db);
      if (activeSession && activeSession.session && activeSession.session.exercises) {
        console.log('[syncService] Extracting from active session fallback...');
        activeSession.session.exercises.forEach((exItem: any) => {
          const ex = exItem.exercise || exItem;
          if (ex && ex.id && !seenIds.has(ex.id)) {
            allExercises.push(ex);
            seenIds.add(ex.id);
          }
        });
      }

      if (allExercises.length === 0) {
        console.warn('[syncService] ZERO exercises extracted from all plans!');
        return;
      }

      console.log(`[syncService] Saving ${allExercises.length} unique exercises to local DB...`);
      await localDbService.saveExercises(db, allExercises);
    } catch (error) {
      console.error('[syncService] Exercise metadata sync failed:', error);
    }
  },

  /**
   * Downloads GIFs sequentially, workout by workout.
   * Prioritizes the active plan first.
   */
  async syncAllGifsSequentially(db: SQLiteDatabase) {
    try {
      const plans = await localDbService.getWorkoutPlans(db);
      const activePlan = plans.find((p: any) => p.status === 'ACTIVE') || plans[0];
      if (!activePlan) return;

      console.log(`[syncService] Starting sequential GIF sync for plan: ${activePlan.name}`);

      // Process only the active plan for now to keep it efficient and day-by-day as requested
      const sessions = activePlan.sessions || [];

      for (const session of sessions) {
        const dayLabel = session.dayLabel || `Day ${session.day}`;
        const exercises = session.exercises || [];

        if (exercises.length > 0) {
          console.log(`[syncService] Downloading GIFs for ${dayLabel}...`);

          // Download GIFs for this day's exercises in parallel (batch of 3)
          const gifUrls = exercises
            .map((ex: any) => ex.exercise?.gifUrl)
            .filter((url: string) => url);

          // dedupe
          const uniqueUrls = Array.from(new Set(gifUrls));

          for (let i = 0; i < uniqueUrls.length; i += 3) {
            const batch = uniqueUrls.slice(i, i + 3);
            await Promise.all(batch.map(url => imageService.cacheGif(url as string)));
          }

          console.log(`[syncService] Finished ${dayLabel} GIFs.`);
        }
      }

      console.log('[syncService] Sequential GIF sync completed.');
    } catch (error) {
      console.error('[syncService] Sequential GIF sync failed:', error);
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

  async syncProfileSummary(db: SQLiteDatabase) {
    try {
      const profileSummary = await analyticsService.getProfileSummary();
      if (profileSummary) {
        await localDbService.saveAnalytics(db, 'profile_summary', profileSummary);
      }
    } catch (error) {
      console.error('[syncService] Profile summary sync failed:', error);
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
          if (item.type === 'SESSION_COMPLETE') {
            await logService.submitSession(item.payload); // Don't pass db here to avoid nested queueing
          } else if (item.type === 'PROFILE_UPDATE') {
            await this.syncProfileUpdate(item.payload);
          }

          await localDbService.removeFromSyncQueue(db, item.id);
          console.log(`[syncService] Processed queue item ${item.id} (${item.type})`);
        } catch (error: any) {
          console.error(`[syncService] Failed to process queue item ${item.id}:`, error);

          // Increment retry count or handle as persistent failure
          const nextRetry = (item.retryCount || 0) + 1;
          if (nextRetry > 5) {
            console.warn(`[syncService] Max retries reached for item ${item.id}, discarding.`);
            await localDbService.removeFromSyncQueue(db, item.id);
          } else {
            await localDbService.updateSyncQueueRetry(db, item.id, nextRetry);
            break; // Stop on error to preserve order for dependent updates
          }
        }
      }
    } catch (error) {
      console.error('[syncService] Queue processing error:', error);
    }
  },

  async syncProfileUpdate(payload: any) {
    console.log('[syncService] Syncing profile update to backend...', payload);
    // Note: Backend might not support PUT /users/profile yet, but this is the prepared logic
    const response = await api.put('/users/profile', payload);
    if (response.data?.success || response.data?.status === 'success') {
      return response.data;
    }
    throw new Error('Profile sync failed: backend returned failure');
  },
};
