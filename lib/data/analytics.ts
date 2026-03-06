import { SQLiteDatabase } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';
import { syncService } from '@/services/syncService';
import { analyticsService } from '@/services/analyticsService';

export const analyticsData = {
  async getSummary(db: SQLiteDatabase, timeFilter: string) {
    return localDbService.getAnalytics(db, `summary_${timeFilter}`);
  },

  async getDistribution(db: SQLiteDatabase, timeFilter: string) {
    return localDbService.getAnalytics(db, `muscles_${timeFilter}`);
  },

  async getTrends(db: SQLiteDatabase, metric: string, timeFilter: string) {
    return localDbService.getAnalytics(db, `trends_${metric}_${timeFilter}`);
  },

  async getHeatmap(db: SQLiteDatabase, days: number = 180) {
    return localDbService.getAnalytics(db, `heatmap_${days}d`);
  },

  async fetchRemote(db: SQLiteDatabase, timeFilter: string, metricFilter: string) {
    // Trigger background sync first to update local DB
    await syncService.syncAll(db);

    // Fetch fresh remote data points and cache them back to SQLite
    const [summary, distribution, trends, heatmap] = await Promise.all([
      analyticsService.getSummary(timeFilter, db),
      analyticsService.getMuscleDistribution(timeFilter, db),
      analyticsService.getTrends(metricFilter, timeFilter, db),
      analyticsService.getHeatmapData(180, db),
    ]);

    return { summary, distribution, trends, heatmap };
  }
};
