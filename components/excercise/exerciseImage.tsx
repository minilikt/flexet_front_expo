import React from 'react';
import { View, Image } from 'react-native';
import { cn } from '@/lib/utils';

interface ExerciseImageProps {
  uri: string;
  isTablet?: boolean;
}

const ExerciseImage: React.FC<ExerciseImageProps> = React.memo(({ uri, isTablet = false }) => {
  const size = isTablet ? 280 : 256;

  return (
    <View className="relative items-center justify-center" style={{ width: size, height: size }}>

      {/* Shadow layer */}
      <View
        className="absolute inset-0 rounded-3xl bg-card shadow-lg shadow-primary/40 elevation-12"
        style={{ width: size, height: size }}
      />

      {/* Image container */}
      <View
        className="overflow-hidden rounded-3xl bg-card"
        style={{ width: size, height: size }}
      >
        <Image
          source={typeof uri === 'string' ? { uri } : uri}
          className="w-full h-full"
          resizeMode="cover"
        />
      </View>

      {/* Border overlay */}
      <View
        className="absolute inset-0 rounded-3xl border border-primary/30"
        style={{ width: size, height: size }}
      />
    </View>
  );
});

export default ExerciseImage;
