import React from 'react';
import { View, Text } from 'react-native';
import { Clock, Flame, Dumbbell, Target } from 'lucide-react-native';
import CircularProgress from '../CircularProgress';
import ActivityCard from './ActivityCard';

interface TodayActivityProps {
  data: {
    date: string;
    progress: number;
    activeHours: { value: number; unit: string; trend: number[] };
    calories: { value: number; unit: string; trend: number[] };
    workouts: { value: number; unit: string; trend: number[] };
    goalProgress: { value: number; unit: string; trend: number[] };
  };
}

export default function TodayActivitySection({ data }: TodayActivityProps) {
  return (
    <View className="bg-background rounded-3xl p-6 gap-2 border border-primary/20 shadow-primary/40 shadow-2xl">
      {/* Header */}
      <View className="flex-row justify-between items-center mb-6">
        <View>
          <Text className="text-foreground text-xl font-bold tracking-tight">Today's Activity</Text>
          <Text className="text-muted-foreground text-xs font-medium uppercase tracking-widest mt-0.5">{data.date}</Text>
        </View>
        <CircularProgress
          size={84}
          width={9}
          fill={data.progress}
          tintColor="#00707c"
          backgroundColor="#E2E8F0"
          rotation={0}
        >
          {(fill) => (
            <View className="items-center justify-center">
              <Text className="text-foreground text-lg font-extrabold">
                {Math.round(fill)}%
              </Text>
              <Text className="text-muted-foreground text-[8px] font-bold uppercase">Goal</Text>
            </View>
          )}
        </CircularProgress>
      </View>

      {/* Activity Cards */}
      <View className="gap-4">
        <View className="flex-row gap-4">
          <ActivityCard
            title="Active Hours"
            value={`${data.activeHours.value}${data.activeHours.unit}`}
            icon={Clock}
            chartData={data.activeHours.trend}
          />
          <ActivityCard
            title="Calories"
            value={`${data.calories.value}${data.calories.unit}`}
            icon={Flame}
            chartColor="#f97316"
            chartData={data.calories.trend}
          />
        </View>
        <View className="flex-row gap-4">
          <ActivityCard
            title="Workouts"
            value={`${data.workouts.value}${data.workouts.unit}`}
            icon={Dumbbell}
            chartColor="#8b5cf6"
            chartData={data.workouts.trend}
          />
          <ActivityCard
            title="Success"
            value={`${data.goalProgress.value}${data.goalProgress.unit}`}
            icon={Target}
            chartColor="#10b981"
            chartData={data.goalProgress.trend}
          />
        </View>
      </View>
    </View>
  );
}

