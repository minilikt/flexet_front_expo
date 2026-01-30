import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

interface ActionCardItemProps {
  card: {
    id: string;
    title: string;
    subtitle: string;
    buttonText?: string;
    buttonColor?: string;
    buttonTextColor?: string;
  };
  onPress?: () => void;
}

export default function ActionCardItem({ card, onPress }: ActionCardItemProps) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <View className="w-[292px] bg-card rounded-xl p-6 mr-4 shadow-lg shadow-primary/80 elevation-11">
        <View className="gap-2">
          <Text className="text-foreground text-lg font-bold">
            {card.title}
          </Text>
          <Text className="text-muted-foreground text-xs font-medium">
            {card.subtitle}
          </Text>
        </View>

        {card.buttonText && (
          <View className="absolute right-6 top-7">
            <TouchableOpacity
              className="rounded-full px-3 py-1"
              style={{ backgroundColor: card.buttonColor }}
            >
              <Text
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: card.buttonTextColor }}
              >
                {card.buttonText}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}
