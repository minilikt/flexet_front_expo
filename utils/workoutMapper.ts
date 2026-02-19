import { WorkoutSession, ExerciseData, UpcomingExercise, ExerciseSet } from '@/types';
import { formatTime } from '@/lib/utils';

export const mapWorkoutSession = (backendSession: any): WorkoutSession | null => {
  if (!backendSession) return null;

  const exercises = backendSession.exercises || [];
  if (exercises.length === 0) return null;

  // Parse reps string (e.g., "8-12" -> 8)
  const parseReps = (repsStr: string): number => {
    const match = repsStr?.match(/^\d+/);
    return match ? parseInt(match[0]) : 10;
  };

  const firstEx = exercises[0];
  const upcomingRaw = exercises.slice(1);
  const firstExId = firstEx.id || `${firstEx.exerciseId}-0`;
  const defaultReps = parseReps(firstEx.reps || '10');
  const library = backendSession.exerciseLibrary || {};
  const meta = library[firstExId] || {};

  const currentExercise: ExerciseData = {
    id: firstExId, // Use id or fallback to exerciseId
    name: firstEx.exercise?.name || meta.name || 'Unknown Exercise',
    image:
      firstEx.exercise?.gifUrl ||
      meta.gifUrl ||
      'https://api.builder.io/api/v1/image/assets/TEMP/9b56fbbf630de01e3ea216c45355184a5e633abd?width=485',
    totalSets: firstEx.sets || 3,
    completedSets: 0,
    sets: Array.from({ length: firstEx.sets || 3 }).map((_, i) => ({
      id: i + 1,
      weight: 0, // Default to 0, user will fill
      reps: defaultReps,
      isCompleted: false,
    })),
  };

  const upcomingExercises: UpcomingExercise[] = upcomingRaw.map((ex: any, idx: number) => {
    const exId = ex.id || `${ex.exerciseId}-${idx + 1}`;
    const exMeta = library[ex.exerciseId] || {};
    return {
      id: exId,
      name: ex.exercise?.name || exMeta.name || 'Unknown Exercise',
      image:
        ex.exercise?.gifUrl ||
        exMeta.gifUrl ||
        'https://api.builder.io/api/v1/image/assets/TEMP/85d404d0fa9377367c542e57d2c44dec36a290b0?width=120',
      totalSets: ex.sets || 3,
      completedSets: 0,
    };
  });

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

/**
 * Maps workout session with progress tracking for resume functionality
 * Filters out completed exercises and sets the correct current exercise
 */
export const mapWorkoutSessionWithProgress = (
  backendSession: any,
  completedExerciseIds: string[] = [],
  currentExerciseId?: string,
  savedSets?: any[]
): WorkoutSession | null => {
  if (!backendSession) return null;

  const allExercises = backendSession.exercises || [];
  if (allExercises.length === 0) return null;

  // Filter out completed exercises
  const remainingExercises = allExercises.filter(
    (ex: any, idx: number) => !completedExerciseIds.includes(ex.id || `${ex.exerciseId}-${idx}`)
  );

  if (remainingExercises.length === 0) {
    // All exercises completed - shouldn't happen but handle gracefully
    console.warn('[WorkoutMapper] All exercises completed, using original session');
    return mapWorkoutSession(backendSession);
  }

  // Use the first remaining exercise as current
  const currentExRaw = remainingExercises[0];
  const upcomingRaw = remainingExercises.slice(1);

  // Find original index for ID consistency
  const originalIndex = allExercises.indexOf(currentExRaw);
  const currentExId = currentExRaw.id || `${currentExRaw.exerciseId}-${originalIndex}`;

  // Parse reps string
  const parseReps = (repsStr: string): number => {
    const match = repsStr.match(/^\d+/);
    return match ? parseInt(match[0]) : 10;
  };

  const defaultReps = parseReps(currentExRaw.reps || '10');

  // Create sets for current exercise
  let sets: ExerciseSet[] = Array.from({ length: currentExRaw.sets || 3 }).map((_, i) => ({
    id: i + 1,
    weight: 0,
    reps: defaultReps,
    isCompleted: false,
  }));

  // Restore saved sets if this is the exercise user was on
  if (currentExerciseId === currentExId && savedSets && savedSets.length > 0) {
    sets = sets.map((set, i) => {
      const savedSet = savedSets[i];
      if (savedSet) {
        return {
          ...set,
          weight: savedSet.weight || set.weight,
          reps: savedSet.reps || set.reps,
          isCompleted: savedSet.isCompleted || false,
        };
      }
      return set;
    });
  }

  const completedSets = sets.filter((s) => s.isCompleted).length;

  const library = backendSession.exerciseLibrary || {};
  const currentExMeta = library[currentExRaw.exerciseId] || library[currentExRaw.id] || {};

  const currentExercise: ExerciseData = {
    id: currentExId,
    name: currentExRaw.exercise?.name || currentExMeta.name || 'Unknown Exercise',
    image:
      currentExRaw.exercise?.gifUrl ||
      currentExMeta.gifUrl ||
      'https://api.builder.io/api/v1/image/assets/TEMP/9b56fbbf630de01e3ea216c45355184a5e633abd?width=485',
    totalSets: currentExRaw.sets || 3,
    completedSets,
    sets,
  };

  const upcomingExercises: UpcomingExercise[] = upcomingRaw.map((ex: any) => {
    const origIdx = allExercises.indexOf(ex);
    const exId = ex.id || `${ex.exerciseId}-${origIdx}`;
    const exMeta = library[ex.exerciseId] || library[ex.id] || {};
    return {
      id: exId,
      name: ex.exercise?.name || exMeta.name || 'Unknown Exercise',
      image:
        ex.exercise?.gifUrl ||
        exMeta.gifUrl ||
        'https://api.builder.io/api/v1/image/assets/TEMP/85d404d0fa9377367c542e57d2c44dec36a290b0?width=120',
      totalSets: ex.sets || 3,
      completedSets: 0,
    };
  });

  return {
    id: backendSession.id,
    title: `${backendSession.dayLabel || 'Day'} - ${backendSession.focus || 'Workout'}`,
    currentTime: '00:00',
    currentExercise,
    upcomingExercises,
    restTimer: {
      currentTime: formatTime(60),
      isActive: false,
    },
  };
};

/**
 * Maps a session from the internal PlanJson structure to the WorkoutSession UI model
 */
export const mapLocalSessionToWorkout = (
  planSession: any,
  exerciseLibrary: Record<string, any> = {}
): WorkoutSession | null => {
  if (!planSession) return null;

  const exercises = planSession.exercises || [];
  if (exercises.length === 0) return null;

  const mappedExercises = exercises.map((ex: any, idx: number) => {
    const meta = exerciseLibrary[ex.exerciseId] || {};
    return {
      id: ex.id || `${ex.exerciseId}-${idx}`,
      name: meta.name || 'Unknown Exercise',
      image:
        meta.gifUrl ||
        'https://api.builder.io/api/v1/image/assets/TEMP/9b56fbbf630de01e3ea216c45355184a5e633abd?width=485',
      totalSets: ex.sets || 3,
      completedSets: 0,
      sets: Array.from({ length: ex.sets || 3 }).map((_, i) => ({
        id: i + 1,
        weight: 0,
        reps: 10, // Default to 10
        isCompleted: false,
      })),
    };
  });

  const currentExercise = mappedExercises[0];
  const upcomingExercises: UpcomingExercise[] = mappedExercises
    .slice(1)
    .map((ex: any, idx: number) => ({
      id: ex.id,
      name: ex.name,
      image: ex.image,
      totalSets: ex.totalSets,
      completedSets: 0,
    }));

  return {
    id: `local_session_${planSession.day}`, // Synthetic ID if none
    title: `Day ${planSession.day} - ${planSession.focus || 'Workout'}`,
    currentTime: '00:00',
    currentExercise,
    upcomingExercises,
    restTimer: {
      currentTime: formatTime(60),
      isActive: false,
    },
  };
};
