import React, { useEffect, useState } from 'react';
import { View, Text, useWindowDimensions, Dimensions, LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { cn } from '@/lib/utils';
import { FireIcon } from '@/components/icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import DayIndicator from './DayIndicator';

interface PremiumStreakCardProps {
  data: {
    current: number;
    remaining: number;
    target: number;
    weeklyProgress: ('active' | 'scheduled' | 'none')[];
  };
}

export default function PremiumStreakCard({ data }: PremiumStreakCardProps) {
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 380;

  // Calculate progress percentage
  const progressPercent = Math.min(100, (data.current / data.target) * 100);

  // Animation for the fire icon
  const glowOpacity = useSharedValue(0.5);

  useEffect(() => {
    glowOpacity.value = withRepeat(
      withSequence(withTiming(0.8, { duration: 1500 }), withTiming(0.5, { duration: 1500 })),
      -1,
      true
    );
  }, []);

  const animatedGlowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));
  const [containerWidth, setContainerWidth] = useState(0);
  const screenWidth = Dimensions.get('window').width;

  const handleLayout = (event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  };

  const maxWidth = Math.min(screenWidth * 0.9, 500);
  const indicatorSize = containerWidth > 0 ? Math.min(containerWidth / 8, 40) : 32;
  const circleSize = Math.min(containerWidth * 0.2, 60);
  const fontScale = screenWidth < 360 ? 0.9 : 1;
  //   const isSmallScreen = screenWidth < 360;
  return (
    <View className="w-[80%] self-center">
      <LinearGradient
        colors={['#020617', '#0f172a']}
        className="relative overflow-hidden rounded-2xl p-4 shadow-2xl shadow-blue-500/50"
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}>
        <View className="flex-row gap-4">
          {/* Left Section: Streak Flame & Count */}
          <View className="aspect-square w-[35%]">
            <LinearGradient
              colors={['#0f172a', '#1e293b']}
              className="relative h-full items-center justify-center rounded-2xl shadow-2xl shadow-blue-500/50 p-2"
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}>
              {/* Fire Glow */}
              <Animated.View style={[{ position: 'absolute', top: '15%' }, animatedGlowStyle]}>
                <View className="h-16 w-16 rounded-full bg-blue-500/20 blur-[25px]" />
              </Animated.View>

              {/* Fire Icon - Slightly larger and centered */}
              <View className="mb-2 scale-150">
                <FireIcon />
              </View>

              {/* Count - Large Electric Blue */}
              <Text className="mt-1 text-3xl font-black italic tracking-tighter text-[#0070F0] shadow-blue-500/50">
                {data.current}
              </Text>

              {/* Label - Monospace style */}
              <Text className="font-mono text-[10px] font-bold uppercase tracking-widest text-blue-200/50">
                days streak
              </Text>
            </LinearGradient>
          </View>

          {/* Right Section: Progress & Weekly */}
          <View className="flex-1 justify-between py-1">
            {/* Text Tip & Progress */}
            <View className="gap-2">
              <Text className="text-xs font-bold text-white">
                Complete {Math.max(0, data.target - data.current)} more days to hit {data.target}{' '}
                days!
              </Text>

              {/* Progress Bar Container */}
              <View className="h-4 flex-row items-center overflow-hidden rounded-full border border-white/5 bg-slate-900/80 p-0.5">
                {/* Progress Fill */}
                <LinearGradient
                  colors={['#60a5fa', '#3b82f6']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  className="h-full rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                  style={{ width: `${progressPercent}%` }}
                />
              </View>
            </View>

            {/* Weekly Indicators Container */}
            <LinearGradient
              colors={['#0f172a', '#1e293b']}
              className="flex-row items-center justify-between rounded-2xl shadow-2xl shadow-blue-500/50 px-3 py-2"
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}>
              {data.weeklyProgress.map((state, index) => {
                const dayLabel = ['M', 'T', 'W', 'T', 'F', 'S', 'S'][index];
                const isActive = state === 'active';

                return (
                  <View key={index} className="items-center justify-center">
                    <View
                      className={cn(
                        'h-6 w-6 items-center justify-center rounded-lg',
                        isActive ? 'bg-[#0070F0] shadow-[0_0_8px_rgba(0,112,240,0.6)]' : 'bg-white'
                      )}>
                      <Text
                        className={cn(
                          'text-[10px] font-bold',
                          isActive ? 'text-white' : 'text-black'
                        )}>
                        {dayLabel}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </LinearGradient>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}
