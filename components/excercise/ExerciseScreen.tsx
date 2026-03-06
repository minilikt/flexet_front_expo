import React, { useEffect, useCallback, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cn } from '@/lib/utils';
import { Text } from '@/components/ui/text';
import { useDevice } from '@/hooks/useDevice';

import ExerciseOptionsMenu from './menuOptions';
import ExerciseHeader from './ExerciseHeader';
import ExerciseProgress from './ExerciseProgress';
import SetItem, { SetStatus } from './SetItem';
import UpcomingExercises from './UpcomingExercises';
import RestTimer from './ResetTimer';
import AddSetButton from '../buttons/AddSet.button';

export interface ExerciseSet {
  id: number;
  weight: number;
  reps: number;
  isCompleted: boolean;
}

export interface ExerciseData {
  id: string;
  name: string;
  image: string;
  sets: ExerciseSet[];
  totalSets: number;
  completedSets: number;
  instructions?: string[];
  muscles?: any[];
}

export interface UpcomingExercise {
  id: string;
  name: string;
  image: string;
  totalSets: number;
  completedSets: number;
  instructions?: string[];
  muscles?: any[];
}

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

export interface ExerciseScreenProps {
  className?: string;
  session: WorkoutSession;
  onBack?: () => void;
  status?: Record<string, 'finished' | 'unfinished'>;
  saving?: boolean;
  onFinish?: () => void;
  onPause?: () => void;
  onSetComplete?: (setId: number) => void;
  onSetUpdate?: (setId: number, updates: Partial<ExerciseSet>) => void;
  onAddSet?: () => void;
  onTimerAdjust?: (adjustment: number) => void;
  onSkipRest?: () => void;
  onExerciseSelect?: (exerciseId: string) => void;
  onExerciseRemove?: (exerciseId: string) => void;
  onExerciseRename?: (exerciseId: string, newName: string) => void;
}

export default function ExerciseScreen({
  className,
  session,
  onBack,
  onFinish,
  onPause,
  onSetComplete,
  onSetUpdate,
  onAddSet,
  onTimerAdjust,
  onSkipRest,
  onExerciseSelect,
  onExerciseRemove,
  onExerciseRename,
  status,
  saving,
}: ExerciseScreenProps) {
  const { isTablet } = useDevice();

  const allSetsCompleted = useMemo(
    () => session.currentExercise.sets.every((set) => set.isCompleted),
    [session.currentExercise.sets]
  );

  const firstIncompleteSet = useMemo(
    () => session.currentExercise.sets.find((set) => !set.isCompleted),
    [session.currentExercise.sets]
  );

  const firstIncompleteSetId = firstIncompleteSet?.id || session.currentExercise.sets.length + 1;
  const hasNextExercise = session.upcomingExercises.length > 0;
  /* [DEBUG] ExerciseScreen Render */
  console.log('[DEBUG] ExerciseScreen rendering. Session:', session.id, 'Title:', session.title);

  const handleSetComplete = useCallback(
    (setId: number) => {
      console.log('[DEBUG] ExerciseScreen: handleSetComplete called for setId:', setId);
      if (setId === firstIncompleteSetId) {
        console.log(
          '[DEBUG] ExerciseScreen: Set is the first incomplete set. Triggering onSetComplete.'
        );
        onSetComplete?.(setId);
      } else {
        console.log(
          '[DEBUG] ExerciseScreen: Clicked set',
          setId,
          'but first incomplete is',
          firstIncompleteSetId
        );
      }
    },
    [firstIncompleteSetId, onSetComplete]
  );

  const handleContinue = useCallback(() => {
    console.log('[DEBUG] ExerciseScreen: handleContinue called. HasNext:', hasNextExercise);
    if (hasNextExercise) {
      const nextExerciseId = session.upcomingExercises[0].id;
      console.log('[DEBUG] ExerciseScreen: Selecting next exercise:', nextExerciseId);
      onExerciseSelect?.(nextExerciseId);
    } else {
      console.log('[DEBUG] ExerciseScreen: Identifying as finish.');
      onFinish?.();
    }
  }, [hasNextExercise, session.upcomingExercises, onExerciseSelect, onFinish]);

  const getSetStatus = useCallback(
    (setId: number): SetStatus => {
      const set = session.currentExercise.sets.find((s) => s.id === setId);
      if (!set) return 'upcoming';
      if (set.isCompleted) return 'completed';
      if (setId === firstIncompleteSetId) return 'current';
      return 'upcoming';
    },
    [session.currentExercise.sets, firstIncompleteSetId]
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ExerciseHeader
        title={session.title}
        currentTime={session.currentTime}
        onBack={onBack}
        onFinish={onFinish}
        onPause={onPause}
        isTablet={isTablet}
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }}>
        <View className="gap-9 py-8">
          <ExerciseProgress exercise={session.currentExercise} isTablet={isTablet} />

          <View className="gap-6 px-4">
            {session.currentExercise.sets.map((set) => (
              <SetItem
                key={set.id}
                set={set}
                status={getSetStatus(set.id)}
                onComplete={() => handleSetComplete(set.id)}
                onUpdate={(updates) => onSetUpdate?.(set.id, updates)}
                isTablet={isTablet}
              />
            ))}

            {allSetsCompleted ? (
              <TouchableOpacity
                onPress={handleContinue}
                className="relative"
                accessible={true}
                accessibilityLabel={
                  hasNextExercise ? 'Continue to next exercise' : 'Finish workout'
                }
                accessibilityRole="button">
                <View
                  className={cn(
                    'elevation-10 h-14 items-center justify-center rounded-2xl bg-green-600 shadow-lg shadow-black/30'
                  )}>
                  <Text className={cn('font-bold text-white', isTablet ? 'text-lg' : 'text-base')}>
                    {hasNextExercise ? 'Continue to Next Exercise' : 'Finish Workout'}
                  </Text>
                </View>
              </TouchableOpacity>
            ) : (
              <AddSetButton onAddSet={onAddSet} isTablet={isTablet} />
            )}
          </View>

          {!allSetsCompleted && (
            <UpcomingExercises
              exercises={session.upcomingExercises}
              onExerciseSelect={onExerciseSelect}
              onExerciseRemove={onExerciseRemove}
              onExerciseRename={onExerciseRename}
              isTablet={isTablet}
            />
          )}

          <TouchableOpacity
            onPress={onPause}
            disabled={saving}
            className="elevation-10 mx-4 h-14 items-center justify-center rounded-2xl bg-amber-500 shadow-lg shadow-black/30"
            accessible={true}
            accessibilityLabel="Pause workout"
            accessibilityRole="button">
            <Text className={cn('font-bold text-white', isTablet ? 'text-lg' : 'text-base')}>
              {saving ? 'Pausing...' : 'Pause Workout'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {session.restTimer.isActive && (
        <View className="absolute bottom-0 left-0 right-0">
          <RestTimer
            currentTime={session.restTimer.currentTime}
            isActive={true}
            onTimerAdjust={(adj) => onTimerAdjust?.(adj)}
            onSkip={() => {
              onSkipRest?.();
            }}
            isTablet={isTablet}
          />
        </View>
      )}
    </SafeAreaView>
  );
}
