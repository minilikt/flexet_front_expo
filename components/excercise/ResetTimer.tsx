import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface RestTimerProps {
  currentTime: string;
  isActive: boolean;
  onTimerAdjust?: (adjustment: number) => void;
  onSkip?: () => void;
  isTablet?: boolean;
}

const RestTimer: React.FC<RestTimerProps> = React.memo(({ currentTime, isActive, onTimerAdjust, onSkip, isTablet = false }) => {

  return (
    <View className="px-3 py-5">
      <View
        className="mx-3 px-2 py-2 rounded-2xl flex-row items-center gap-4 bg-card shadow-lg shadow-primary/40 elevation-15"
      >
        <View className="flex-1 items-center gap-2">
          <View className="flex-row items-center gap-7">
            <TouchableOpacity onPress={() => onTimerAdjust?.(-15)} accessible accessibilityLabel="Decrease timer by 15 seconds" accessibilityRole="button">
              <Text className={cn("font-bold text-primary", isTablet ? "text-base" : "text-sm")}>-15</Text>
            </TouchableOpacity>

            <Text className={cn("font-bold text-foreground", isTablet ? "text-2xl" : "text-xl")}>{currentTime}</Text>

            <TouchableOpacity onPress={() => onTimerAdjust?.(15)} accessible accessibilityLabel="Increase timer by 15 seconds" accessibilityRole="button">
              <Text className={cn("font-bold text-primary", isTablet ? "text-base" : "text-sm")}>+15</Text>
            </TouchableOpacity>
          </View>

          <View className="w-64 h-[1px] rounded-full bg-border">
            <View className="w-48 h-[1px] bg-primary rounded-full" />
          </View>
        </View>

        <TouchableOpacity
          onPress={onSkip}
          className="px-3 py-2 bg-primary rounded-md"
          accessible
          accessibilityLabel="Skip rest timer"
          accessibilityRole="button"
        >
          <Text className={cn("font-bold text-primary-foreground uppercase", isTablet ? "text-xs" : "text-[10px]")}>
            Skip
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default RestTimer;
