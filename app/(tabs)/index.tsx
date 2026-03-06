import React, { useState, useEffect } from 'react';
import { View, ScrollView, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import Header from '@/components/Home/header';
import TodayActivitySection from '@/components/Home/TodayActivitySection';
import ActionCardsSection from '@/components/Home/ActionCardsSection';
import WeeklyActivitySection from '@/components/Home/WeeklyActivitySection';
import GymsSection from '@/components/Home/GymSection';
import { useAuth } from '@/context/auth';
import { useDashboard } from '@/hooks/useDashboard';
import { Skeleton } from '@/components/ui/skeleton';
import PremiumStreakCard from '@/components/Home/PremiumStreakCard';
import { Card } from '@/components/ui/card';
import Streak from '@/components/Home/streak';

// Mock data as fallback
const MOCK_DATA = {
  user: {
    name: 'User',
    avatar:
      'https://api.builder.io/api/v1/image/assets/TEMP/c51b93a9c1d87f5900c3ef61952d1f593099c134?width=96',
    greeting: 'Good morning.',
  },
  todayActivity: {
    date: '2025 Jan 25',
    progress: 0,
    calories: { value: 0, unit: 'kcal', trend: [0, 0, 0, 0, 0, 0, 0] },
    activeHours: { value: 0, unit: 'hr', trend: [0, 0, 0, 0, 0, 0, 0] },
    workouts: { value: 0, unit: '', trend: [0, 0, 0, 0, 0, 0, 0] },
    goalProgress: { value: 0, unit: '%', trend: [0, 0, 0, 0, 0, 0, 0] },
  },
  streak: {
    current: 0,
    target: 10,
    remaining: 0,
    weeklyProgress: [] as any[],
  },
  actionCards: [
    {
      id: '1',
      title: 'Next Workout',
      subtitle: 'Loading...',
      buttonText: 'Start',
      buttonColor: '#259CD5',
    },
  ],
  weeklyActivity: {
    days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    activeStates: [true, true, true, false, true, true, true],
  },
  gyms: [],
};

export default function HomePage() {
  const { user: authUser } = useAuth();
  const { getDashboardData, refreshDashboard } = useDashboard();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      if (!data) setIsLoading(true);
      setError(null);

      // Strictly local fetch through hook
      const result = await getDashboardData(authUser);

      if (result) {
        setData(result);
      } else if (!data) {
        setError('Preparing your dashboard...');
      }
    } catch (err) {
      console.error('[HomePage] Failed to fetch dashboard data:', err);
      if (!data) {
        setError('Could not load dashboard data.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Background refresh through hook
    refreshDashboard().then(() => loadData());
  }, [authUser?.id]);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [authUser?.id])
  );

  if (isLoading && !data) {
    return (
      <SafeAreaView className="flex-1 bg-background px-4">
        <View className="mb-12 flex-row items-center justify-between pt-4">
          <View className="flex-1 flex-row items-center">
            <Skeleton className="h-12 w-12 rounded-full" />
            <View className="ml-4 flex-1 gap-2">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-4 w-40" />
            </View>
          </View>
          <View className="flex-row gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <Skeleton className="h-10 w-10 rounded-full" />
          </View>
        </View>
        <View className="gap-8">
          <Skeleton className="h-48 w-full rounded-3xl" />
          <Skeleton className="h-40 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl" />
        </View>
      </SafeAreaView>
    );
  }

  if (error && !data) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background px-6">
        <Text className="mb-2 text-center text-xl font-bold text-foreground">Oops!</Text>
        <Text className="mb-6 text-center text-muted-foreground">{error}</Text>
        <TouchableOpacity onPress={() => loadData()} className="rounded-full bg-primary px-8 py-3">
          <Text className="font-bold text-primary-foreground">Retry</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const homeData = data || MOCK_DATA;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}>
        <View className="gap-9 px-4 pt-4">
          {/* Header */}
          <Header user={homeData.user} />
          {/* Today's Activity */}
          <TodayActivitySection data={homeData.todayActivity} />

          {/* Streak Tracker */}
          <View className="w-full px-1">
            <Streak data={homeData.streak} />
          </View>

          {/* <PremiumStreakCard data={homeData.streak} /> */}
          {/* Action Cards Carousel */}
          {/* <ActionCardsSection
                        cards={homeData.actionCards}
                        onCardPress={(cardId) => { console.log('Action card pressed:', cardId); }}
                    /> */}

          {/* Weekly Activity */}
          <WeeklyActivitySection data={homeData.weeklyActivity} />

          {/* Gyms Near You */}
          {/* <GymsSection gyms={homeData.gyms} onGymPress={(gymId) => { console.log('Gym pressed:', gymId); }} /> */}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
