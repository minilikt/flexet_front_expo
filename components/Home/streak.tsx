import { View, Text } from 'react-native';
import React from 'react';
import { FireIcon } from '../icons';
import { Progress } from '../ui/progress';
import DayIndicator from './DayIndicator';

interface StreakProps {
  data?: {
    current: number;
    target: number;
    remaining: number;
    weeklyProgress: ('active' | 'scheduled' | 'rest' | 'none')[];
  };
}

export default function Streak({ data }: StreakProps) {
  const currentStreak = data?.current ?? 0;
  const target = data?.target ?? 10;
  const progressPercent = Math.min(100, (currentStreak / target) * 100);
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
    <View className="w-full flex-row items-center gap-4 rounded-3xl shadow-2xl shadow-primary bg-background p-5">
      <View className="min-w-[70px] flex-col items-center justify-center rounded-2xl bg-white/10 p-3 shadow-2xl shadow-primary">
        <View className="mb-1 scale-110">
          <FireIcon />
        </View>
        <Text className="text-2xl tracking-tighter text-primary">{currentStreak}</Text>
        <Text className="text-[10px] uppercase tracking-widest text-primary">Streak</Text>
      </View>

      <View className="flex-1 gap-2">
        <Text className="text-sm font-bold leading-tight text-primary">
          {currentStreak >= target
            ? 'Target reached! Keep it up!'
            : `Complete ${Math.max(0, target - currentStreak)} more days to hit ${target}!`}
        </Text>

        <View className="h-2 w-full overflow-hidden rounded-full bg-primary/20">
          <View
            className="h-full rounded-full bg-primary"
            style={{ width: `${progressPercent}%` }}
          />
        </View>

        <View className="mt-1 w-full flex-row justify-between">
          {weeklyProgress.map((state, index) => (
            <DayIndicator
              key={index}
              className="mx-0.5 h-8 max-w-[32px] flex-1 rounded-lg"
              day={dayLabels[index]}
              state={state}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
