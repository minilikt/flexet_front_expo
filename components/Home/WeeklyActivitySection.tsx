import React from 'react';
import { View, Text } from 'react-native';
import WeeklyDayItem from './WeeklyDayItem';

interface WeeklyActivitySectionProps {
  data: {
    days: string[];
    activityStates: ('active' | 'scheduled' | 'none')[];
  };
}

export default function WeeklyActivitySection({ data }: WeeklyActivitySectionProps) {
  return (
    <View className="rounded-xl p-4 bg-card shadow-lg shadow-primary/80 elevation-11">
      <Text className="text-primary text-lg font-semibold mb-4">
        Weekly Activity
      </Text>

      <View className="flex-row justify-between">
        {data.days.map((day, index) => (
          <WeeklyDayItem key={index} day={day} state={data.activityStates[index]} />
        ))}
      </View>
    </View>
  );
}
