import api from '@/lib/api';

export interface BlockEvaluation {
    id: string;
    planId: string;
    completionRate: number;
    avgSessionDuration: number;
    avgRpe: number;
    performanceTrend: number;
    muscleMetrics: Record<string, { sets: number; volumeLoad: number }>;
    actions: string[];
    createdAt: string;
}

export const planService = {
    getBlockEvaluation: async (planId: string): Promise<BlockEvaluation> => {
        console.log(`[planService] Fetching evaluation for plan: ${planId}`);
        const response = await api.get(`/plans/evaluation/${planId}`);
        return response.data.data;
    },

    evolvePlan: async (): Promise<any> => {
        console.log('[planService] Evolving plan...');
        const response = await api.post('/plans/evolve');
        return response.data.data;
    },
};
