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
import {
  Bell,
  Settings,
  Edit,
  Database,
  Dumbbell,
  Clock,
  Calendar,
  Trophy,
} from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useFocusEffect } from 'expo-router';
import { Text } from '@/components/ui/text';
import { GradientText } from '@/components/ui/GradientText';
import { useAuth } from '@/context/auth';
import { analyticsService, type ProfileSummary } from '@/services/analyticsService';
import ProfileStat from '@/components/ProfileStat';
import BestOfList from '@/components/Bestof';

const { width } = Dimensions.get('window');

import { useSQLiteContext } from 'expo-sqlite';

export default function ProfileScreen() {
  const { width: screenWidth } = useWindowDimensions();
  const db = useSQLiteContext();
  const { user } = useAuth();
  const isTablet = screenWidth > 768;
  const containerPadding = isTablet ? 'px-12' : 'px-8';
  const { colorScheme } = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const [summary, setSummary] = React.useState<ProfileSummary | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadData = React.useCallback(async () => {
    try {
      const data = await analyticsService.getProfileSummary(db);
      setSummary(data);
    } catch (error) {
      console.error('Failed to load profile summary:', error);
    } finally {
      setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [loadData])
  );

  const iconColor = '#0070f3'; // Closest to hsl(212 100% 47%)

  const completedStats = [
    {
      icon: <Dumbbell size={24} color={iconColor} />,
      number: summary?.stats.totalExercises || '0',
      label: 'Exercises',
    },
    {
      icon: <Clock size={24} color={iconColor} />,
      number: summary?.stats.totalHours || '0',
      label: 'Hours',
    },
    {
      icon: <Calendar size={24} color={iconColor} />,
      number: summary?.stats.totalWorkouts || '0',
      label: 'Days',
    },
  ];

  const bestOf = summary?.bestOf || [];

  return (
    <View className="flex-1 bg-background">
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      <ScrollView
        className={`flex-1 ${containerPadding}`}
        contentContainerStyle={{
          paddingTop: isTablet ? 60 : 50,
          paddingBottom: 100,
          maxWidth: isTablet ? 600 : '100%',
          alignSelf: 'center',
          width: '100%',
        }}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="mb-8 items-center">
          <GradientText
            className="mb-8 text-center text-3xl font-bold"
            colors={isDarkMode ? ['#60A5FA', '#34D399'] : ['#2563EB', '#059669']}>
            Profile
          </GradientText>

          {/* Profile Picture */}
          <View className="mb-6">
            <Image
              source={{
                uri: user?.localAvatar || user?.avatar,
              }}
              className="h-16 w-16 rounded-full"
              style={{ width: 69, height: 69 }}
            />
          </View>

          {/* User Info */}
          <View className="mb-6 items-center">
            <Text className="mb-1 text-2xl font-bold text-foreground">
              {user?.name || 'Abebe Kebede'}
            </Text>
            <Text className="text-sm text-muted-foreground">{user?.email || 'Amos'}</Text>
          </View>

          {/* Action Buttons */}
          <View className="mb-8 flex-row items-center justify-center gap-4">
            <Link href="/notifications" asChild>
              <TouchableOpacity className="h-12 w-12 items-center justify-center rounded-full bg-primary">
                <Bell size={20} className="text-primary-foreground" />
              </TouchableOpacity>
            </Link>

            <Link href="/settings" asChild>
              <TouchableOpacity className="h-12 w-12 items-center justify-center rounded-full bg-primary">
                <Settings size={20} className="text-primary-foreground" />
              </TouchableOpacity>
            </Link>

            <Link href="/edit-profile" asChild>
              <TouchableOpacity className="h-12 w-12 items-center justify-center rounded-full bg-primary">
                <Edit size={20} className="text-primary-foreground" />
              </TouchableOpacity>
            </Link>
          </View>
        </View>

        {/* Stats Card */}
        <ProfileStat
          bmi={summary?.stats.bmi ?? 0}
          bmiStatus={summary?.stats.bmiStatus ?? 'N/A'}
          goalWeight={summary?.stats.goalWeight ?? 0}
          currentStreak={summary?.stats.currentStreak ?? 0}
        />

        {/* Completed Section */}
        <View className="mb-8">
          <Text className="mb-6 text-center text-xl font-bold text-foreground">Completed</Text>

          <View className="flex-row items-center justify-center">
            {completedStats.map((stat, index) => (
              <View key={index} className="mx-4 items-center">
                <View className="mb-1">{stat.icon}</View>
                <Text className="text-xs font-bold text-foreground">
                  {stat.number} {stat.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Best Of Section */}
        <BestOfList bestOf={bestOf} isTablet={isTablet} title="Best Of" />
      </ScrollView>
    </View>
  );
}
