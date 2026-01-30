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
        const response = await api.get(`/analytics/summary?filter=${filter}`);
        return response.data.data.summary;
    },

    getTrends: async (metric: string, filter: string): Promise<ChartData> => {
        const response = await api.get(`/analytics/trends?metric=${metric}&filter=${filter}`);
        return response.data.data;
    },

    getMuscleDistribution: async (filter: string): Promise<MuscleDistribution> => {
        const response = await api.get(`/analytics/muscles?filter=${filter}`);
        return response.data.data.distribution;
    },
};
