import React from 'react';
import { View, Text } from 'react-native';
import { cn } from '@/lib/utils';
import DayIndicator from './DayIndicator';

interface WeeklyActivitySectionProps {
  data?: {
    weeklyProgress: ('active' | 'scheduled' | 'rest' | 'none')[];
    dailyVolumes?: number[]; // Added for bar heights
  };
}

export default function WeeklyActivitySection({ data }: WeeklyActivitySectionProps) {
  const weeklyProgress = data?.weeklyProgress ?? Array(7).fill('none');
  const dailyVolumes = data?.dailyVolumes ?? Array(7).fill(0);
  const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const maxVolume = Math.max(...dailyVolumes, 30); // At least 30 mins as baseline

  return (
    <View className="rounded-3xl bg-card border border-border p-5 shadow-sm">
      <View className="flex-row justify-between items-center mb-6">
        <Text className="text-xl font-bold text-foreground">Week Summary</Text>
        <Text className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
          Active Minutes
        </Text>
      </View>

      <View className="flex-row justify-between items-end h-22 px-1">
        {weeklyProgress.map((state, index) => {
          const volume = dailyVolumes[index] || 0;
          const heightPercent = Math.min((volume / maxVolume) * 100, 100);
          const isActive = state === 'active';
          const isScheduled = state === 'scheduled';

          return (
            <View key={index} className="items-center flex-1">
              <DayIndicator
                day={dayLabels[index]}
                state={state}
                className="size-3"
                size={36}
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}
