import React from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import CircularButton from '../buttons/Circular.button';
import { router } from 'expo-router';
import { Bell, Settings } from 'lucide-react-native';
import { GradientText } from '../ui/GradientText';
import { useColorScheme } from 'nativewind';
import { LinearGradient } from 'expo-linear-gradient';

interface HeaderProps {
  user: { avatar: string; localAvatar?: string; name: string; greeting: string };
  onSearchPress?: () => void;
  onSettingsPress?: () => void;
}

export default function Header({ user }: HeaderProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const firstName = (user.name || 'User').split(' ')[0];
  const nameLength = firstName.length;

  // Dynamic scaling logic
  const getScale = () => {
    if (nameLength <= 5) return { text: 34, sub: 16, icon: 24, padding: 12 };
    if (nameLength <= 8) return { text: 30, sub: 15, icon: 22, padding: 11 };
    if (nameLength <= 12) return { text: 26, sub: 14, icon: 20, padding: 10 };
    return { text: 22, sub: 13, icon: 18, padding: 9 };
  };

  const scale = getScale();

  return (
    <View className="flex-row justify-between items-center px-1">
      {/* Profile Section */}
      <View className="flex-row items-center flex-1 mr-4">
        <Image
          source={{ uri: user.localAvatar || user.avatar }}
          className="w-12 h-12 rounded-full border-[3px] border-[#0070F0]"
        />
        <View className="ml-4 flex-1">
          <View className="flex-row items-baseline flex-wrap">
            <Text
              className="text-foreground font-normal"
              style={{ fontSize: scale.text }}
            >
              Hello{" "}
            </Text>
            <GradientText
              colors={isDark ? ['#60A5FA', '#34D399'] : ['#2563EB', '#059669']}
              className="font-bold"
              style={{ fontSize: scale.text }}
              numberOfLines={1}
              adjustsFontSizeToFit
              center={false}
            >
              {firstName}
            </GradientText>
          </View>
          <Text
            className="text-muted-foreground font-normal"
            style={{ fontSize: scale.sub }}
          >
            {user.greeting}
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View className="flex-row gap-3">
        <Pressable
          style={{ width: scale.icon * 2, height: scale.icon * 2 }}
          onPress={() => router.push('/notifications')}
          className="items-center justify-center rounded-full bg-white/10 dark:bg-white/5 shadow-sm border border-black/5 dark:border-white/10"
        >
          <Bell size={scale.icon} className='text-zinc-900 dark:text-white' />
          <View className="absolute right-1/4 top-1/4 h-2 w-2 rounded-full bg-[#0070F0] border-2 border-white dark:border-zinc-950" />
        </Pressable>
        <Pressable
          style={{ width: scale.icon * 2, height: scale.icon * 2 }}
          onPress={() => router.push('/settings')}
          className="items-center justify-center rounded-full bg-white/10 dark:bg-white/5 shadow-sm border border-black/5 dark:border-white/10"
        >
          <Settings size={scale.icon} className='text-zinc-900 dark:text-white' />
        </Pressable>
      </View>
    </View>
  );
}
