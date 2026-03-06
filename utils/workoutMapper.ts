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
  const meta = library[firstEx.exerciseId] || library[firstExId] || {};

  const currentExercise: ExerciseData = {
    id: firstExId, // Use id or fallback to exerciseId
    name: firstEx.exercise?.name || meta.name || 'Unknown Exercise',
    image:
      firstEx.exercise?.gifUrl ||
      firstEx.exercise?.gif_url ||
      meta.gifUrl ||
      meta.gif_url ||
      'https://api.builder.io/api/v1/image/assets/TEMP/9b56fbbf630de01e3ea216c45355184a5e633abd?width=485',
    totalSets: firstEx.sets || 3,
    completedSets: 0,
    sets: Array.from({ length: firstEx.sets || 3 }).map((_, i) => ({
      id: i + 1,
      weight: 0, // Default to 0, user will fill
      reps: defaultReps,
      isCompleted: false,
    })),
    instructions: firstEx.exercise?.instructions || meta.instructions || [],
    muscles: firstEx.exercise?.primary_muscles || firstEx.exercise?.primaryMuscles || firstEx.exercise?.muscles || firstEx.exercise?.targetMuscles || meta.primary_muscles || meta.primaryMuscles || meta.muscles || meta.targetMuscles || [],
  };

  const upcomingExercises: UpcomingExercise[] = upcomingRaw.map((ex: any, idx: number) => {
    const exId = ex.id || `${ex.exerciseId}-${idx + 1}`;
    console.log('[WorkoutMapper] Mapping upcoming exercise original index:', idx + 1, 'ID:', exId);
    const exMeta = library[ex.exerciseId] || {};
    return {
      id: exId,
      name: ex.exercise?.name || exMeta.name || 'Unknown Exercise',
      image:
        ex.exercise?.gifUrl ||
        ex.exercise?.gif_url ||
        exMeta.gifUrl ||
        exMeta.gif_url ||
        'https://api.builder.io/api/v1/image/assets/TEMP/85d404d0fa9377367c542e57d2c44dec36a290b0?width=120',
      totalSets: ex.sets || 3,
      completedSets: 0,
      instructions: ex.exercise?.instructions || exMeta.instructions || [],
      muscles: ex.exercise?.primary_muscles || ex.exercise?.primaryMuscles || ex.exercise?.muscles || ex.exercise?.targetMuscles || exMeta.primary_muscles || exMeta.primaryMuscles || exMeta.muscles || exMeta.targetMuscles || [],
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

  // Find the current exercise index
  let currentIndex = -1;
  console.log('[WorkoutMapper] Mapping progress. CurrentId:', currentExerciseId, 'Completed:', completedExerciseIds);
  if (currentExerciseId) {
    currentIndex = allExercises.findIndex((ex: any, idx: number) => {
      const exId = ex.id || `${ex.exerciseId}-${idx}`;
      const match = exId === currentExerciseId;
      if (match) console.log('[WorkoutMapper] Found current exercise for ID:', exId, 'at index:', idx);
      return match;
    });
  }

  // Fallback: first non-completed
  if (currentIndex === -1) {
    currentIndex = allExercises.findIndex((ex: any, idx: number) => {
      const exId = ex.id || `${ex.exerciseId}-${idx}`;
      return !completedExerciseIds.includes(exId);
    });
    if (currentIndex !== -1) console.log('[WorkoutMapper] Fallback: using first non-completed index:', currentIndex);
  }

  if (currentIndex === -1) {
    // All exercises completed or empty list - shouldn't happen but handle gracefully
    console.warn('[WorkoutMapper] No current exercise found, using original session');
    return mapWorkoutSession(backendSession);
  }

  const currentExRaw = allExercises[currentIndex];
  // Upcoming are those that are NOT completed AND NOT the current one
  const upcomingRaw = allExercises.filter((ex: any, idx: number) => {
    const exId = ex.id || `${ex.exerciseId}-${idx}`;
    return idx !== currentIndex && !completedExerciseIds.includes(exId);
  });

  const currentExId = currentExRaw.id || `${currentExRaw.exerciseId}-${currentIndex}`;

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
  if (savedSets && savedSets.length > 0) {
    const isMatchingId = currentExerciseId === currentExId;
    console.log('[WorkoutMapper] Set restoration check:', {
      isMatchingId,
      providedId: currentExerciseId,
      calculatedId: currentExId,
      savedSetsCount: savedSets.length,
      templateSetsCount: sets.length
    });

    if (isMatchingId) {
      sets = sets.map((set, i) => {
        const savedSet = savedSets[i];
        if (savedSet) {
          return {
            ...set,
            weight: typeof savedSet.weight === 'number' ? savedSet.weight : set.weight,
            reps: typeof savedSet.reps === 'number' ? savedSet.reps : set.reps,
            isCompleted: !!savedSet.isCompleted,
            duration: savedSet.duration || set.duration,
            startTime: savedSet.startTime || set.startTime,
            restDuration: savedSet.restDuration || set.restDuration,
          };
        }
        return set;
      });
      console.log('[WorkoutMapper] Merged sets for current exercise. Completed count:', sets.filter(s => s.isCompleted).length);
    }
  }

  const completedSets = sets.filter((s) => s.isCompleted).length;

  const library = backendSession.exerciseLibrary || {};
  const currentExMeta = library[currentExRaw.exerciseId] || library[currentExRaw.id] || {};

  const currentExercise: ExerciseData = {
    id: currentExId,
    name: currentExRaw.exercise?.name || currentExMeta.name || 'Unknown Exercise',
    image:
      currentExRaw.exercise?.gifUrl ||
      currentExRaw.exercise?.gif_url ||
      currentExMeta.gifUrl ||
      currentExMeta.gif_url ||
      'https://api.builder.io/api/v1/image/assets/TEMP/9b56fbbf630de01e3ea216c45355184a5e633abd?width=485',
    totalSets: currentExRaw.sets || 3,
    completedSets,
    sets,
    instructions: currentExRaw.exercise?.instructions || currentExMeta.instructions || [],
    muscles: currentExRaw.exercise?.primary_muscles || currentExRaw.exercise?.primaryMuscles || currentExRaw.exercise?.muscles || currentExRaw.exercise?.targetMuscles || currentExMeta.primary_muscles || currentExMeta.primaryMuscles || currentExMeta.muscles || currentExMeta.targetMuscles || [],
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
        ex.exercise?.gif_url ||
        exMeta.gifUrl ||
        exMeta.gif_url ||
        'https://api.builder.io/api/v1/image/assets/TEMP/85d404d0fa9377367c542e57d2c44dec36a290b0?width=120',
      totalSets: ex.sets || 3,
      completedSets: 0,
      instructions: ex.exercise?.instructions || exMeta.instructions || [],
      muscles: ex.exercise?.primary_muscles || ex.exercise?.primaryMuscles || ex.exercise?.muscles || ex.exercise?.targetMuscles || exMeta.primary_muscles || exMeta.primaryMuscles || exMeta.muscles || exMeta.targetMuscles || [],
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
        meta.gif_url ||
        'https://api.builder.io/api/v1/image/assets/TEMP/9b56fbbf630de01e3ea216c45355184a5e633abd?width=485',
      totalSets: ex.sets || 3,
      completedSets: 0,
      sets: Array.from({ length: ex.sets || 3 }).map((_, i) => ({
        id: i + 1,
        weight: 0,
        reps: 10, // Default to 10
        isCompleted: false,
      })),
      instructions: meta.instructions || [],
      muscles: meta.primary_muscles || meta.primaryMuscles || meta.muscles || meta.targetMuscles || [],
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
      instructions: ex.instructions || [],
      muscles: ex.muscles || [],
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
