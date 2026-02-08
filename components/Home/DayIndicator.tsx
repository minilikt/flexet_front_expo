import React from 'react';
import { View, Text } from 'react-native';
import { cn } from '@/lib/utils';

interface DayIndicatorProps {
  day: string;
  state: 'active' | 'scheduled' | 'none'; // Updated to match PremiumStreakCard types
  size: number;
}

export default function DayIndicator({ day, state, size }: DayIndicatorProps) {
  const getStateClasses = () => {
    switch (state) {
      case 'active':
        return 'bg-[#0070F0] border border-[#0070F0]';
      case 'scheduled':
        return 'bg-secondary/20 border border-secondary/50';
      default:
        return 'bg-transparent border border-muted';
    }
  };

  const getTextClasses = () => {
    switch (state) {
      case 'active':
        return 'text-white font-bold';
      case 'scheduled':
        return 'text-secondary-foreground font-medium';
      default:
        return 'text-muted-foreground font-medium';
    }
  };

  return (
    <View
      className={cn('items-center justify-center', getStateClasses())}
      style={{
        width: size,
        height: size,
        borderRadius: size / 3, // Slightly more rounded
      }}>
      <Text className={getTextClasses()} style={{ fontSize: size * 0.4 }}>
        {day}
      </Text>
    </View>
  );
}
