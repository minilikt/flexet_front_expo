import api from '@/lib/api';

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
    getDashboardSummary: async (): Promise<DashboardSummaryResponse> => {
        const response = await api.get('/analytics/summary');
        return response.data;
    },

    getUserProfile: async (): Promise<UserProfileResponse> => {
        const response = await api.get('/users/profile');
        return response.data;
    },
};
