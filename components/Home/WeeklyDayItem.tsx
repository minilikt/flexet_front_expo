import React from 'react';
import { View, Text } from 'react-native';
import { cn } from '@/lib/utils';

interface WeeklyDayItemProps {
  day: string;
  isActive: boolean;
}

export default function WeeklyDayItem({ day, isActive }: WeeklyDayItemProps) {
  return (
    <View className="rounded-lg p-px border border-accent/60 bg-background">
      <View
        className={cn(
          'rounded-lg p-3 items-center justify-center',
          isActive ? 'bg-primary' : 'bg-primary/10'
        )}
      >
        <Text className={cn(
          'text-sm font-semibold',
          isActive ? 'text-primary-foreground' : 'text-foreground'
        )}>
          {day}
        </Text>
      </View>
    </View>
  );
}
