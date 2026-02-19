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
        return 'bg-primary border border-primary shadow-xl shadow-primary';
      case 'scheduled':
        return 'bg-background border border-primary shadow-xl shadow-primary';
      case 'rest':
        return 'bg-[#fff] border border-primary shadow-xl shadow-primary'; 
      default:
        return 'bg-transparent border border-muted';
    }
  };

  const getTextClasses = () => {
    switch (state) {
      case 'active':
        return 'text-primary font-bold';
      case 'rest':
        return 'text-primary font-bold';
      case 'scheduled':
        return 'text-secondary-foreground font-medium';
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
