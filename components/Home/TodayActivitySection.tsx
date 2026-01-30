import React from 'react';
import { View, Text } from 'react-native';
import CircularProgress from '../CircularProgress';
import ActivityCard from './ActivityCard';

interface TodayActivityProps {
  data: {
    date: string;
    progress: number;
    activeHours: { value: number; unit: string };
    calories: { value: number; unit: string };
    workouts: { value: number; unit: string };
    goalProgress: { value: number; unit: string };
  };
}

export default function TodayActivitySection({ data }: TodayActivityProps) {
  return (
    <View className="bg-muted rounded-2xl p-4 gap-2 border border-border shadow-lg shadow-primary/80 elevation-11">
      {/* Header */}
      <View className="flex-row justify-between items-center mb-4">
        <View>
          <Text className="text-primary text-lg font-semibold">Today's Activity</Text>
          <Text className="text-muted-foreground text-xs">{data.date}</Text>
        </View>
        <CircularProgress
          size={78}
          width={8}
          fill={data.progress}
          tintColor="#0070F0"
          backgroundColor="#F5F5F5"
          rotation={270}
        >
          {(fill) => (
            <Text className="text-foreground text-[13px] font-bold text-center">
              {fill}%
            </Text>
          )}
        </CircularProgress>
      </View>

      {/* Activity Cards */}
      <View className="gap-4">
        <View className="flex-row gap-4">
          <ActivityCard title="Active Hours" value={data.activeHours.value + data.activeHours.unit} icon="⏱️" />
          <ActivityCard title="Calories" value={data.calories.value + data.calories.unit} icon="🔥" />
        </View>
        <View className="flex-row gap-4">
          <ActivityCard title="Workout" value={data.workouts.value + data.workouts.unit} icon="🏃" />
          <ActivityCard title="Goal Progress" value={data.goalProgress.value + data.goalProgress.unit} icon="🎯" />
        </View>
      </View>
    </View>
  );
}
