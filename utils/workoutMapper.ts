import { WorkoutSession, ExerciseData, UpcomingExercise, ExerciseSet } from '@/types';
import { formatTime } from '@/lib/utils';

export const mapWorkoutSession = (backendSession: any): WorkoutSession | null => {
    if (!backendSession) return null;

    const exercises = backendSession.exercises || [];
    if (exercises.length === 0) return null;

    // First exercise is the current one
    const currentExRaw = exercises[0];
    const upcomingRaw = exercises.slice(1);

    // Parse reps string (e.g., "8-12" -> 8)
    const parseReps = (repsStr: string): number => {
        const match = repsStr.match(/^\d+/);
        return match ? parseInt(match[0]) : 10;
    };

    const defaultReps = parseReps(currentExRaw.reps || '10');

    const currentExercise: ExerciseData = {
        id: currentExRaw.id, // This is the workoutExerciseId
        name: currentExRaw.exercise?.name || 'Unknown Exercise',
        image: currentExRaw.exercise?.gifUrl || 'https://api.builder.io/api/v1/image/assets/TEMP/9b56fbbf630de01e3ea216c45355184a5e633abd?width=485',
        totalSets: currentExRaw.sets || 3,
        completedSets: 0,
        sets: Array.from({ length: currentExRaw.sets || 3 }).map((_, i) => ({
            id: i + 1,
            weight: 0, // Default to 0, user will fill
            reps: defaultReps,
            isCompleted: false,
        })),
    };

    const upcomingExercises: UpcomingExercise[] = upcomingRaw.map((ex: any) => ({
        id: ex.id,
        name: ex.exercise?.name || 'Unknown Exercise',
        image: ex.exercise?.gifUrl || 'https://api.builder.io/api/v1/image/assets/TEMP/85d404d0fa9377367c542e57d2c44dec36a290b0?width=120',
        totalSets: ex.sets || 3,
        completedSets: 0,
    }));

    return {
        id: backendSession.id,
        title: `${backendSession.dayLabel || 'Day'} - ${backendSession.focus || 'Workout'}`,
        currentTime: '00:00',
        currentExercise,
        upcomingExercises,
        restTimer: {
            currentTime: formatTime(60), // Default 60s rest
            isActive: false,
        },
    };
};
