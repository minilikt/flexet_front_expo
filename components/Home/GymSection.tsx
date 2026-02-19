import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import GymCard from './GymCard';

interface GymsSectionProps {
  gyms: Array<{
    id: string;
    name: string;
    address: string;
    hours: string;
    distance: string;
    rating: number;
  }>;
  onGymPress?: (id: string) => void;
}

export default function GymsSection({ gyms, onGymPress }: GymsSectionProps) {
  return (
    <View style={{ gap: 16 }}>
      <Text className="text-primary" style={{ fontSize: 18, fontWeight: 'bold' }}>
        Gyms near you
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, gap: 16 }}>
        {gyms.map((gym) => (
          <GymCard key={gym.id} gym={gym} onPress={() => onGymPress?.(gym.id)} />
        ))}
      </ScrollView>
    </View>
  );
}
