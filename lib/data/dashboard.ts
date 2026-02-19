import { SQLiteDatabase } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';
import { syncService } from '@/services/syncService';
import { profileData, UserProfile } from './profile';
import { mapHomeData } from '@/utils/homeDataMapper';

export const dashboardData = {
  /**
   * Primary method for screens to get dashboard data.
   * Strictly reads from local SQLite only.
   */
  async get(db: SQLiteDatabase, user?: UserProfile | null) {
    // 1. Get profile (local first)
    const profile = user || (await profileData.get(db));

    // 2. Get cached analytics
    const [summaryWeek, summaryDay, streakData] = await Promise.all([
      localDbService.getAnalytics(db, 'summary_Week'),
      localDbService.getAnalytics(db, 'summary_Day'),
      localDbService.getAnalytics(db, 'streak_data'),
    ]);

    // 3. Map to UI format
    let data = mapHomeData(summaryWeek || {}, { user: profile });

    if (summaryDay) {
      const mappedToday = mapHomeData(summaryDay, { user: profile });
      data.todayActivity = mappedToday.todayActivity;
    }

    if (streakData) {
      data.streak = {
        ...data.streak,
        ...streakData,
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
