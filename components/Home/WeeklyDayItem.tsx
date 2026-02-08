import React from 'react';
import { View, Text } from 'react-native';
import { cn } from '@/lib/utils';

interface WeeklyDayItemProps {
  day: string;
  state: 'active' | 'scheduled' | 'none';
}

export default function WeeklyDayItem({ day, state }: WeeklyDayItemProps) {
  const getStateClasses = () => {
    switch (state) {
      case 'active':
        return 'bg-primary';
      case 'scheduled':
        return 'bg-secondary border border-primary/20';
      default:
        return 'bg-card border border-border/30 opacity-40';
    }
  };

  const getTextColor = () => {
    switch (state) {
      case 'active':
        return 'text-primary-foreground';
      case 'scheduled':
        return 'text-secondary-foreground';
      default:
        return 'text-muted-foreground';
    }
  };

  return (
    <View className="rounded-lg p-px border border-accent/60 bg-background">
      <View
        className={cn(
          'rounded-lg p-3 items-center justify-center',
          getStateClasses()
        )}
      >
        <Text className={cn('text-sm font-semibold', getTextColor())}>
          {day}
        </Text>
      </View>
    </View>
  );
}
