import React from 'react';
import { View, Pressable, TextInput } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { ExerciseSet } from './ExerciseScreen';

export type SetStatus = 'upcoming' | 'current' | 'completed';

interface SetItemProps {
  set: ExerciseSet;
  status: SetStatus;
  onComplete?: () => void;
  onUpdate?: (updates: Partial<ExerciseSet>) => void;
  isTablet?: boolean;
}

const SetItem: React.FC<SetItemProps> = React.memo(({ set, status, onComplete, onUpdate, isTablet = false }) => {
  const isDisabled = status === 'upcoming';
  const isCompleted = status === 'completed';

  return (
    <Pressable
      onPress={!isDisabled ? onComplete : undefined}
      className={cn(
        "flex-row items-center justify-between py-3 rounded-2xl border mb-3",
        isCompleted ? "bg-primary border-primary" : "bg-card border-primary",
        isDisabled && "border-border shadow-none",
        !isDisabled && !isCompleted && "shadow-md shadow-primary/20",
        isTablet ? "py-4 px-6" : "py-3 px-3"
      )}
      style={({ pressed }) => [
        pressed && !isDisabled && { opacity: 0.7, transform: [{ scale: 0.98 }] }
      ]}
      accessible
      accessibilityLabel={`Set ${set.id}, ${set.weight} kg, ${set.reps} reps`}
      accessibilityRole="button"
      accessibilityState={{ checked: isCompleted, disabled: isDisabled }}
    >
      <View className="flex-row items-center gap-4 flex-1">
        <View
          className={cn(
            "w-6 h-6 rounded-full items-center justify-center border-2",
            isCompleted ? "bg-primary-foreground border-transparent" : "bg-transparent",
            isDisabled ? "border-muted-foreground" : "border-foreground"
          )}
        >
          {isCompleted && (
            <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
              <Path d="M3 7L6 10L11 5" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          )}
        </View>

        <Text className={cn(
          "font-bold",
          isCompleted ? "text-primary-foreground" : isDisabled ? "text-muted-foreground" : "text-foreground",
          isTablet ? "text-2xl" : "text-xl"
        )}>
          {set.id}
        </Text>
      </View>

      <View className="flex-row items-center gap-1.5 shrink">
        <View className="flex-row items-center gap-1 shrink">
          <TextInput
            className={cn(
              "px-1.5 py-1 rounded-xl font-bold text-center",
              isCompleted ? "bg-white/20 text-primary-foreground" : "bg-secondary text-foreground",
              isTablet ? "text-xl h-10 min-w-[60px]" : "text-lg h-9 min-w-[45px]",
              "flex-shrink"
            )}
            keyboardType="numeric"
            value={set.weight.toString()}
            onChangeText={(val) => onUpdate?.({ weight: parseFloat(val) || 0 })}
            editable={!isDisabled}
            selectTextOnFocus
          />
          <Text className={cn(
            isCompleted ? "text-primary-foreground" : isDisabled ? "text-muted-foreground" : "text-foreground",
            isTablet ? "text-sm" : "text-[10px]"
          )}>KG</Text>
        </View>

        <View className="flex-row items-center gap-1 shrink">
          <TextInput
            className={cn(
              "px-1.5 py-1 rounded-xl font-bold text-center",
              isCompleted ? "bg-white/20 text-primary-foreground" : "bg-secondary text-foreground",
              isTablet ? "text-xl h-10 min-w-[60px]" : "text-lg h-9 min-w-[45px]",
              "flex-shrink"
            )}
            keyboardType="numeric"
            value={set.reps.toString()}
            onChangeText={(val) => onUpdate?.({ reps: parseInt(val) || 0 })}
            editable={!isDisabled}
            selectTextOnFocus
          />
          <Text className={cn(
            isCompleted ? "text-primary-foreground" : isDisabled ? "text-muted-foreground" : "text-foreground",
            isTablet ? "text-sm" : "text-[10px]"
          )}>Reps</Text>
        </View>
      </View>
    </Pressable>
  );
});

export default SetItem;
