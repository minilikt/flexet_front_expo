import { format } from 'date-fns';

export const mapHomeData = (summaryData: any, userData: any) => {
    const user = userData?.user || {};
    const summary = summaryData?.summary || {};

    // Formatted greeting based on time of day
    const hour = new Date().getHours();
    let greeting = 'Good morning.';
    if (hour >= 12 && hour < 17) greeting = 'Good afternoon.';
    else if (hour >= 17 || hour < 5) greeting = 'Good evening.';

    return {
        user: {
            name: user.name || user.email?.split('@')[0] || 'User',
            avatar: user.avatar || 'https://api.builder.io/api/v1/image/assets/TEMP/c51b93a9c1d87f5900c3ef61952d1f593099c134?width=96',
            greeting: greeting,
        },
        todayActivity: {
            date: format(new Date(), 'yyyy MMM dd'),
            progress: summary.progressPercent || 0,
            calories: {
                value: 0, // Placeholder if not in backend yet
                unit: 'kcal',
            },
            activeHours: {
                value: 0, // Placeholder
                unit: 'hr',
            },
            workouts: {
                value: summary.completedToday || 0, // Need to ensure backend sends this or calculate
                unit: '',
            },
            goalProgress: {
                value: summary.progressPercent || 0,
                unit: '%',
            },
        },
        streak: {
            current: summary.currentStreak || 0,
            target: 10,
            remaining: summary.remainingCount || 0,
            weeklyProgress: [] as any[], // Can build from session history if needed
        },
        // We can keep these mock for now if backend doesn't provide them yet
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
            activeStates: [false, false, false, false, false, false, false],
        },
        gyms: [], // To be fetched separately or integrated later
    };
};
