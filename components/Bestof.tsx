import { View, Text } from 'react-native';
import React from 'react';
import { Trophy } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { Shoulder, Chest, Back, Cardio, Glut, GymIcon } from '@/components/icons';

const iconMap: { [key: string]: React.FC<any> } = {
  Shoulders: Shoulder,
  Chest: Chest,
  Back: Back,
  Cardio: Cardio,
  Glutes: Glut,
  Legs: Glut, // Mapping legs to Glut for now or use GymIcon as fallback
};

export default function BestOfList({
  bestOf,
  isTablet,
  title,
}: {
  bestOf: any[];
  isTablet: boolean;
  title: string;
}) {
  const { colorScheme } = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const getIcon = (iconName: string) => {
    const IconComponent = iconMap[iconName] || GymIcon;
    return <IconComponent />;
  };

  return (
    <View>
      <Text className="mb-6 text-center text-xl font-bold text-foreground">{title}</Text>

      <View className={`flex-row flex-wrap justify-between px-4`}>
        {bestOf.length > 0 ? (
          bestOf.map((exercise, index) => (
            <View key={index} className={`${isTablet ? 'w-[31%]' : 'w-[48%]'} mb-4`}>
              <View className="rounded-2xl border border-border bg-card p-3">
                <View className="flex-row items-center">
                  <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    {/* Render the mapped icon or fallback */}
                    {getIcon(exercise.icon)}
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs font-bold text-foreground">{exercise.name}</Text>
                    <Text className="text-xs text-muted-foreground">
                      {exercise.weight} kg × {exercise.reps}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          ))
        ) : (
          <View className="w-full items-center py-8">
            <Trophy size={48} color={isDarkMode ? '#3f3f46' : '#e4e4e7'} />
            <Text className="mt-4 text-muted-foreground">
              Start working out to see your best lifts!
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
