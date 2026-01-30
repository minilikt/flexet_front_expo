import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

interface GymCardProps {
  gym: {
    id: string;
    name: string;
    address: string;
    hours: string;
    distance: string;
    rating: number;
  };
  onPress?: () => void;
}

export default function GymCard({ gym, onPress }: GymCardProps) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <View className="w-[187px] rounded-xl p-4 mr-4 bg-background shadow-lg shadow-primary/80 elevation-11">
        <Text className="text-base font-bold mb-2 text-foreground">
          {gym.name}
        </Text>

        <View className="gap-1">
          <Text className="text-xs text-muted-foreground">📍 {gym.address}</Text>
          <Text className="text-xs text-muted-foreground">🕒 {gym.hours}</Text>
          <Text className="text-xs text-muted-foreground">📍 {gym.distance}</Text>
          <Text className="text-xs text-muted-foreground">⭐ {gym.rating}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}
