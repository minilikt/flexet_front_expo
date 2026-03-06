// Exercise Set Data Interface
export interface ExerciseSet {
  id: number;
  weight: number;
  reps: number;
  isCompleted: boolean;
  startTime?: number; // Timestamp when set started
  duration?: number; // Seconds elapsed
  restDuration?: number; // Seconds rested after this set
}

// Exercise Data Interface
export interface ExerciseData {
  id: string;
  name: string;
  image: string | any;
  sets: ExerciseSet[];
  totalSets: number;
  completedSets: number;
  startTime?: number; // Timestamp when exercise started
  duration?: number; // Total seconds for this exercise
  instructions?: string[];
  muscles?: any[];
}

// Upcoming Exercise Interface
export interface UpcomingExercise {
  id: string;
  name: string;
  image: string | any;
  totalSets: number;
  completedSets: number;
  instructions?: string[];
  muscles?: any[];
}

// Workout Session Interface
export interface WorkoutSession {
  id: string;
  title: string;
  currentTime: string;
  currentExercise: ExerciseData;
  upcomingExercises: UpcomingExercise[];
  restTimer: {
    currentTime: string;
    isActive: boolean;
  };
}

// Component Props Interface
export interface ExerciseScreenProps {
  session: WorkoutSession;
  onBack: () => void;
  onFinish: () => Promise<void>;
  onSetComplete: (setId: number) => void;
  onAddSet: () => void;
  onTimerAdjust: (adjustment: number) => void;
  onSkipRest: () => void;
  onExerciseSelect: (exerciseId: string) => void;
  onExerciseRemove: (exerciseId: string) => void;
  onExerciseRename: (exerciseId: string, newName: string) => void;
  saving: boolean;
  status: Record<string, 'finished' | 'unfinished'>;
}

export interface WorkoutSet {
  id: number;
  weight: number;
  reps: number;
  isCompleted: boolean;
}

export interface Exercise {
  id: string;
  name: string;
  image: string | any;
  totalSets: number;
  completedSets: number;
  sets?: Set[]; // optional for upcoming exercises
}

export interface RestTimer {
  currentTime: string;
  isActive: boolean;
}
