import { homeService } from './homeService';
import { workoutService } from './workoutService';
import { analyticsService } from './analyticsService';
import { localDbService } from './localDbService';
import { type SQLiteDatabase } from 'expo-sqlite';
import api from '@/lib/api';
import { imageService } from './imageService';

export const syncService = {
    async syncAll(db: SQLiteDatabase) {
        console.log('[syncService] Starting full sync...');
        try {
            await Promise.all([
                this.syncProfile(db),
                this.syncWorkoutPlans(db),
                this.syncActiveSession(db),
                this.syncAnalytics(db, 'Week'),
                this.syncTrends(db, 'Week'),
                this.syncExercises(db),
            ]);

            console.log('[syncService] Full sync completed.');
        } catch (error) {
            console.error('[syncService] Sync error:', error);
        }
    },

    async syncProfile(db: SQLiteDatabase) {
        const response = await homeService.getUserProfile();
        if (response.success) {
            await localDbService.saveUserProfile(db, response.data.user);
        }
    },

    async syncWorkoutPlans(db: SQLiteDatabase) {
        const response = await workoutService.getPlans();
        if (response.success) {
            await localDbService.saveWorkoutPlans(db, response.data.plans);
            // Trigger pre-fetching for plan exercises
            this.preFetchPlanGifs(response.data.plans);
        }
    },

    async syncActiveSession(db: SQLiteDatabase) {
        const response = await workoutService.getActiveSession();
        if (response.success) {
            await localDbService.saveActiveSession(db, response.data.session);
            // Pre-fetch active session GIFs
            if (response.data.session?.exercises) {
                response.data.session.exercises.forEach(ex => {
                    if (ex.exercise?.gifUrl) imageService.cacheGif(ex.exercise.gifUrl);
                });
            }
        }
    },

    async syncAnalytics(db: SQLiteDatabase, filter: string) {
        const [summary, distribution] = await Promise.all([
            analyticsService.getSummary(filter).catch(() => null),
            analyticsService.getMuscleDistribution(filter).catch(() => null)
        ]);

        if (summary) {
            await localDbService.saveAnalytics(db, `summary_${filter}`, summary);
        }
        if (distribution) {
            await localDbService.saveAnalytics(db, `muscles_${filter}`, distribution);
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
                console.error(`[syncService] Failed to sync ${metric} trends:`, e);
            }
        });
        await Promise.all(promises);
    },

    async syncExercises(db: any) {
        try {
            // Fetch a primary set of exercises to have something offline
            const response = await api.get('/exercises', { params: { limit: 100 } });
            if (response.data?.success && response.data?.data?.exercises) {
                await localDbService.saveExercises(db, response.data.data.exercises);
                // Pre-fetch these exercises too in background
                response.data.data.exercises.forEach((ex: any) => {
                    if (ex.gifUrl) imageService.cacheGif(ex.gifUrl);
                });
            }
        } catch (error) {
            console.error('[syncService] Failed to sync exercises:', error);
        }
    },

    preFetchPlanGifs(plans: any[]) {
        const activePlan = plans.find(p => p.status === 'ACTIVE') || plans[0];
        if (!activePlan || !activePlan.sessions) return;

        console.log('[syncService] Pre-fetching GIFs for active plan...');
        activePlan.sessions.forEach((session: any) => {
            if (session.exercises) {
                session.exercises.forEach((ex: any) => {
                    if (ex.exercise?.gifUrl) {
                        imageService.cacheGif(ex.exercise.gifUrl);
                    }
                });
            }
        });
    }
};
