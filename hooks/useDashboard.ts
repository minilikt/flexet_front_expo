import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { dashboardData } from '@/lib/data/dashboard';
import { UserProfile } from '@/lib/data/profile';

export function useDashboard() {
  const db = useSQLiteContext();

  const getDashboardData = useCallback(
    async (user?: UserProfile | null) => {
      return dashboardData.get(db, user);
    },
    [db]
  );

  const refreshDashboard = useCallback(async () => {
    return dashboardData.refreshLocal(db);
  }, [db]);

  return {
    getDashboardData,
    refreshDashboard,
  };
}
