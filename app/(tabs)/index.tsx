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
    const [data, setData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            setIsLoading(true);
            setError(null);

            const [summaryData, profileRes, timeTrend, caloriesTrend, workoutTrend, progressTrend] = await Promise.all([
                analyticsService.getSummary('Week'),
                homeService.getUserProfile(),
                analyticsService.getTrends('Time', 'Week').catch(() => null),
                analyticsService.getTrends('Calories', 'Week').catch(() => null),
                analyticsService.getTrends('Workout', 'Week').catch(() => null),
                analyticsService.getTrends('Progress', 'Week').catch(() => null),
            ]);

            const trends = {
                time: timeTrend?.datasets[0]?.data || [0, 0, 0, 0, 0, 0, 0],
                calories: caloriesTrend?.datasets[0]?.data || [0, 0, 0, 0, 0, 0, 0],
                workouts: workoutTrend?.datasets[0]?.data || [0, 0, 0, 0, 0, 0, 0],
                progress: progressTrend?.datasets[0]?.data || [0, 0, 0, 0, 0, 0, 0],
            };

            const mappedData = mapHomeData(summaryData, profileRes.data, trends);
            setData(mappedData);
        } catch (err) {
            console.error('Failed to fetch home data:', err);
            setError('Could not load dashboard data. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    if (isLoading && !data) {
        return (
            <SafeAreaView className="flex-1 bg-background items-center justify-center">
                <ActivityIndicator size="large" color="#259CD5" />
                <Text className="text-muted-foreground mt-4">Loading your progress...</Text>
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
