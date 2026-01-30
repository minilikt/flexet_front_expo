import React from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import CircularButton from '../buttons/Circular.button';
import { router } from 'expo-router';
import { Bell, Settings } from 'lucide-react-native';

interface HeaderProps {
  user: { avatar: string; name: string; greeting: string };
  onSearchPress?: () => void;
  onSettingsPress?: () => void;
}

export default function Header({ user }: HeaderProps) {
  const calculateFontSize = (name: string): number => {
    const baseSize = 32;
    const nameLength = name.length;

    if (nameLength <= 8) return baseSize;
    if (nameLength <= 12) return 28;
    if (nameLength <= 16) return 24;
    if (nameLength <= 20) return 20;
    return 18; // Very long names
  };

  const fontSize = calculateFontSize(user.name);
  const displayName = user.name.length > 20
    ? `${user.name.substring(0, 20)}...`
    : user.name;

  return (
    <View className="flex-row justify-between items-center">
      {/* Profile Section */}
      <View className="flex-row items-center">
        <Image
          source={{ uri: user.avatar }}
          className="w-12 h-12 rounded-full border-[3px] border-primary"
        />
        <View className="ml-4">
          <View className="flex-row items-baseline">
            <Text className="text-foreground text-[32px] font-normal">Hello </Text>
            <Text
              className="text-foreground font-bold"
              style={{ fontSize }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {displayName}
            </Text>
            <Text className="text-foreground text-[32px] font-bold">,</Text>
          </View>
          <Text className="text-muted-foreground text-[15px] font-normal">
            {user.greeting}
          </Text>
        </View>
      </View>


      {/* Action Buttons */}
      <View className="flex-row gap-3">
        <Pressable className="h-12 w-12 items-center justify-center rounded-full bg-white/10 dark:bg-white/5 shadow-sm border border-black/5 dark:border-white/10">
          <Bell size={22} className='text-zinc-900 dark:text-white' />
          <View className="absolute right-3.5 top-3.5 h-2 w-2 rounded-full bg-[#0070F0] border-2 border-white dark:border-zinc-950" />
        </Pressable>
        <Pressable className="h-12 w-12 items-center justify-center rounded-full bg-white/10 dark:bg-white/5 shadow-sm border border-black/5 dark:border-white/10">
          <Settings size={22} className='text-zinc-900 dark:text-white' />
        </Pressable>
      </View>
    </View>
  );
}
