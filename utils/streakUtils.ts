import { format, addDays } from 'date-fns';

export const calculateStreak = (dailyStats: any[], workoutDays: string[] = []) => {
    if (!dailyStats || dailyStats.length === 0) return 0;

    // Sort stats by date descending (newest first)
    const sortedStats = [...dailyStats].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');

    let streak = 0;

    // Normalize workout days for comparison
    const normalizedWorkoutDays = (workoutDays || []).map(d => d.toLowerCase());

    // Helper to check if a day was a workout day
    const hasWorkout = (dateStr: string) => {
        return sortedStats.some(s => {
            const sDateStr = s.date?.split('T')[0];
            const hasWorkouts = (s.workoutsCount > 0 || s.workouts_count > 0);
            const hasMinutes = (s.activeMinutes > 0 || s.active_minutes > 0);
            return sDateStr === dateStr && (hasWorkouts || hasMinutes);
        });
    };

    // Helper to check if a day is a scheduled workout day
    const isScheduled = (date: Date) => {
        const dayName = format(date, 'EEEE').toLowerCase();
        const dayNameShort = format(date, 'EEE').toLowerCase();
        const dayNameLetter = format(date, 'EEEEE').toLowerCase();

        return normalizedWorkoutDays.some(d =>
            d === dayName || d === dayNameShort || d === dayNameLetter
        );
    };

    // Iterate backwards from today
    // If today has a workout, it counts towards the streak.
    // If today doesn't have a workout yet, we check from yesterday.
    let checkDate = today;
    const todayHasWorkout = hasWorkout(todayStr);

    if (todayHasWorkout) {
        streak++;
    }

    // Check previous days
    checkDate = addDays(today, -1);

    while (true) {
        const checkDateStr = format(checkDate, 'yyyy-MM-dd');
        const wasWorkout = hasWorkout(checkDateStr);
        const wasScheduled = isScheduled(checkDate);

        if (wasWorkout) {
            streak++;
        } else if (wasScheduled) {
            // Missed a scheduled day - streak breaks
            break;
        } else {
            // Rest day and no workout - streak continues (ignore)
        }

        // Safety break if we go back too far or find no more data
        const oldestInStats = sortedStats[sortedStats.length - 1]?.date;
        if (oldestInStats && new Date(checkDate) < new Date(oldestInStats)) {
            break;
        }

        // Guard against infinite loop if stats are empty or something goes wrong
        if (streak > 365 || checkDate < addDays(today, -365)) break;

        checkDate = addDays(checkDate, -1);
    }

    return streak;
};
