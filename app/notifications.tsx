import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  TextInput,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, User } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { Text } from '@/components/ui/text';

export default function NotificationsScreen() {
  const { width: screenWidth } = useWindowDimensions();
  const isTablet = screenWidth > 768;
  const { colorScheme } = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const [notifications, setNotifications] = useState({
    dailyReminder: true,
    weeklyProgress: true,
    streakRanking: true,
    appUpdates: true,
    telegramOption: false,
    emailOption: true,
    muteAll: false,
  });

  const [reminderTime, setReminderTime] = useState('6:30 AM');

  const toggleNotification = (key: string) => {
    setNotifications(prev => ({
      ...prev,
      [key]: !prev[key as keyof typeof prev]
    }));
  };

  const ToggleSwitch = ({ value, onToggle }: any) => (
    <TouchableOpacity
      className={`w-12 h-6 rounded-full border-2 border-primary ${value ? 'bg-primary' : 'bg-muted'
        } flex-row items-center px-1`}
      onPress={onToggle}
    >
      <View className={`w-4 h-4 rounded-full bg-background ${value ? 'ml-auto' : 'ml-0'
        }`} />
    </TouchableOpacity>
  );

  const NotificationItem = ({ title, value, onToggle }: any) => (
    <View
      className="rounded-2xl p-4 mb-4 flex-row items-center justify-between border border-border bg-card"
    >
      <Text className="text-sm font-bold flex-1 text-foreground">{title}</Text>
      <ToggleSwitch value={value} onToggle={onToggle} />
    </View>
  );

  const OptionToggle = ({ leftLabel, rightLabel, leftSelected, onToggle }: any) => (
    <View className="bg-card border border-primary rounded-2xl p-4 mb-4 flex-row items-center justify-center">
      <TouchableOpacity
        className="flex-1 items-center"
        onPress={() => onToggle(true)}
      >
        <Text className={`text-sm font-bold ${leftSelected ? 'text-primary' : 'text-muted-foreground'}`}>
          {leftLabel}
        </Text>
      </TouchableOpacity>

      <ToggleSwitch
        value={!leftSelected}
        onToggle={() => onToggle(!leftSelected)}
      />

      <TouchableOpacity
        className="flex-1 items-center"
        onPress={() => onToggle(false)}
      >
        <Text className={`text-sm font-bold ${!leftSelected ? 'text-primary' : 'text-muted-foreground'}`}>
          {rightLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />

      {/* Header */}
      <View className="flex-row items-center px-6 pt-12 pb-6">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <ChevronLeft size={24} className="text-foreground" />
        </TouchableOpacity>
        <Text className="text-3xl font-bold flex-1 text-center mr-8 text-foreground">
          Notification
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-6"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 50,
          maxWidth: isTablet ? 600 : '100%',
          alignSelf: 'center',
          width: '100%'
        }}
      >
        {/* Workout Reminders */}
        <View className="mb-6">
          <Text className="text-sm font-bold mb-4 text-foreground">
            workout Reminders
          </Text>

          <NotificationItem
            title="Daily reminder"
            value={notifications.dailyReminder}
            onToggle={() => toggleNotification('dailyReminder')}
          />

          {/* Set Timer */}
          <View className="mb-6">
            <Text className="text-foreground text-base mb-2">Set timer</Text>
            <View className="bg-card border border-primary rounded-2xl p-4 flex-row items-center">
              <User size={20} className="text-foreground mr-4" />
              <TextInput
                className="flex-1 text-foreground text-base"
                value={reminderTime}
                onChangeText={setReminderTime}
                placeholder="6:30 AM"
                placeholderTextColor="#666"
              />
            </View>
          </View>
        </View>

        {/* Updates */}
        <View className="mb-6">
          <Text className="text-foreground text-sm font-bold mb-4">
            Updates
          </Text>

          <NotificationItem
            title="Weekly progress summaries"
            value={notifications.weeklyProgress}
            onToggle={() => toggleNotification('weeklyProgress')}
          />

          <NotificationItem
            title="Streak and Ranking"
            value={notifications.streakRanking}
            onToggle={() => toggleNotification('streakRanking')}
          />
        </View>

        {/* System */}
        <View className="mb-6">
          <Text className="text-foreground text-sm font-bold mb-4">
            System
          </Text>

          <NotificationItem
            title="App updates, news & challenges"
            value={notifications.appUpdates}
            onToggle={() => toggleNotification('appUpdates')}
          />
        </View>

        {/* Option */}
        <View className="mb-6">
          <Text className="text-foreground text-sm font-bold mb-4">
            Option
          </Text>

          <OptionToggle
            leftLabel="Telegram"
            rightLabel="Email"
            leftSelected={notifications.telegramOption}
            onToggle={(isTelegram: boolean) => toggleNotification('telegramOption')}
          />

          <NotificationItem
            title="Mute All"
            value={notifications.muteAll}
            onToggle={() => toggleNotification('muteAll')}
          />
        </View>
      </ScrollView>
    </View>
  );
}
