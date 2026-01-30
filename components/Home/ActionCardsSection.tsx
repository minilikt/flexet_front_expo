import React from 'react';
import { ScrollView } from 'react-native';
import ActionCardItem from './ActionCardItem';

interface ActionCardsSectionProps {
  cards: Array<{
    id: string;
    title: string;
    subtitle: string;
    buttonText?: string;
    buttonColor?: string;
    buttonTextColor?: string;
  }>;
  onCardPress?: (cardId: string) => void;
}

export default function ActionCardsSection({ cards, onCardPress }: ActionCardsSectionProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ padding: 16, gap: 16 }}
    >
      {cards.map((card) => (
        <ActionCardItem key={card.id} card={card} onPress={() => onCardPress?.(card.id)} />
      ))}
    </ScrollView>
  );
}
