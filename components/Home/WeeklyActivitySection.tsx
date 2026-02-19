import React from 'react';
import { View, Text } from 'react-native';
import DayIndicator from './DayIndicator';

interface WeeklyActivitySectionProps {
  data?: {
    weeklyProgress: ('active' | 'scheduled' | 'none')[];
  };
}

export default function WeeklyActivitySection({ data }: WeeklyActivitySectionProps) {
  const weeklyProgress = data?.weeklyProgress ?? [
    'none',
    'none',
    'none',
    'none',
    'none',
    'none',
    'none',
  ];
  const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <View className="elevation-11 rounded-2xl bg-card p-4 shadow-lg shadow-primary/80">
      <Text className="mb-4 text-lg font-semibold text-primary">Weekly Activity</Text>

      <View className="flex-row justify-between">
        {weeklyProgress.map((state, index) => (
          <DayIndicator size={40} key={index} day={dayLabels[index]} state={state} />
        ))}
      </View>
    </View>
  );
}
