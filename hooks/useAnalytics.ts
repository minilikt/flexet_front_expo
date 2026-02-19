import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { analyticsService } from '@/services/analyticsService';
import { analyticsData } from '@/lib/data/analytics';

export function useAnalytics() {
  const db = useSQLiteContext();

  const getSummary = useCallback(
    async (filter: string) => {
      return analyticsService.getSummary(filter, db);
    },
    [db]
  );

  const getLocalSummary = useCallback(
    async (timeFilter: string) => {
      return analyticsData.getSummary(db, timeFilter);
    },
    [db]
  );

  const getLocalDistribution = useCallback(
    async (timeFilter: string) => {
      return analyticsData.getDistribution(db, timeFilter);
    },
    [db]
  );

  const getLocalTrends = useCallback(
    async (metric: string, timeFilter: string) => {
      return analyticsData.getTrends(db, metric, timeFilter);
    },
    [db]
  );

  const getLocalHeatmap = useCallback(
    async (days: number = 180) => {
      return analyticsData.getHeatmap(db, days);
    },
    [db]
  );

  const fetchRemoteData = useCallback(
    async (timeFilter: string, metricFilter: string) => {
      return analyticsData.fetchRemote(db, timeFilter, metricFilter);
    },
    [db]
  );

  const getTrends = useCallback(
    async (metric: string, filter: string) => {
      return analyticsService.getTrends(metric, filter, db);
    },
    [db]
  );

  const getMuscleDistribution = useCallback(
    async (filter: string) => {
      return analyticsService.getMuscleDistribution(filter, db);
    },
    [db]
  );

  const getHeatmapData = useCallback(
    async (days: number = 90) => {
      return analyticsService.getHeatmapData(days, db);
    },
    [db]
  );

  const getHistory = useCallback(
    async (limit: number = 20, offset: number = 0) => {
      return analyticsService.getHistory(limit, offset, db);
    },
    [db]
  );

  const getPersonalRecords = useCallback(async () => {
    return analyticsService.getPersonalRecords(db);
  }, [db]);

  const getStreakData = useCallback(async () => {
    return analyticsService.getStreakData(db);
  }, [db]);

  return {
    getSummary,
    getTrends,
    getMuscleDistribution,
    getHeatmapData,
    getHistory,
    getPersonalRecords,
    getStreakData,
    getLocalSummary,
    getLocalDistribution,
    getLocalTrends,
    getLocalHeatmap,
    fetchRemoteData,
  };
}
