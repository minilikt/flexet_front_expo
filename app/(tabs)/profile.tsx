import React from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Dimensions,
  useWindowDimensions,
} from 'react-native';
import { Link } from 'expo-router';
import { Bell, Settings, Edit, Database, Dumbbell, Clock, Calendar } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/context/auth';

const { width } = Dimensions.get('window');

export default function ProfileScreen() {
  const { width: screenWidth } = useWindowDimensions();
  const { user } = useAuth();
  const isTablet = screenWidth > 768;
  const containerPadding = isTablet ? 'px-12' : 'px-8';
  const { colorScheme } = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const completedStats = [
    { icon: <Dumbbell size={24} color="#3b82f6" />, number: '224', label: 'Exercises' },
    { icon: <Clock size={24} color="#3b82f6" />, number: '26', label: 'Hours' },
    { icon: <Calendar size={24} color="#3b82f6" />, number: '15', label: 'Days' },
  ];

  /*
  const bestOf = [
    { icon: '🏋️', name: 'Bench Press', weight: '85 kg × 6 reps' },
    { icon: '💪', name: 'Biceps Curl', weight: '25 kg × 6 reps' },
    { icon: '🏃', name: 'Dead lift', weight: '100 kg × 6 reps' },
    { icon: '💪', name: 'Overhead Press', weight: '40 kg × 7 reps' },
    { icon: '🦵', name: 'Squat', weight: '105 kg × 5 reps' },
    { icon: '❤️', name: 'Run', weight: '2.6 km' },
  ];
  */

  return (
    <View className="flex-1 bg-background">
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />

      <ScrollView
        className={`flex-1 ${containerPadding}`}
        contentContainerStyle={{
          paddingTop: isTablet ? 60 : 50,
          paddingBottom: 100,
          maxWidth: isTablet ? 600 : '100%',
          alignSelf: 'center',
          width: '100%'
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="items-center mb-8">
          <Text className="text-3xl font-bold text-center mb-8 text-foreground">
            Profile
          </Text>

          {/* Profile Picture */}
          <View className="mb-6">
            <Image
              source={{
                uri: user?.localAvatar || user?.avatar || 'https://api.builder.io/api/v1/image/assets/TEMP/cb3316233137a831d3fa09f40b8a606bc0713bc9?width=138',
              }}
              className="w-16 h-16 rounded-full border-4 border-primary"
              style={{ width: 69, height: 69 }}
            />
          </View>

          {/* User Info */}
          <View className="items-center mb-6">
            <Text className="text-2xl font-bold mb-1 text-foreground">
              {user?.name || 'Abebe Kebede'}
            </Text>
            <Text className="text-sm text-muted-foreground">{user?.email || 'Amos'}</Text>
          </View>

          {/* Action Buttons */}
          <View className="flex-row justify-center items-center mb-8 gap-4">
            <Link href="/notifications" asChild>
              <TouchableOpacity
                className="w-12 h-12 rounded-full items-center justify-center bg-primary"
              >
                <Bell size={20} className="text-primary-foreground" />
              </TouchableOpacity>
            </Link>

            <Link href="/settings" asChild>
              <TouchableOpacity
                className="w-12 h-12 rounded-full items-center justify-center bg-primary"
              >
                <Settings size={20} className="text-primary-foreground" />
              </TouchableOpacity>
            </Link>


            <Link href="/edit-profile" asChild>
              <TouchableOpacity
                className="w-12 h-12 rounded-full items-center justify-center bg-primary"
              >
                <Edit size={20} className="text-primary-foreground" />
              </TouchableOpacity>
            </Link>

            <Link href="/debug-db" asChild>
              <TouchableOpacity
                className="w-12 h-12 rounded-full items-center justify-center bg-zinc-800"
              >
                <Database size={20} color="white" />
              </TouchableOpacity>
            </Link>
          </View>

        </View>

        {/* Stats Card */}
        <View
          className="rounded-3xl p-4 mb-8 mx-2 border border-border bg-card"
        >
          <View className="flex-row items-center">
            {/* Badge */}
            <View
              className="w-20 h-20 rounded-3xl items-center justify-center mr-6 border border-border bg-card"
            >
              <Text className="text-lg font-bold text-primary">Iron</Text>
              <Text className="text-xs text-accent-foreground">Lifter</Text>
            </View>

            {/* Stats Text */}
            <View className="flex-1">
              <Text className="text-sm font-bold mb-1 text-foreground">
                <Text className="text-primary">BMI</Text>: 23.4 (Healthy)
              </Text>
              <Text className="text-sm font-bold mb-1 text-foreground">
                <Text className="text-primary">Goal</Text>: 22.5 (-0.9 away)
              </Text>
              <Text className="text-sm font-bold text-primary">
                21 days streak
              </Text>
            </View>
          </View>
        </View>

        {/* Completed Section */}
        <View className="mb-8">
          <Text className="text-xl font-bold text-center mb-6 text-foreground">
            Completed
          </Text>

          <View className="flex-row justify-center items-center">
            {completedStats.map((stat, index) => (
              <View key={index} className="items-center mx-4">
                <View className="mb-1">{stat.icon}</View>
                <Text className="text-xs font-bold text-foreground">
                  {stat.number} {stat.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Best Of Section */}
        {/*
        <View>
          <Text className="text-xl font-bold text-center mb-6 text-foreground">
            Best Of
          </Text>

          <View className={`flex-row flex-wrap justify-between px-4`}>
            {bestOf.map((exercise, index) => (
              <View key={index} className={`${isTablet ? 'w-[31%]' : 'w-[48%]'} mb-4`}>
                <View
                  className="rounded-2xl p-3 border border-border bg-card"
                >
                  <View className="flex-row items-center">
                    <View
                      className="w-10 h-10 rounded-xl items-center justify-center mr-3 bg-primary"
                    >
                      <Text className="text-lg text-primary-foreground">{exercise.icon}</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-foreground">
                        {exercise.name}
                      </Text>
                      <Text className="text-xs text-muted-foreground">
                        {exercise.weight}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
        */}
      </ScrollView>
    </View>
  );
}
