import React, { useState, useEffect } from 'react';
import {
    View,
    ScrollView,
    ActivityIndicator,
    Text,
    TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '@/components/Home/header';
import TodayActivitySection from '@/components/Home/TodayActivitySection';
import ActionCardsSection from '@/components/Home/ActionCardsSection';
import WeeklyActivitySection from '@/components/Home/WeeklyActivitySection';
import GymsSection from '@/components/Home/GymSection';
import { useAuth } from '@/context/auth';
import { homeService } from '@/services/homeService';
import { analyticsService } from '@/services/analyticsService';
import { mapHomeData } from '@/utils/homeDataMapper';
import { useLocalData } from '@/hooks/useLocalData';
import { Skeleton } from '@/components/ui/skeleton';


// Mock data as fallback
const MOCK_DATA = {
    user: {
        name: 'User',
        avatar: 'https://api.builder.io/api/v1/image/assets/TEMP/c51b93a9c1d87f5900c3ef61952d1f593099c134?width=96',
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
        activeStates: [false, false, false, false, false, false, false],
    },
    gyms: [],
};

export default function HomePage() {
    const { user: authUser } = useAuth();
    const { getProfile, getAnalytics, sync } = useLocalData();
    const [data, setData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadLocalData = async () => {
        try {
            const [profile, summary] = await Promise.all([
                getProfile(),
                getAnalytics('summary_Week')
            ]);

            const displayProfile = authUser || profile;

            if (displayProfile) {
                // Show at least the profile/header immediately
                console.log('[HomePage] Loaded local data (at least profile)');
                const mappedData = mapHomeData(summary || {}, { user: displayProfile });
                setData(mappedData);
                setIsLoading(false);
            }
        } catch (err) {
            console.error('Failed to load local data:', err);
        }
    };

    const fetchData = async () => {
        try {
            if (!data) setIsLoading(true);
            setError(null);

            // Sync from backend to SQLite
            await sync();

            // Refresh from updated local DB
            const [profile, summary, timeTrend, caloriesTrend, workoutTrend, progressTrend] = await Promise.all([
                getProfile(),
                getAnalytics('summary_Week'),
                analyticsService.getTrends('Time', 'Week').catch(() => null),
                analyticsService.getTrends('Calories', 'Week').catch(() => null),
                analyticsService.getTrends('Workout', 'Week').catch(() => null),
                analyticsService.getTrends('Progress', 'Week').catch(() => null),
            ]);

            if (!profile || !summary) {
                throw new Error('No data available');
            }

            const trends = {
                time: timeTrend?.datasets[0]?.data || [0, 0, 0, 0, 0, 0, 0],
                calories: caloriesTrend?.datasets[0]?.data || [0, 0, 0, 0, 0, 0, 0],
                workouts: workoutTrend?.datasets[0]?.data || [0, 0, 0, 0, 0, 0, 0],
                progress: progressTrend?.datasets[0]?.data || [0, 0, 0, 0, 0, 0, 0],
            };

            const mappedData = mapHomeData(summary, { user: authUser || profile }, trends);
            setData(mappedData);
        } catch (err) {
            console.error('Failed to sync/fetch home data:', err);
            if (!data) {
                setError('Could not load dashboard data. Please check your connection.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const init = async () => {
            await loadLocalData();
            await fetchData();
        };
        init();
    }, [authUser?.localAvatar]);


    if (isLoading && !data) {
        return (
            <SafeAreaView className="flex-1 bg-background px-4">
                <View className="flex-row justify-between items-center pt-4 mb-12">
                    <View className="flex-row items-center flex-1">
                        <Skeleton className="w-12 h-12 rounded-full" />
                        <View className="ml-4 flex-1 gap-2">
                            <Skeleton className="w-24 h-8" />
                            <Skeleton className="w-40 h-4" />
                        </View>
                    </View>
                    <View className="flex-row gap-3">
                        <Skeleton className="w-10 h-10 rounded-full" />
                        <Skeleton className="w-10 h-10 rounded-full" />
                    </View>
                </View>
                <View className="gap-8">
                    <Skeleton className="w-full h-48 rounded-3xl" />
                    <Skeleton className="w-full h-40 rounded-3xl" />
                    <Skeleton className="w-full h-32 rounded-3xl" />
                </View>
            </SafeAreaView>
        );
    }


    if (error && !data) {
        return (
            <SafeAreaView className="flex-1 bg-background items-center justify-center px-6">
                <Text className="text-foreground text-xl font-bold mb-2 text-center">Oops!</Text>
                <Text className="text-muted-foreground mb-6 text-center">{error}</Text>
                <TouchableOpacity
                    onPress={fetchData}
                    className="bg-primary px-8 py-3 rounded-full"
                >
                    <Text className="text-white font-bold">Retry</Text>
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
                contentContainerStyle={{ paddingBottom: 100 }}
            >
                <View className="px-4 gap-9 pt-4">
                    {/* Header */}
                    <Header
                        user={homeData.user}
                    />

                    {/* Today's Activity */}
                    <TodayActivitySection data={homeData.todayActivity} />

                    {/* Streak Tracker */}
                    {/* <StreakSection data={homeData.streak} /> */}

                    {/* Action Cards Carousel */}
                    <ActionCardsSection
                        cards={homeData.actionCards}
                        onCardPress={(cardId) => { console.log('Action card pressed:', cardId); }}
                    />

                    {/* Weekly Activity */}
                    <WeeklyActivitySection data={homeData.weeklyActivity} />

                    {/* Gyms Near You */}
                    <GymsSection gyms={homeData.gyms} onGymPress={(gymId) => { console.log('Gym pressed:', gymId); }} />
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
