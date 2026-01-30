import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { ExerciseSet } from './ExerciseScreen';

export type SetStatus = 'upcoming' | 'current' | 'completed';

interface SetItemProps {
  set: ExerciseSet;
  status: SetStatus;
  onComplete?: () => void;
  isTablet?: boolean;
}

const SetItem: React.FC<SetItemProps> = React.memo(({ set, status, onComplete, isTablet = false }) => {
  const isDisabled = status === 'upcoming';
  const isCompleted = status === 'completed';

  return (
    <TouchableOpacity
      onPress={!isDisabled ? onComplete : undefined}
      activeOpacity={isDisabled ? 1 : 0.7}
      className={cn(
        "flex-row items-center justify-between px-4 py-3 rounded-2xl border mb-3",
        isCompleted ? "bg-primary border-primary" : "bg-card border-primary",
        isDisabled && "border-border shadow-none",
        !isDisabled && !isCompleted && "shadow-md shadow-primary/20",
        isTablet ? "py-4 px-6" : "py-3 px-4"
      )}
      accessible
      accessibilityLabel={`Set ${set.id}, ${set.weight} kg, ${set.reps} reps`}
      accessibilityRole="button"
      accessibilityState={{ checked: isCompleted, disabled: isDisabled }}
    >
      <View className="flex-row items-center gap-4">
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

      <View className="flex-row items-center gap-3">
        <View className={cn(
          "px-3 py-2 rounded-xl min-w-[64px]",
          isCompleted ? "bg-white/20" : "bg-secondary"
        )}>
          <Text className={cn(
            "font-bold text-center",
            isCompleted ? "text-primary-foreground" : "text-foreground",
            isTablet ? "text-2xl" : "text-xl"
          )}>
            {set.weight}
          </Text>
        </View>
        <Text className={cn(
          isCompleted ? "text-primary-foreground" : isDisabled ? "text-muted-foreground" : "text-foreground",
          isTablet ? "text-base" : "text-sm"
        )}>KG</Text>
      </View>

      <View className="flex-row items-center gap-3">
        <View className={cn(
          "px-3 py-2 rounded-xl min-w-[64px]",
          isCompleted ? "bg-white/20" : "bg-secondary"
        )}>
          <Text className={cn(
            "font-bold text-center",
            isCompleted ? "text-primary-foreground" : "text-foreground",
            isTablet ? "text-2xl" : "text-xl"
          )}>
            {set.reps}
          </Text>
        </View>
        <Text className={cn(
          isCompleted ? "text-primary-foreground" : isDisabled ? "text-muted-foreground" : "text-foreground",
          isTablet ? "text-base" : "text-sm"
        )}>Reps</Text>
      </View>
    </TouchableOpacity>
  );
});

export default SetItem;
