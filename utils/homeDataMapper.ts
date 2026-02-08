import { format } from 'date-fns';

export const mapHomeData = (summaryData: any, userData: any, trends?: any) => {
    const user = userData?.user || {};
    const summary = summaryData || {}; // summaryData usually contains the summary object directly from analyticsService

    // Formatted greeting based on time of day
    const hour = new Date().getHours();
    let greeting = 'Good morning.';
    if (hour >= 12 && hour < 17) greeting = 'Good afternoon.';
    else if (hour >= 17 || hour < 5) greeting = 'Good evening.';

    // Calculate weekly progress states (M-S)
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const workoutDays = user.workoutDays || [];
    const workoutCounts = trends?.workouts || [0, 0, 0, 0, 0, 0, 0];

    const weeklyProgress = dayNames.map((name, index) => {
        if (workoutCounts[index] > 0) return 'active';
        if (workoutDays.includes(name)) return 'scheduled';
        return 'none';
    });

    return {
        user: {
            name: user.name || user.email?.split('@')[0] || 'User',
            avatar: user.avatar || 'https://api.builder.io/api/v1/image/assets/TEMP/c51b93a9c1d87f5900c3ef61952d1f593099c134?width=96',
            localAvatar: user.localAvatar,
            greeting: greeting,
        },
        todayActivity: {
            date: format(new Date(), 'yyyy MMM dd'),
            progress: summary.progressPercent || 0,
            calories: {
                value: summary.caloriesBurned || 0,
                unit: 'kcal',
                trend: trends?.calories || [0, 0, 0, 0, 0, 0, 0],
            },
            activeHours: {
                value: summary.totalDuration || 0,
                unit: 'hr',
                trend: trends?.time || [0, 0, 0, 0, 0, 0, 0],
            },
            workouts: {
                value: summary.totalWorkouts || 0,
                unit: '',
                trend: trends?.workouts || [0, 0, 0, 0, 0, 0, 0],
            },
            goalProgress: {
                value: summary.progressPercent || 0,
                unit: '%',
                trend: trends?.progress || [0, 0, 0, 0, 0, 0, 0],
            },
        },
        streak: {
            current: summary.currentStreak || 0,
            target: summary.totalSessions || 10,
            remaining: summary.remainingCount || 0,
            weeklyProgress,
        },
        actionCards: [
            {
                id: '1',
                title: 'Next Workout',
                subtitle: 'Scheduled Soon',
                buttonText: 'Start',
                buttonColor: '#259CD5',
            },
            {
                id: '2',
                title: 'Book GYM',
                subtitle: 'Nearest Gym',
                buttonText: 'Book',
                buttonColor: '#FFF',
                buttonTextColor: '#2196F3',
            },
        ],
        weeklyActivity: {
            days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
            activityStates: weeklyProgress,
        },
        gyms: [],
    };
};
