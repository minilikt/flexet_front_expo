import React, { useState, useCallback } from 'react';
import { View, TouchableOpacity, Image } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { ExerciseDetailSheet } from '@/components/workout/ExerciseDetailSheet';
import { ExerciseDetailSheetV3 } from '@/components/workout/ExerciseDetailSheetV3';
import { ExerciseCardData } from '@/components/workout/exercise.cards';
import { UpcomingExercise } from './ExerciseScreen';

interface UpcomingExercisesProps {
  exercises: UpcomingExercise[];
  onExerciseSelect?: (exerciseId: string) => void;
  onExerciseRemove?: (exerciseId: string) => void;
  onExerciseRename?: (exerciseId: string, newName: string) => void;
  isTablet?: boolean;
}

const UpcomingExercises: React.FC<UpcomingExercisesProps> = React.memo(
  ({ exercises, onExerciseSelect, onExerciseRemove, onExerciseRename, isTablet = false }) => {
    const [selectedExercise, setSelectedExercise] = useState<ExerciseCardData | null>(null);
    const [isDetailSheetVisible, setIsDetailSheetVisible] = useState(false);

    const handleShowDetails = useCallback((exercise: UpcomingExercise) => {
      // Convert UpcomingExercise to ExerciseCardData format
      const exerciseData: ExerciseCardData = {
        id: exercise.id,
        title: exercise.name,
        day: 'Upcoming',
        duration: '0',
        exerciseCount: `${exercise.totalSets}`,
        tut: 'N/A',
        calories: '0 kcal',
        completed: exercise.completedSets === exercise.totalSets,
        image: exercise.image,
        instructions: exercise.instructions,
        muscles: exercise.muscles,
      };
      setSelectedExercise(exerciseData);
      setIsDetailSheetVisible(true);
    }, []);

    return (
      <View className="gap-4 px-6">
        {exercises.map((exercise, index) => (
          <View key={exercise.id} className="relative">
            <TouchableOpacity
              onPress={() => handleShowDetails(exercise)}
              className="flex-row items-center gap-6"
              accessible
              accessibilityLabel={`Select ${exercise.name}`}
              accessibilityRole="button">
              <View
                className={cn(
                  'w-[60px] overflow-hidden rounded-xl',
                  isTablet ? 'h-[75px]' : 'h-[70px]'
                )}>
                <Image
                  source={{ uri: exercise.image }}
                  className="h-full w-full bg-card"
                  resizeMode="cover"
                />
              </View>

              <View className="flex-1 flex-row items-center justify-between">
                <View className="flex-1">
                  <Text
                    className={cn('font-bold text-foreground', isTablet ? 'text-xl' : 'text-lg')}>
                    {exercise.name}
                  </Text>
                  <Text
                    className={cn(
                      'font-bold text-muted-foreground',
                      isTablet ? 'text-sm' : 'text-xs'
                    )}>
                    {exercise.completedSets}/{exercise.totalSets} Done
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => handleShowDetails(exercise)}
                  className="p-2"
                  accessible
                  accessibilityLabel="View exercise details"
                  accessibilityRole="button">
                  <Svg width={16} height={3} viewBox="0 0 19 5" fill="none">
                    <Circle cx={15.8} cy={2.5} r={1.1} stroke="#9CA3AF" strokeWidth={2} />
                    <Circle cx={9.1} cy={2.5} r={1.1} stroke="#9CA3AF" strokeWidth={2} />
                    <Circle cx={2.4} cy={2.5} r={1.1} stroke="#9CA3AF" strokeWidth={2} />
                  </Svg>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>

            {index < exercises.length - 1 && <View className="ml-[80px] mt-4 h-[1px] bg-border" />}
          </View>
        ))}

        <ExerciseDetailSheetV3
          isVisible={isDetailSheetVisible}
          onClose={() => {
            setIsDetailSheetVisible(false);
            setSelectedExercise(null);
          }}
          onRemove={() => {
            if (selectedExercise) {
              onExerciseRemove?.(selectedExercise.id);
              setIsDetailSheetVisible(false);
              setSelectedExercise(null);
            }
          }}
          exercise={selectedExercise}
        />
      </View>
    );
  }
);

export default UpcomingExercises;
