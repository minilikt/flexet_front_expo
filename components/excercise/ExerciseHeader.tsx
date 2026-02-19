import React from 'react';
import { View, TouchableOpacity, Platform } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { router } from 'expo-router';
import { Icon } from '@/components/ui/icon';
import { ChevronLeft } from 'lucide-react-native';
import { GradientText } from '../ui/GradientText';
import { useColorScheme } from 'nativewind';

interface ExerciseHeaderProps {
  title: string;
  currentTime: string;
  onBack?: () => void;
  onFinish?: () => void;
  onPause?: () => void;
  isTablet?: boolean;
}

const ExerciseHeader: React.FC<ExerciseHeaderProps> = React.memo(
  ({ title, currentTime, onBack, onFinish, onPause, isTablet = false }) => {
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    const handleBack = () => {
      if (onBack) {
        onBack();
      } else {
        router.back();
      }
    };

    return (
      <View className="bg-background">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={handleBack}
            className="flex-row items-center gap-4"
            accessible
            accessibilityLabel="Go back"
            accessibilityRole="button">
            <Icon as={ChevronLeft} size={27} className="bg-forground" />
            <View className="flex-1">
              <Text className="text-lg font-bold text-foreground">{title}</Text>
              <View className="mt-1 flex-row items-center gap-2">
                <Text className="text-2xl font-bold text-foreground">{currentTime}</Text>
              </View>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onFinish}
            className="rounded-full bg-primary px-6 py-2"
            accessible
            accessibilityLabel="Finish workout"
            accessibilityRole="button">
            <Text
              className={cn(
                'font-bold uppercase text-primary-foreground',
                isTablet ? 'text-base' : 'text-sm'
              )}>
              Finish
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
);

export default ExerciseHeader;
