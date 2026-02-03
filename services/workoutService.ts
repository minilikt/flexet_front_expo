import api from '@/lib/api';

export interface WorkoutPlanResponse {
    success: boolean;
    message: string;
    data: {
        plans: Array<{
            id: string;
            name: string;
            goal: string;
            level?: string;
            daysPerWeek: number;
            weeks: number;
            status: string;
            createdAt: string;
            sessions: Array<{
                id: string;
                weekNumber: number;
                dayNumber: number;
                dayLabel?: string;
                focus?: string;
                isCompleted: boolean;
                exercises: Array<{
                    id: string;
                    exerciseId: string;
                    sets: number;
                    reps: string;
                    weight?: number;
                    restMin?: number;
                    restMax?: number;
                    order: number;
                    exercise: {
                        id: string;
                        name: string;
                        gifUrl?: string;
                        instructions?: string[];
                    };
                }>;
            }>;
        }>;
    };
}

export interface ActiveSessionResponse {
    success: boolean;
    message: string;
    data: {
        session: {
            id: string;
            planId: string;
            weekNumber: number;
            dayNumber: number;
            dayLabel?: string;
            focus?: string;
            isCompleted: boolean;
            exercises: Array<{
                id: string;
                exerciseId: string;
                sets: number;
                reps: string;
                weight?: number;
                restMin?: number;
                restMax?: number;
                order: number;
                isCompleted: boolean;
                exercise: {
                    id: string;
                    name: string;
                    gifUrl?: string;
                    instructions?: string[];
                };
            }>;
        };
    };
}

export const workoutService = {
    getPlans: async (): Promise<WorkoutPlanResponse> => {
        console.log('[workoutService] Fetching user plans...');
        try {
            const response = await api.get('/workout/my-plans');
            console.log('[workoutService] Plans fetched successfully:', response.data);
            return response.data;
        } catch (error) {
            console.error('[workoutService] Error fetching plans:', error);
            throw error;
        }
    },

    getActiveSession: async (): Promise<ActiveSessionResponse> => {
        console.log('[workoutService] Fetching active session...');
        try {
            const response = await api.get('/workout/session');
            console.log('[workoutService] Active session fetched successfully:', response.data);
            return response.data;
        } catch (error) {
            console.error('[workoutService] Error fetching active session:', error);
            throw error;
        }
    },
};
