import React, { useState, useCallback } from 'react';
import { View, TouchableOpacity, Image, TextInput } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import ExerciseOptionsMenu from './menuOptions';
import { UpcomingExercise } from './ExerciseScreen';

interface UpcomingExercisesProps {
  exercises: UpcomingExercise[];
  onExerciseSelect?: (exerciseId: string) => void;
  onExerciseRemove?: (exerciseId: string) => void;
  onExerciseRename?: (exerciseId: string, newName: string) => void;
  isTablet?: boolean;
}

const UpcomingExercises: React.FC<UpcomingExercisesProps> = React.memo(({
  exercises,
  onExerciseSelect,
  onExerciseRemove,
  onExerciseRename,
  isTablet = false
}) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [isRenaming, setIsRenaming] = useState<string | null>(null);

  const handleRename = useCallback((exerciseId: string, currentName: string) => {
    setRenameInput(currentName);
    setIsRenaming(exerciseId);
    setActiveMenu(null);
  }, []);

  const confirmRename = useCallback((exerciseId: string) => {
    if (renameInput.trim()) {
      onExerciseRename?.(exerciseId, renameInput.trim());
    }
    setIsRenaming(null);
    setRenameInput('');
  }, [renameInput, onExerciseRename]);

  const cancelRename = useCallback(() => {
    setIsRenaming(null);
    setRenameInput('');
  }, []);

  return (
    <View className="gap-4 px-6">
      {exercises.map((exercise, index) => (
        <View key={exercise.id} className="relative">
          <TouchableOpacity
            onPress={() => onExerciseSelect?.(exercise.id)}
            className="flex-row items-center gap-6"
            accessible
            accessibilityLabel={`Select ${exercise.name}`}
            accessibilityRole="button"
          >
            <View className={cn("w-[60px] overflow-hidden rounded-xl", isTablet ? "h-[75px]" : "h-[70px]")}>
              <Image
                source={{ uri: exercise.image }}
                className="w-full h-full bg-card"
                resizeMode="cover"
              />
            </View>

            <View className="flex-1 flex-row items-center justify-between">
              <View className="flex-1">
                {isRenaming === exercise.id ? (
                  <View className="flex-row items-center gap-2">
                    <TextInput
                      value={renameInput}
                      onChangeText={setRenameInput}
                      className={cn(
                        "flex-1 font-bold px-3 py-2 rounded-lg border text-foreground bg-card border-primary",
                        isTablet ? "text-xl" : "text-lg"
                      )}
                      autoFocus
                      onSubmitEditing={() => confirmRename(exercise.id)}
                      placeholder="Exercise name"
                      placeholderTextColor="#9CA3AF"
                    />
                    <TouchableOpacity onPress={() => confirmRename(exercise.id)} className="p-2">
                      <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
                        <Path d="M3 8L6 11L13 4" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" />
                      </Svg>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={cancelRename} className="p-2">
                      <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
                        <Path d="M12 4L4 12M4 4L12 12" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                      </Svg>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <Text className={cn("font-bold text-foreground", isTablet ? "text-xl" : "text-lg")}>
                      {exercise.name}
                    </Text>
                    <Text className={cn("font-bold text-muted-foreground", isTablet ? "text-sm" : "text-xs")}>
                      {exercise.completedSets}/{exercise.totalSets} Done
                    </Text>
                  </>
                )}
              </View>

              {isRenaming !== exercise.id && (
                <TouchableOpacity
                  onPress={() => setActiveMenu(activeMenu === exercise.id ? null : exercise.id)}
                  className="p-2"
                  accessible
                  accessibilityLabel="Exercise options"
                  accessibilityRole="button"
                >
                  <Svg width={16} height={3} viewBox="0 0 19 5" fill="none">
                    <Circle cx={15.8} cy={2.5} r={1.1} stroke="#9CA3AF" strokeWidth={2} />
                    <Circle cx={9.1} cy={2.5} r={1.1} stroke="#9CA3AF" strokeWidth={2} />
                    <Circle cx={2.4} cy={2.5} r={1.1} stroke="#9CA3AF" strokeWidth={2} />
                  </Svg>
                </TouchableOpacity>
              )}
            </View>
          </TouchableOpacity>

          <ExerciseOptionsMenu
            isVisible={activeMenu === exercise.id}
            onClose={() => setActiveMenu(null)}
            onRemove={() => onExerciseRemove?.(exercise.id)}
            onRename={() => handleRename(exercise.id, exercise.name)}
            isTablet={isTablet}
          />

          {index < exercises.length - 1 && (
            <View className="h-[1px] ml-[80px] mt-4 bg-border" />
          )}
        </View>
      ))}
    </View>
  );
});

export default UpcomingExercises;
