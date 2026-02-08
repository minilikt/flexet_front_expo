import api from '@/lib/api';

export interface AnalyticsSummary {
    currentStreak: number;
    strikes: number; // For the "Strikes" UI label
    progressPercent: number;
    totalTonnage: number;
    remainingCount: number;
    caloriesBurned: number;
    totalDuration: number;
    totalWorkouts: number;
}

export interface HeatmapData {
    date: string;
    count: number;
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

export interface ProfileSummary {
    stats: {
        totalWorkouts: number;
        totalHours: number;
        totalExercises: number;
        currentStreak: number;
        consistency: number;
        bmi: number;
        bmiStatus: string;
        goalWeight: number;
    };
    bestOf: {
        name: string;
        weight: number;
        reps: number;
        icon: string;
    }[];
}

export const analyticsService = {
    getSummary: async (filter: string): Promise<AnalyticsSummary> => {
        console.log(`[analyticsService] Fetching summary for filter: ${filter}`);
        const response = await api.get(`/analytics/summary?filter=${filter}`);
        console.log('[analyticsService] Summary response:', response.data);
        const summary = response.data.data.summary;
        // Map currentStreak to strikes for the UI
        return { ...summary, strikes: summary.currentStreak };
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

    getHeatmapData: async (days: number = 90): Promise<HeatmapData[]> => {
        console.log(`[analyticsService] Fetching heatmap for ${days} days`);
        const response = await api.get(`/analytics/heatmap?days=${days}`);
        console.log('[analyticsService] Heatmap response:', response.data);
        return response.data.data.data;
    },

    getProfileSummary: async (): Promise<ProfileSummary> => {
        console.log('[analyticsService] Fetching profile summary');
        const response = await api.get('/analytics/profile-summary');
        console.log('[analyticsService] Profile summary response:', response.data);
        return response.data.data;
    },

    getHistory: async (limit: number = 20, offset: number = 0): Promise<any> => {
        console.log(`[analyticsService] Fetching history limit:${limit} offset:${offset}`);
        const response = await api.get(`/analytics/history?limit=${limit}&offset=${offset}`);
        return response.data;
    }
};
