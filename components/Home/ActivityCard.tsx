import React from 'react';
import { View, Text } from 'react-native';

interface ActivityCardProps {
  title: string;
  value: string;
  icon: string;
}

export default function ActivityCard({ title, value, icon }: ActivityCardProps) {
  return (
    <View className="flex-1 bg-card rounded-xl p-4 shadow-lg shadow-primary/50 elevation-11">
      <View className="gap-2">
        <View className="flex-row items-center gap-2">
          <View className="bg-muted rounded-lg p-2 border border-accent/60">
            <Text className="text-base">{icon}</Text>
          </View>
          <Text className="text-muted-foreground text-[10px] font-semibold flex-1">
            {title}
          </Text>
        </View>

        <Text className="text-foreground text-lg font-semibold text-center">
          {value}
        </Text>

        <View className="h-4 items-center justify-center">
          <View className="w-10 h-2 bg-primary/60 rounded-full" />
        </View>
      </View>
    </View>
  );
}
