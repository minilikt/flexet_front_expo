import { format, startOfWeek, addDays, isSameDay } from 'date-fns';
import { calculateStreak } from './streakUtils';

export const mapHomeData = (summaryData: any, userData: any, trends?: any, dailyStats: any[] = []) => {
  const user = userData?.user || {};
  const summary = summaryData || {}; // summaryData usually contains the summary object directly from analyticsService

  // Formatted greeting based on time of day
  const hour = new Date().getHours();
  let greeting = 'Good morning.';
  if (hour >= 12 && hour < 17) greeting = 'Good afternoon.';
  else if (hour >= 17 || hour < 5) greeting = 'Good evening.';

  // Calculate weekly progress states (M-S) for the CURRENT week
  const workoutDays = user.workoutDays || [];

  // Get start of current week (Monday)
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // 1 = Monday

  // Find today's activity record for optimistic/real-time stats
  const todayActivity = dailyStats.find((s: any) => {
    if (!s.date) return false;
    try {
      const dateStr = format(new Date(s.date), 'yyyy-MM-dd');
      return dateStr === format(today, 'yyyy-MM-dd');
    } catch (e) {
      return false;
    }
  });

  const weeklyProgress = Array(7).fill(0).map((_, index) => {
    const dayDate = addDays(weekStart, index);
    const dayName = format(dayDate, 'EEEE'); // Monday, Tuesday, etc.
    const dayNameShort = format(dayDate, 'EEE'); // Mon, Tue, etc.
    const dayNameLetter = format(dayDate, 'EEEEE'); // M, T, etc.
    const dayDateString = format(dayDate, 'yyyy-MM-dd');

    // Check if there was activity on this day
    const dayActivity = dailyStats.find(stat => {
      if (!stat.date) return false;
      try {
        const statDateString = format(new Date(stat.date), 'yyyy-MM-dd');
        const hasWorkouts = (stat.workoutsCount > 0 || stat.workouts_count > 0);
        const hasMinutes = (stat.activeMinutes > 0 || stat.active_minutes > 0);

        return dayDateString === statDateString && (hasWorkouts || hasMinutes);
      } catch (e) {
        return false;
      }
    });

    if (dayActivity) return 'active';

    // Flexible check for scheduled days (supports "Monday", "Mon", "M" - case insensitive)
    const isScheduled = workoutDays.some((d: string) => {
      const normalized = d.toLowerCase();
      return normalized === dayName.toLowerCase() ||
        normalized === dayNameShort.toLowerCase() ||
        normalized === dayNameLetter.toLowerCase();
    });

    if (isScheduled) return 'scheduled';
    return 'rest';
  });

  const weeklyVolumes = Array(7).fill(0).map((_, index) => {
    const dayDate = addDays(weekStart, index);
    const dayDateString = format(dayDate, 'yyyy-MM-dd');
    const dayActivity = dailyStats.find(stat => {
      if (!stat.date) return false;
      try {
        const statDateString = format(new Date(stat.date), 'yyyy-MM-dd');
        return dayDateString === statDateString;
      } catch (e) {
        return false;
      }
    });
    return dayActivity ? (dayActivity.activeMinutes || dayActivity.active_minutes || 0) : 0;
  });

  // Calculate dynamic streak
  const currentStreak = calculateStreak(dailyStats, workoutDays);

  return {
    user: {
      name: user.name || user.email?.split('@')[0] || 'User',
      avatar:
        user.avatar ||
        'https://api.builder.io/api/v1/image/assets/TEMP/c51b93a9c1d87f5900c3ef61952d1f593099c134?width=96',
      localAvatar: user.localAvatar,
      greeting: greeting,
    },
    todayActivity: {
      date: format(today, 'yyyy MMM dd'),
      progress: summary.progressPercent || 0,
      calories: {
        value: (() => {
          const localCalories = todayActivity?.caloriesBurned || todayActivity?.calories_burned || 0;
          return Math.max(summary.caloriesBurned || 0, localCalories);
        })(),
        unit: 'kcal',
        trend: trends?.calories || [0, 0, 0, 0, 0, 0, 0],
      },
      activeHours: {
        value: (() => {
          const localMins = todayActivity ? (todayActivity.activeMinutes || todayActivity.active_minutes || 0) : 0;
          const summaryMins = summary.totalDuration || 0;
          const finalMins = Math.max(summaryMins, localMins);
          return finalMins >= 60 ? parseFloat((finalMins / 60).toFixed(1)) : Math.round(finalMins);
        })(),
        unit: summary.totalDuration >= 60 || (dailyStats.some((s: any) => (s.activeMinutes || 0) >= 60)) ? 'hr' : 'min',
        trend: trends?.time || [0, 0, 0, 0, 0, 0, 0],
      },
      workouts: {
        value: (() => {
          const localWorkouts = todayActivity?.workoutsCount || todayActivity?.workouts_count || 0;
          return Math.max(summary.totalWorkouts || 0, localWorkouts);
        })(),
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
      current: currentStreak,
      target: summary.totalSessions || 10,
      remaining: Math.max(0, (summary.totalSessions || 10) - currentStreak),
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
      weeklyProgress,
      dailyVolumes: weeklyVolumes,
    },
    gyms: [],
  };
};
