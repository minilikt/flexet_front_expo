import api from '@/lib/api';

export interface AnalyticsSummary {
    currentStreak: number;
    progressPercent: number;
    totalTonnage: number;
    remainingCount: number;
    caloriesBurned: number;
    totalDuration: number;
    totalWorkouts: number;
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

export const analyticsService = {
    getSummary: async (filter: string): Promise<AnalyticsSummary> => {
        console.log(`[analyticsService] Fetching summary for filter: ${filter}`);
        const response = await api.get(`/analytics/summary?filter=${filter}`);
        console.log('[analyticsService] Summary response:', response.data);
        return response.data.data.summary;
    },

    getTrends: async (metric: string, filter: string): Promise<ChartData> => {
        console.log(`[analyticsService] Fetching trends for metric: ${metric}, filter: ${filter}`);
        const response = await api.get(`/analytics/trends?metric=${metric}&filter=${filter}`);
        console.log(`[analyticsService] Trends ${metric} response:`, response.data);
        return response.data.data;
    },

    getMuscleDistribution: async (filter: string): Promise<MuscleDistribution> => {
        console.log(`[analyticsService] Fetching muscle distribution for filter: ${filter}`);
        const response = await api.get(`/analytics/muscles?filter=${filter}`);
        console.log('[analyticsService] Muscle distribution response:', response.data);
        return response.data.data.distribution;
    },
};
