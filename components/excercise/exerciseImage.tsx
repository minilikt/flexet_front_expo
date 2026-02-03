import React, { useState, useEffect } from 'react';
import { View, Image } from 'react-native';
import { cn } from '@/lib/utils';
import { imageService } from '@/services/imageService';

interface ExerciseImageProps {
  uri: string;
  isTablet?: boolean;
}

const ExerciseImage: React.FC<ExerciseImageProps> = React.memo(({ uri, isTablet = false }) => {
  const size = isTablet ? 280 : 256;
  const [displayUri, setDisplayUri] = useState<string>(uri);

  useEffect(() => {
    let isMounted = true;

    async function handleCaching() {
      if (!uri || typeof uri !== 'string' || !uri.startsWith('http')) {
        return;
      }

      // 1. Check if already cached
      const localPath = await imageService.isGifCached(uri);
      if (localPath && isMounted) {
        setDisplayUri(localPath);
        return;
      }

      // 2. If not cached, display remote but trigger background cache
      setDisplayUri(uri);
      const cachedPath = await imageService.cacheGif(uri);
      if (cachedPath && isMounted) {
        setDisplayUri(cachedPath);
      }
    }

    handleCaching();
    return () => { isMounted = false; };
  }, [uri]);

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
          source={typeof displayUri === 'string' ? { uri: displayUri } : displayUri}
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
