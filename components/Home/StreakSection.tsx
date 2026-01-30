import React, { useState } from 'react';
import { View, Text, LayoutChangeEvent, Dimensions } from 'react-native';
import { cn } from '@/lib/utils';
import DayIndicator from './DayIndicator';

interface StreakSectionProps {
  data: {
    current: number;
    remaining: number;
    target: number;
    weeklyProgress: ('active' | 'today' | 'future')[];
  };
}

export default function StreakSection({ data }: StreakSectionProps) {
  const [containerWidth, setContainerWidth] = useState(0);
  const screenWidth = Dimensions.get('window').width;

  const handleLayout = (event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  };

  const maxWidth = Math.min(screenWidth * 0.9, 500);
  const indicatorSize = containerWidth > 0 ? Math.min(containerWidth / 8, 40) : 32;
  const circleSize = Math.min(containerWidth * 0.2, 60);
  const fontScale = screenWidth < 360 ? 0.9 : 1;
  const isSmallScreen = screenWidth < 360;

  return (
    <View
      onLayout={handleLayout}
      className="bg-card rounded-2xl border border-primary/65 self-center"
      style={{
        padding: isSmallScreen ? 12 : 16,
        maxWidth,
      }}
    >
      <View style={{ flexDirection: isSmallScreen ? 'column' : 'row', gap: isSmallScreen ? 8 : 12 }}>
        {/* Streak Circle */}
        <View className="bg-card rounded-2xl border border-primary/55" style={{ padding: isSmallScreen ? 6 : 8 }}>
          <View className="items-center gap-1">
            <View style={{ width: circleSize, height: circleSize }} className="items-center justify-center">
              <Text style={{ fontSize: circleSize * 0.8 }}>🔥</Text>
            </View>
            <Text className="text-primary font-normal" style={{ fontSize: 16 * fontScale }}>
              {data.current}
            </Text>
            <Text className="text-accent font-medium" style={{ fontSize: 7 * fontScale }}>
              days streak
            </Text>
          </View>
        </View>

        {/* Progress Info */}
        <View className="flex-1" style={{ gap: isSmallScreen ? 8 : 12 }}>
          <View className="gap-2">
            <Text className="text-muted-foreground font-bold" style={{ fontSize: 10 * fontScale }}>
              Complete {data.remaining} more days to hit {data.target} days!
            </Text>

            <View className="relative" style={{ height: isSmallScreen ? 12 : 14 }}>
              <View
                className="bg-muted border border-primary/30 rounded-lg"
                style={{ height: isSmallScreen ? 12 : 14 }}
              />
              <View
                className="bg-accent border border-primary/30 rounded-lg absolute top-0 left-0"
                style={{
                  height: isSmallScreen ? 12 : 14,
                  width: `${Math.min((data.current / data.target) * 100, 100)}%`,
                }}
              />
            </View>
          </View>

          <View
            className="rounded-lg border border-primary/55"
            style={{ padding: isSmallScreen ? 12 : 16 }}
          >
            <View className="flex-row justify-between gap-1">
              {data.weeklyProgress.map((state, index) => (
                <DayIndicator key={index} day={['M', 'T', 'W', 'T', 'F', 'S', 'S'][index]} state={state} size={indicatorSize} />
              ))}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
