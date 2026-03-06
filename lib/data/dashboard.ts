import { SQLiteDatabase } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';
import { syncService } from '@/services/syncService';
import { profileData, UserProfile } from './profile';
import { mapHomeData } from '@/utils/homeDataMapper';
import { dailyActivityService } from '@/services/dailyActivityService';

export const dashboardData = {
  /**
   * Primary method for screens to get dashboard data.
   * Strictly reads from local SQLite only.
   */
  async get(db: SQLiteDatabase, user?: UserProfile | null) {
    // 1. Get profile (local first)
    let profile = user;
    try {
      if (!profile) profile = await profileData.get(db);
    } catch (e) {
      console.warn('[dashboardData] Profile fetch failed:', e);
    }

    // 2. Get cached analytics and daily activity with individual safeties
    const [summaryWeek, summaryDay, streakData, trendsWeek, dailyStats] = await Promise.all([
      localDbService.getAnalytics(db, 'summary_Week').catch(() => null),
      localDbService.getAnalytics(db, 'summary_Day').catch(() => null),
      localDbService.getAnalytics(db, 'streak_data').catch(() => null),
      localDbService.getAnalytics(db, 'trends_Time_Week').catch(() => null),
      dailyActivityService.getAllDailyStats(db).catch(() => []),
    ]);

    // 3. Map to UI format
    // Start with weekly context for global dashboard structure
    let data = mapHomeData(summaryWeek || {}, { user: profile }, trendsWeek, dailyStats);

    // CRITICAL FIX: Overwrite todayActivity with daily-specific data.
    // This correctly handles the fallback to dailyStats (SQLite local records)
    // and prevents Today's cards from showing weekly totals.
    const mappedToday = mapHomeData(summaryDay || {}, { user: profile }, null, dailyStats);
    data.todayActivity = mappedToday.todayActivity;

    if (streakData) {
      data.streak = {
        ...data.streak,
        ...streakData,
        // Preserve the dynamic streak calculated in mapHomeData
        current: data.streak.current || streakData.currentStreak || 0,
        target: streakData.target || data.streak.target || 10,
      };
    }

    return data;
  },

  /**
   * Refreshes local storage from remote in the background.
   */
  async refreshLocal(db: SQLiteDatabase) {
    try {
      await syncService.syncAll(db);
      return true;
    } catch (error) {
      console.error('[dashboardData] Background refresh failed:', error);
      return false;
    }
  },
};
