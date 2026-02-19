import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SearchIcon, SettingsIcon } from 'lucide-react-native';
import { Button } from '@/components/ui/button';

interface CircularButtonProps {
  icon: 'search' | 'settings';
  onPress?: () => void;
}

export default function CircularButton({ icon, onPress }: CircularButtonProps) {
  return (
    <Button
      onPress={onPress}
      size="icon"
      variant="ghost"
      className="h-[42px] w-[42px] overflow-hidden rounded-full p-0"
      style={{
        shadowColor: 'rgba(0, 0, 0, 0.66)',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 20.4,
        elevation: 20,
      }}>
      <LinearGradient
        colors={['#0070F0', '#0056b3']} // Primary blue to a slightly darker shade
        className="h-full w-full items-center justify-center rounded-full">
        <View className="h-6 w-6 items-center justify-center">
          {icon === 'search' ? (
            <SearchIcon size={20} color="#ffffff" />
          ) : (
            <SettingsIcon size={20} color="#ffffff" />
          )}
        </View>
      </LinearGradient>
    </Button>
  );
}
