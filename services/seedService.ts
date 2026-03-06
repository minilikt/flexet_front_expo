import { SQLiteDatabase } from 'expo-sqlite';
import { localDbService } from './localDbService';
import { format, subDays, startOfDay } from 'date-fns';

export const seedService = {
    seedSixWeeksData: async (db: SQLiteDatabase) => {
        console.log('[seedService] Starting 6-week data seed...');
        const today = startOfDay(new Date());
        const daysToSeed = 42;
        const workoutDays = [1, 3, 5, 6]; // Mon, Wed, Fri, Sat (0-indexed where 0 is Sun? No, let's use weekDay 1,3,5,6)

        // 1. Generate Daily Activities
        const activities = [];
        let totalWorkouts = 0;
        let totalTonnage = 0;
        let totalCalories = 0;
        let totalDuration = 0;
        let totalExercises = 0;
        const heatmap = [];

        for (let i = daysToSeed - 1; i >= 0; i--) {
            const date = subDays(today, i);
            const dateStr = format(date, 'yyyy-MM-dd');
            const dayOfWeek = date.getDay(); // 0 is Sunday, 1 is Monday...

            const isWorkoutDay = workoutDays.includes(dayOfWeek);

            const activity = {
                date: dateStr,
                activeMinutes: isWorkoutDay ? 45 + Math.floor(Math.random() * 20) : 10 + Math.floor(Math.random() * 10),
                workoutsCount: isWorkoutDay ? 1 : 0,
                successScore: isWorkoutDay ? 85 + Math.floor(Math.random() * 15) : 0,
                caloriesBurned: isWorkoutDay ? 300 + Math.floor(Math.random() * 200) : 50 + Math.floor(Math.random() * 50),
                exercisesCount: isWorkoutDay ? 6 + Math.floor(Math.random() * 3) : 0,
                hourlyDistribution: isWorkoutDay ? { '10': 30, '11': 20 } : { '08': 10 }
            };

            await localDbService.saveDailyActivity(db, activity);

            if (isWorkoutDay) {
                totalWorkouts++;
                // Progressive overload: tonnage increases slightly over time
                const progressFactor = 1 + ((daysToSeed - i) / daysToSeed) * 0.15; // 15% increase over 6 weeks
                const dailyTonnage = Math.round((2000 + Math.random() * 500) * progressFactor);

                totalTonnage += dailyTonnage;
                totalCalories += activity.caloriesBurned;
                totalDuration += activity.activeMinutes;
                totalExercises += activity.exercisesCount;

                heatmap.push({ date: dateStr, count: 1 });
            } else {
                heatmap.push({ date: dateStr, count: 0 });
            }
        }

        // 2. Generate Analytics Cache Snapshots
        const summary = {
            currentStreak: 42, // Assume perfect streak for testing
            strikes: 42,
            progressPercent: 100,
            totalTonnage,
            remainingCount: 0,
            caloriesBurned: totalCalories,
            totalDuration,
            totalWorkouts
        };

        const ranges = ['Day', 'Week', 'Month', 'Year'];
        for (const range of ranges) {
            await localDbService.saveAnalytics(db, `summary_${range}`, summary);
        }

        await localDbService.saveAnalytics(db, 'heatmap_180d', heatmap);

        const profileSummary = {
            stats: {
                totalWorkouts,
                totalHours: Math.round(totalDuration / 60),
                totalExercises,
                currentStreak: 42,
                consistency: 95,
                bmi: 24.5,
                bmiStatus: 'Normal',
                goalWeight: 75
            },
            bestOf: [
                { name: 'Bench Press', weight: 100, reps: 5, icon: 'dumbbell' },
                { name: 'Squat', weight: 140, reps: 3, icon: 'dumbbell' },
                { name: 'Deadlift', weight: 180, reps: 1, icon: 'dumbbell' }
            ]
        };
        await localDbService.saveAnalytics(db, 'profile_summary', profileSummary);

        // Trends (Progression)
        const trendLabels = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'];
        const tonnageTrend = [2100, 2250, 2300, 2450, 2550, 2700];
        const weightTrend = [78, 77.5, 77, 76.8, 76.5, 76];

        await localDbService.saveAnalytics(db, 'trends_Tonnage_Week', {
            labels: trendLabels,
            datasets: [{ data: tonnageTrend }]
        });
        await localDbService.saveAnalytics(db, 'trends_Weight_Week', {
            labels: trendLabels,
            datasets: [{ data: weightTrend }]
        });
        await localDbService.saveAnalytics(db, 'trends_Calories_Week', {
            labels: trendLabels,
            datasets: [{ data: [1800, 1900, 2000, 2100, 2200, 2300] }]
        });
        await localDbService.saveAnalytics(db, 'trends_Time_Week', {
            labels: trendLabels,
            datasets: [{ data: [180, 200, 210, 220, 230, 240] }]
        });

        const lastWorkout = {
            id: 'last-seed-id',
            date: format(subDays(today, 1), 'yyyy-MM-dd'),
            duration: 52,
            exercisesCompleted: 8,
            totalExercises: 8,
            caloriesBurned: 410,
            weightLifted: 2650,
            planName: 'Strength V1',
            sessionName: 'Upper Body A'
        };
        await localDbService.saveAnalytics(db, 'last_workout', lastWorkout);

        await localDbService.saveAnalytics(db, 'personal_records', profileSummary.bestOf);

        await localDbService.saveAnalytics(db, 'streak_data', {
            currentStreak: 42,
            longestStreak: 42,
            lastWorkoutDate: format(subDays(today, 1), 'yyyy-MM-dd')
        });

        console.log('[seedService] 6-week data seed completed successfully.');
    }
};
