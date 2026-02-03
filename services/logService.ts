import api from '@/lib/api';

export interface LogSubmissionPayload {
    sessionId: string;
    durationMinutes: number;
    perceivedDifficulty: number;
    notes?: string;
    exercises: Array<{
        workoutExerciseId: string;
        sets: Array<{
            setNumber: number;
            weight: number;
            reps: number;
            rpe?: number;
            isPR?: boolean;
        }>;
        feedback?: {
            preference?: string;
            difficulty?: number;
            notes?: string;
        };
    }>;
}

export const logService = {
    submitSession: async (payload: LogSubmissionPayload) => {
        console.log('[logService] Submitting session log...', payload);
        try {
            const response = await api.post('/logs/submit', payload);
            console.log('[logService] Session submitted successfully:', response.data);
            return response.data;
        } catch (error) {
            console.error('[logService] Error submitting session log:', error);
            throw error;
        }
    },
};
