import React from 'react';
import { View, Text } from 'react-native';
import { cn } from '@/lib/utils';

interface DayIndicatorProps {
  day: string | number;
  state: 'active' | 'scheduled' | 'rest' | 'none';
  size?: number | string;
  className?: string;
}

export default function DayIndicator({ day, state, size, className }: DayIndicatorProps) {
  const getStateClasses = () => {
    switch (state) {
      case 'active':
        return 'bg-primary border border-primary shadow-2xl shadow-primary';
      case 'scheduled':
        return 'bg-transparent border border-primary shadow-2xl shadow-primary';
      case 'rest':
        return 'bg-muted/20 border border-muted opacity-80 shadow-2xl shadow-primary';
      default:
        return 'bg-transparent border border-muted/50';
    }
  };

  const getTextClasses = () => {
    switch (state) {
      case 'active':
        return 'text-white font-bold';
      case 'rest':
        return 'text-muted-foreground font-medium';
      case 'scheduled':
        return 'text-primary font-bold';
      default:
        return 'text-muted-foreground font-medium';
    }
  };

  // If size is provided, use it. Otherwise rely on parent flex layout.
  const containerStyle =
    typeof size === 'number'
      ? { width: size, height: size, borderRadius: size / 3 }
      : { aspectRatio: 1, borderRadius: 8 };

  const fontSize = typeof size === 'number' ? size * 0.4 : 14;

  return (
    <View
      className={cn('items-center justify-center ', className, getStateClasses())}
      style={containerStyle}>
      <Text className={getTextClasses()} style={{ fontSize }}>
        {day}
      </Text>
    </View>
  );
}
