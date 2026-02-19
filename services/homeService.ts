import api from '@/lib/api';
import { localDbService } from './localDbService';
import { type SQLiteDatabase } from 'expo-sqlite';

export interface DashboardSummaryResponse {
  success: boolean;
  message: string;
  data: {
    summary: {
      currentStreak: number;
      progressPercent: number;
      weeklyTonnage: number;
      remainingCount: number;
    };
  };
}

export interface UserProfileResponse {
  success: boolean;
  message: string;
  data: {
    user: {
      id: string;
      email: string;
      name?: string;
      avatar?: string;
      goal?: string;
      trainingLevel?: string;
      // ... other fields as seen in schema.prisma and controller
    };
  };
}

export const homeService = {
  getDashboardSummary: async (db?: SQLiteDatabase): Promise<DashboardSummaryResponse> => {
    if (db) {
      try {
        const localSummary = await localDbService.getAnalytics(db, 'summary_Week'); // Defaulting to Week as seen in syncService
        if (localSummary) {
          console.log('[homeService] Dashboard summary fetched from LOCAL DB');
          return {
            success: true,
            message: 'Summary loaded from local cache',
            data: { summary: localSummary },
          };
        }
      } catch (localError) {
        console.warn('[homeService] Error fetching local summary:', localError);
      }
    }

    const response = await api.get('/analytics/summary');

    if (db && (response.data?.success || response.data?.status === 'success')) {
      localDbService
        .saveAnalytics(db, 'summary_Week', response.data.data.summary)
        .catch((e) => console.error('[homeService] Failed to cache summary locally:', e));
    }

    return response.data;
  },

  getUserProfile: async (db?: SQLiteDatabase): Promise<UserProfileResponse> => {
    if (db) {
      try {
        const localUser = await localDbService.getUserProfile(db);
        if (localUser) {
          console.log('[homeService] User profile fetched from LOCAL DB');
          return {
            success: true,
            message: 'Profile loaded from local storage',
            data: { user: localUser },
          };
        }
      } catch (localError) {
        console.warn('[homeService] Error fetching local profile:', localError);
      }
    }

    const response = await api.get('/users/profile');

    if (db && (response.data?.success || response.data?.status === 'success')) {
      localDbService
        .saveUserProfile(db, response.data.data.user)
        .catch((e) => console.error('[homeService] Failed to cache profile locally:', e));
    }

    return response.data;
  },
};
