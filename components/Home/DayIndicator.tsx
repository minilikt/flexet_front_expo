import React from 'react';
import { View, Text } from 'react-native';
import { cn } from '@/lib/utils';

interface DayIndicatorProps {
  day: string;
  state: 'active' | 'today' | 'future';
  size: number;
}

export default function DayIndicator({ day, state, size }: DayIndicatorProps) {
  const getStateClasses = () => {
    switch (state) {
      case 'active':
        return 'bg-primary text-primary-foreground';
      case 'today':
        return 'bg-accent text-accent-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <View
      className={cn(
        'justify-center items-center mx-0.5',
        getStateClasses()
      )}
      style={{
        width: size,
        height: size,
        borderRadius: size / 4,
      }}
    >
      <Text
        className="font-semibold"
        style={{ fontSize: size * 0.3 }}
      >
        {day}
      </Text>
    </View>
  );
}
