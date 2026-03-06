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
  Cloud,
} from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useFocusEffect } from 'expo-router';
import { Text } from '@/components/ui/text';
import { GradientText } from '@/components/ui/GradientText';
import { useAuth } from '@/context/auth';
import { profileData, type UserProfile } from '@/lib/data/profile';
import { analyticsService, type ProfileSummary } from '@/services/analyticsService';
import { dailyActivityService } from '@/services/dailyActivityService';
import ProfileStat from '@/components/ProfileStat';
import BestOfList from '@/components/Bestof';
import { calculateBMI, getBMIStatus } from '@/utils/healthUtils';

const { width } = Dimensions.get('window');

import { useSQLiteContext } from 'expo-sqlite';

import { calculateStreak } from '@/utils/streakUtils';

export default function ProfileScreen() {
  const { width: screenWidth } = useWindowDimensions();
  const db = useSQLiteContext();
  const { user } = useAuth();
  const isTablet = screenWidth > 768;
  const containerPadding = isTablet ? 'px-12' : 'px-8';
  const { colorScheme } = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const [summary, setSummary] = React.useState<ProfileSummary | null>(null);
  const [streakData, setStreakData] = React.useState<any>(null);
  const [localStats, setLocalStats] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadData = React.useCallback(async () => {
    try {
      const [data, streak, daily] = await Promise.all([
        analyticsService.getProfileSummary(db),
        analyticsService.getStreakData(db),
        dailyActivityService.getAllDailyStats(db),
      ]);
      setSummary(data);
      setStreakData(streak);
      setLocalStats(daily);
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

  // DYNAMIC STREAK CALCULATION
  const dynamicStreak = React.useMemo(() => {
    return calculateStreak(localStats, user?.workoutDays || []);
  }, [localStats, user?.workoutDays]);

  // OPTIMISTIC STATS CALCULATION
  // We combine the (possibly stale) cached summary with any local data from today
  // or recently completed workouts that might not be synced yet.
  const realTimeStats = React.useMemo(() => {
    if (!summary) return null;

    // 1. Get Today's local data
    const todayStr = new Date().toISOString().split('T')[0];
    const todayLocal = localStats.find(s => s.date === todayStr);

    // 2. Incremental logic:
    // If backend summary is older than today (or doesn't reflect today), we add today's local.
    // NOTE: This is a simplified heuristic. Ideally we'd compare workout IDs or sync markers.
    const totalExercises = Number(summary.stats.totalExercises) + (todayLocal?.exercisesCount || 0);
    const totalMins = (summary.stats.totalHours * 60) + (todayLocal?.activeMinutes || 0);
    const totalWorkouts = Number(summary.stats.totalWorkouts) + (todayLocal?.workoutsCount || todayLocal?.workouts_count || 0);

    return {
      totalExercises,
      totalHours: (totalMins / 60).toFixed(1),
      totalWorkouts,
    };
  }, [summary, localStats]);

  const iconColor = '#0070f3'; // Closest to hsl(212 100% 47%)

  const completedStats = [
    {
      icon: <Dumbbell size={24} color={iconColor} />,
      number: String(realTimeStats?.totalExercises || summary?.stats.totalExercises || '0'),
      label: 'Exercises',
    },
    {
      icon: <Clock size={24} color={iconColor} />,
      number: String(realTimeStats?.totalHours || summary?.stats.totalHours || '0'),
      label: 'Hours',
    },
    {
      icon: <Calendar size={24} color={iconColor} />,
      number: String(realTimeStats?.totalWorkouts || summary?.stats.totalWorkouts || '0'),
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
            <Link href="/debug-storage" asChild>
              <TouchableOpacity className="h-12 w-12 items-center justify-center rounded-full bg-primary">
                <Cloud size={20} className="text-primary-foreground" />
              </TouchableOpacity>
            </Link>
          </View>
        </View>

        {/* Stats Card */}
        <ProfileStat
          bmi={calculateBMI(user?.weight || 0, user?.height || 0)}
          bmiStatus={getBMIStatus(calculateBMI(user?.weight || 0, user?.height || 0))}
          goalWeight={user?.weight || 0} // Placeholder for goal weight if not in ProfileSummary
          currentStreak={dynamicStreak}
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
