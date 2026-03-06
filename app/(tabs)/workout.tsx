import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  Text,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cn } from '@/lib/utils';
import CircularProgress from '@/components/CircularProgress';
import {
  BarbellIcon,
  ClockIcon,
  DumbbellIcon,
  FireIcon,
  GymIcon,
  GymWeightIcon,
  TreadmillIcon,
} from '@/components/icons';
import { ExerciseCard, ExerciseCardData } from '@/components/workout/exercise.cards';
import { router } from 'expo-router';
import { Search } from '@/components/search';
import api from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { Card, CardContent } from '@/components/ui/card';
import { ExerciseDetailSheetV3 } from '@/components/workout/ExerciseDetailSheetV3';
import { useLocalData } from '@/hooks/useLocalData';
import { Skeleton } from '@/components/ui/skeleton';
import WeeklyActivitySection from '@/components/Home/WeeklyActivitySection';
import { analyticsService } from '@/services/analyticsService';
import { GradientText } from '@/components/ui/GradientText';
import { useColorScheme } from 'nativewind';
import LastWorkoutCard from '@/components/workout/LastWorkoutCard';
import { startOfWeek, addDays, isSameDay, format } from 'date-fns';
import { calculateStreak } from '@/utils/streakUtils';

export interface WorkoutData {
  weeklyPlan: DayStatus[];
  workoutSummary: {
    target: string;
    exerciseCount: number;
    duration: number;
    calories: number;
  };
  lastWorkout: {
    streak: number;
    progress: number;
    exerciseCompleted: number;
    duration: string;
    caloriesBurned: string;
    weightLifted: string;
    tutAccuracy: string;
  };
  progressStats: {
    caloriesProgress: number;
    caloriesTarget: number;
    timeMinutes: number;
    timeHours: number;
    weightLifted: number;
    weightRemaining: number;
  };
  exercisesCompleted: ExerciseCardData[];
  weeklyActivity: {
    days: string[];
    weeklyProgress: ('active' | 'scheduled' | 'rest' | 'none')[];
    dailyVolumes?: number[];
  };
  categories: CategoryData[];
}

export interface DayStatus {
  day: string;
  isActive: boolean;
}

export interface CategoryData {
  id: string;
  label: string;
  icon: React.ReactNode;
  isActive?: boolean;
}

export interface SearchResult {
  id: string;
  name: string;
  muscles: { muscle: { name: string }; role: string }[];
  equipment: { name: string }[];
}

export interface WorkoutScreenProps {
  className?: string;
  data?: WorkoutData;
  onDaySelect?: (day: string) => void;
}

const defaultWorkoutData: WorkoutData = {
  weeklyPlan: [
    { day: 'M', isActive: true },
    { day: 'T', isActive: true },
    { day: 'W', isActive: true },
    { day: 'T', isActive: true },
    { day: 'F', isActive: true },
    { day: 'S', isActive: true },
    { day: 'S', isActive: true },
  ],
  workoutSummary: {
    target: 'Back, Chest, Shoulder',
    exerciseCount: 0,
    duration: 0,
    calories: 0,
  },
  lastWorkout: {
    streak: 0,
    progress: 0,
    exerciseCompleted: 0,
    duration: '0 minutes',
    caloriesBurned: '0 kcal',
    weightLifted: '0 lbs',
    tutAccuracy: '0%',
  },
  progressStats: {
    caloriesProgress: 0,
    caloriesTarget: 0,
    timeMinutes: 0,
    timeHours: 0,
    weightLifted: 0,
    weightRemaining: 0,
  },
  exercisesCompleted: [],
  weeklyActivity: {
    days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    weeklyProgress: ['none', 'none', 'none', 'none', 'none', 'none', 'none'],
    dailyVolumes: [0, 0, 0, 0, 0, 0, 0],
  },
  categories: [
    { id: 'barbell', label: 'Barbell', icon: <BarbellIcon />, isActive: true },
    { id: 'dumbbell', label: 'Dumbbell', icon: <DumbbellIcon />, isActive: false },
    { id: 'device', label: 'Device', icon: <TreadmillIcon />, isActive: false },
  ],
};

export default function WorkoutScreen({
  className,
  data = defaultWorkoutData,
  onDaySelect,
}: WorkoutScreenProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const {
    getProfile,
    getPlans,
    getAnalytics,
    sync,
    searchExercises,
    getPausedWorkout,
    savePausedWorkout,
    clearPausedWorkout,
    getActiveWorkoutSession,
    checkActiveSessionExpiry,
    getDailyActivityStats,
    getNextWorkoutSession,
  } = useLocalData();
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasPausedWorkout, setHasPausedWorkout] = useState(false);
  const debouncedSearch = useDebounce(searchText, 500);

  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isLarge = width >= 1024;

  const [workoutData, setWorkoutData] = useState<WorkoutData>(defaultWorkoutData);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [selectedExercise, setSelectedExercise] = useState<any>(null);
  const [isDetailSheetVisible, setIsDetailSheetVisible] = useState(false);

  // Responsive padding and spacing
  const containerPadding = isLarge ? 32 : isTablet ? 24 : 16;
  const sectionGap = isTablet ? 32 : 26;
  const cardPadding = isTablet ? 28 : 21;
  const titleSize = isTablet ? 36 : 32;
  const subtitleSize = isTablet ? 20 : 18;
  const bodySize = isTablet ? 16 : 14;

  useEffect(() => {
    async function checkPausedWorkout() {
      try {
        const [paused, active] = await Promise.all([getPausedWorkout(), getActiveWorkoutSession()]);

        const hasValidPaused = paused && new Date(paused.expiresAt) > new Date();
        const hasActive = !!active;

        if (hasValidPaused || hasActive) {
          setHasPausedWorkout(true);
        } else {
          setHasPausedWorkout(false);
        }
      } catch (error) {
        console.error('[WorkoutScreen] Failed to check paused/active workout:', error);
        setHasPausedWorkout(false);
      }
    }

    checkPausedWorkout();
  }, [getPausedWorkout]);

  useEffect(() => {
    async function loadData() {
      try {
        // --- 0. Pre-Flight Expiry Check ---
        await checkActiveSessionExpiry(4);

        // --- 1. Load Local Data ---
        const [
          localSummary,
          localPlans,
          localProfile,
          localTrends,
          localDailyStats,
          localLastWorkout,
          localNextSession,
        ] = await Promise.all([
          getAnalytics('summary_Week'),
          getPlans(),
          getProfile(),
          analyticsService.getTrends('Workout', 'Week').catch(() => null),
          getDailyActivityStats(),
          getAnalytics('last_workout'),
          getNextWorkoutSession(),
        ]);

        // Prioritize local data if anything is found
        if (localSummary || (localPlans && localPlans.length > 0)) {
          console.log('[WorkoutScreen] Loading from local cache');
          processData(
            localSummary || {},
            localPlans || [],
            localProfile,
            localTrends,
            localDailyStats || [],
            localLastWorkout,
            localNextSession
          );
          setIsInitialLoading(false);
        }

        // 2. Background Sync
        await sync();

        // 3. Refresh with Latest
        const [
          remoteSummary,
          remotePlans,
          remoteProfile,
          remoteTrends,
          remoteDailyStats,
          remoteLastWorkout,
          remoteNextSession,
        ] = await Promise.all([
          getAnalytics('summary_Week'),
          getPlans(),
          getProfile(),
          analyticsService.getTrends('Workout', 'Week').catch(() => null),
          getDailyActivityStats(),
          getAnalytics('last_workout'),
          getNextWorkoutSession(),
        ]);

        if (remoteSummary || remotePlans) {
          console.log('[WorkoutScreen] refreshing with latest sync data');
          processData(
            remoteSummary || localSummary || {},
            remotePlans || localPlans || [],
            remoteProfile || localProfile,
            remoteTrends || localTrends,
            remoteDailyStats || localDailyStats || [],
            remoteLastWorkout || localLastWorkout,
            remoteNextSession || localNextSession
          );
        }
      } catch (error) {
        console.error('Failed to fetch workout data:', error);
      } finally {
        setIsInitialLoading(false);
      }
    } // Closing brace for loadData

    function processData(
      summaryData: any,
      plansData: any,
      userData: any,
      trendsData: any,
      dailyStats: any[] = [],
      lastWorkoutAnalytics: any = null,
      nextSession: any = null
    ) {
      summaryData = summaryData || {};
      plansData = plansData || [];
      const user = userData || {};

      // Calculate weekly progress states (M-S)
      const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
      const workoutDays = user.workoutDays || [];

      const weeklyProgress = Array(7)
        .fill(0)
        .map((_, index) => {
          const dayDate = addDays(weekStart, index);
          const dayName = format(dayDate, 'EEEE');
          const dayNameShort = format(dayDate, 'EEE');
          const dayNameLetter = format(dayDate, 'EEEEE');
          const dayDateString = format(dayDate, 'yyyy-MM-dd');

          // Check if there was activity on this day
          const dayActivity = dailyStats.find((stat: any) => {
            if (!stat.date) return false;
            const statDateString =
              typeof stat.date === 'string'
                ? stat.date.substring(0, 10)
                : format(stat.date, 'yyyy-MM-dd');
            return dayDateString === statDateString && stat.workoutsCount > 0;
          });

          if (dayActivity) return 'active' as const;

          // Flexible check for scheduled days
          const isScheduled = workoutDays.some((d: string) => {
            const normalized = d.toLowerCase();
            return (
              normalized === dayName.toLowerCase() ||
              normalized === dayNameShort.toLowerCase() ||
              normalized === dayNameLetter.toLowerCase()
            );
          });

          if (isScheduled) return 'scheduled' as const;
          return 'rest' as const;
        });

      const weeklyVolumes = Array(7)
        .fill(0)
        .map((_, index) => {
          const dayDate = addDays(weekStart, index);
          const dayDateString = format(dayDate, 'yyyy-MM-dd');
          const dayActivity = dailyStats.find((stat: any) => {
            if (!stat.date) return false;
            const statDateString =
              typeof stat.date === 'string'
                ? stat.date.substring(0, 10)
                : format(stat.date, 'yyyy-MM-dd');
            return dayDateString === statDateString;
          });
          return dayActivity ? dayActivity.activeMinutes || 0 : 0;
        });

      // DYNAMIC STREAK
      const currentStreak = calculateStreak(dailyStats, workoutDays);

      let lastWorkoutUpdates = {
        streak: currentStreak,
        progress: summaryData.goalProgress
          ? Math.round(summaryData.goalProgress * 100)
          : (lastWorkoutAnalytics?.progress ?? 0),
        exerciseCompleted: lastWorkoutAnalytics?.exercisesCompleted ?? 0,
        duration: lastWorkoutAnalytics?.duration ? `${lastWorkoutAnalytics.duration} min` : '0 min',
        caloriesBurned: lastWorkoutAnalytics?.caloriesBurned
          ? `${Math.round(lastWorkoutAnalytics.caloriesBurned)} kcal`
          : '0 kcal',
        weightLifted: lastWorkoutAnalytics?.weightLifted
          ? `${Math.round(lastWorkoutAnalytics.weightLifted)} kg`
          : '0 kg',
        tutAccuracy: lastWorkoutAnalytics?.tutAccuracy
          ? `${Math.round(lastWorkoutAnalytics.tutAccuracy * 100)}%`
          : 'N/A',
      };

      let completedExercisesList: ExerciseCardData[] = [];
      let activePlanSummary = {
        target: 'N/A',
        exerciseCount: 0,
        duration: 0,
        calories: 0,
      };

      // Handle last session for "Exercises Completed" list AND fallback for lastWorkoutUpdates
      if (plansData && Array.isArray(plansData)) {
        const activePlan = plansData.find((p: any) => p.status === 'ACTIVE') || plansData[0];
        if (activePlan) {
          const allSessions = activePlan.sessions || [];
          // Filter sessions that have been completed
          const completedSessions = allSessions.filter((s: any) => s.completedAt || s.isCompleted);
          const lastSession =
            completedSessions.length > 0 ? completedSessions[completedSessions.length - 1] : null;

          if (lastSession) {
            const duration = lastSession.durationMinutes || 0;
            let totalWeight = 0;
            let exerciseCount = 0;

            if (lastSession.exercises && Array.isArray(lastSession.exercises)) {
              exerciseCount = lastSession.exercises.length;

              // Fallback for lastWorkoutUpdates if analytics are missing
              if (!lastWorkoutAnalytics || !lastWorkoutAnalytics.id) {
                lastWorkoutUpdates.exerciseCompleted = exerciseCount;
                lastWorkoutUpdates.duration = `${duration} min`;
                lastWorkoutUpdates.caloriesBurned = `${Math.round(lastSession.calories || duration * 7)} kcal`;
              }

              completedExercisesList = lastSession.exercises.map((ex: any, idx: number) => {
                const sets = ex.sets || [];
                const setWeight = sets.reduce(
                  (sum: number, s: any) => sum + (s.weight || 0) * (s.reps || 0),
                  0
                );
                totalWeight += setWeight;

                const exDuration = Math.round((duration * 60) / (exerciseCount || 1));
                const exCalories = Math.round(
                  (lastSession.calories || duration * 7) / (exerciseCount || 1)
                );

                return {
                  id: ex.workoutExerciseId || `ex-${idx}`,
                  title: ex.exercise?.name || `Exercise ${idx + 1}`,
                  day: new Date(lastSession.completedAt || Date.now()).toLocaleDateString('en-US', {
                    weekday: 'long',
                  }),
                  duration: `${exDuration}`,
                  exerciseCount: `${sets.length}`,
                  tut: 'N/A',
                  calories: `${exCalories} kcal`,
                  completed: true,
                };
              });

              // Fallback for weightLifted if analytics missing
              if (!lastWorkoutAnalytics || !lastWorkoutAnalytics.id) {
                lastWorkoutUpdates.weightLifted = `${Math.round(totalWeight)} kg`;
              }
            }
          }
        }
      }

      // USE NEXT SESSION FOR SUMMARY DATA
      if (nextSession) {
        activePlanSummary = {
          target: nextSession.name || 'Next Workout',
          exerciseCount: nextSession.exercises?.length || 0,
          duration: nextSession.durationMinutes || (nextSession.exercises?.length || 0) * 5,
          calories: nextSession.calories || (nextSession.durationMinutes || 0) * 5,
        };
      } else if (plansData && Array.isArray(plansData)) {
        // Fallback for detecting plan intent if nextSession not provided/found
        const activePlan = plansData.find((p: any) => p.status === 'ACTIVE') || plansData[0];
        if (activePlan) {
          activePlanSummary.target = activePlan.goal || activePlan.name || 'Workout';
        }
      }

      setWorkoutData((prev) => ({
        ...prev,
        workoutSummary:
          activePlanSummary.target !== 'N/A' ? activePlanSummary : prev.workoutSummary,
        lastWorkout: {
          ...prev.lastWorkout,
          ...lastWorkoutUpdates,
        },
        progressStats: {
          ...prev.progressStats,
          caloriesProgress: summaryData.goalProgress
            ? Math.round(summaryData.goalProgress * 100)
            : prev.progressStats.caloriesProgress,
          caloriesTarget: summaryData.caloriesTarget || 300,
        },
        exercisesCompleted:
          completedExercisesList.length > 0 ? completedExercisesList : prev.exercisesCompleted,
        weeklyActivity: {
          days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
          weeklyProgress: weeklyProgress,
          dailyVolumes: weeklyVolumes,
        },
      }));
    }

    loadData();
  }, []);

  useEffect(() => {
    async function searchExercisesAsync() {
      if (!debouncedSearch.trim()) {
        setSearchResults([]);
        return;
      }

      console.log(`[WorkoutScreen] Starting search for: "${debouncedSearch}"`);
      setLoading(true);

      try {
        // 1. Try local search first for speed/offline
        console.log('[WorkoutScreen] Searching local cache...');
        const localResults = await searchExercises(debouncedSearch);

        // Show local results immediately
        if (localResults && localResults.length > 0) {
          console.log(`[WorkoutScreen] Found ${localResults.length} local results`);
          setSearchResults(localResults);
        }

        // 2. Fetch from remote in background
        console.log('[WorkoutScreen] Fetching from backend API...');
        const response = await api.get('/exercises', {
          params: { search: debouncedSearch },
        });

        if (response.data?.success && response.data?.data?.exercises) {
          const remoteResults = response.data.data.exercises;

          // Merge results: Prioritize local, then add remote if not already in local
          const localIds = new Set(localResults.map((r: any) => r.id));
          const uniqueRemote = remoteResults.filter((r: any) => !localIds.has(r.id));

          if (uniqueRemote.length > 0) {
            console.log(`[WorkoutScreen] Merging ${uniqueRemote.length} new remote results`);
            setSearchResults([...localResults, ...uniqueRemote]);
          } else if (localResults.length === 0 && remoteResults.length > 0) {
            setSearchResults(remoteResults);
          }
        }
      } catch (error: any) {
        console.error('[WorkoutScreen] Search failed:', error.message);
        // Local results are already showing, no need to clear them
      } finally {
        setLoading(false);
      }
    }

    searchExercisesAsync();
  }, [debouncedSearch]);

  return (
    <SafeAreaView className={cn('flex-1 bg-background', className)}>
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 120,
          paddingHorizontal: containerPadding,
        }}
        keyboardShouldPersistTaps="handled">
        <View className="flex-1" style={{ gap: sectionGap }}>
          {/* Header */}
          <View className="items-center pt-4">
            <GradientText
              className="text-center font-bold"
              style={{ fontSize: titleSize }}
              colors={isDark ? ['#60A5FA', '#34D399'] : ['#2563EB', '#059669']}>
              Workout
            </GradientText>
          </View>

          {/* Search Bar */}

          <Search
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search for exercises..."
          />

          {isInitialLoading && !searchText ? (
            <View className="gap-6">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-48 w-full rounded-2xl" />
              <View className="flex-row gap-4">
                <Skeleton className="h-40 flex-1 rounded-2xl" />
                <Skeleton className="h-40 flex-1 rounded-2xl" />
              </View>
              <Skeleton className="h-64 w-full rounded-2xl" />
            </View>
          ) : !searchText ? (
            /* Dashboard View */

            <>
              {/* Weekly Plans */}
              <WeeklyActivitySection data={workoutData.weeklyActivity} />

              {/* Workout Summary Card */}
              <View
                className="elevation-10 rounded-lg bg-background shadow-lg shadow-blue-500/50"
                style={{ padding: cardPadding }}>
                <Text className="mb-5 font-semibold text-foreground" style={{ fontSize: bodySize }}>
                  Target: {workoutData.workoutSummary.target}
                </Text>
                {!hasPausedWorkout ? (
                  <View className="mb-6 flex-row items-end justify-around">
                    <View className="items-center gap-3">
                      <GymIcon />
                      <Text className="text-center text-[13px] font-semibold text-foreground">
                        {workoutData.workoutSummary.exerciseCount} exercises
                      </Text>
                    </View>

                    <View className="items-center gap-5">
                      <ClockIcon />
                      <Text className="text-center text-[13px] font-semibold text-foreground">
                        {workoutData.workoutSummary.duration} min
                      </Text>
                    </View>

                    <View className="items-center gap-5">
                      <FireIcon />
                      <Text className="text-center text-[13px] font-semibold text-foreground">
                        {workoutData.workoutSummary.calories} kcal
                      </Text>
                    </View>
                  </View>
                ) : (
                  <>
                    {/* Progress Charts */}
                    <View className="items-center justify-center">
                      <View className="flex-row items-center gap-8">
                        <View className="elevation-10 relative h-[167px] w-[157px] rounded-xl bg-background shadow-lg shadow-blue-500/50">
                          {/* Chart Area */}
                          <View className="absolute left-[27px] top-[22px] h-[98px] w-[98px] items-center justify-center">
                            <CircularProgress
                              size={78}
                              width={8}
                              fill={workoutData.progressStats.caloriesProgress}
                              tintColor="#0070F0"
                              backgroundColor="#F5F5F5"
                              rotation={270}>
                              {(fill: number) => (
                                <Text className="text-center text-[13px] font-bold text-foreground">
                                  {fill}%
                                </Text>
                              )}
                            </CircularProgress>
                          </View>

                          {/* Bottom Stats */}
                          <View className="absolute bottom-[22px] left-0 right-0">
                            <View className="flex-row items-center justify-center">
                              <View className="items-center">
                                <Text className="text-center text-[13px] font-bold text-primary">
                                  {workoutData.progressStats.caloriesTarget}
                                </Text>
                                <Text className="text-center text-[10px] text-muted-foreground">
                                  kcal
                                </Text>
                              </View>

                              <View className="mx-3 items-center">
                                <Text className="text-center text-[13px] font-bold text-foreground">
                                  {workoutData.progressStats.timeMinutes}
                                </Text>
                                <Text className="text-center text-[10px] text-muted-foreground">
                                  min
                                </Text>
                              </View>

                              <View className="items-center">
                                <Text className="text-center text-[13px] font-bold text-foreground">
                                  {workoutData.progressStats.timeHours}
                                </Text>
                                <Text className="text-center text-[10px] text-muted-foreground">
                                  hour
                                </Text>
                              </View>
                            </View>
                          </View>
                        </View>

                        {/* Weight Progress */}
                        <View className="elevation-10 relative h-[167px] w-[157px] rounded-xl bg-background shadow-lg shadow-blue-500/50">
                          {/* Gym Icon */}
                          <View className="absolute left-[53px] top-[32px]">
                            <GymWeightIcon />
                          </View>

                          {/* Weight Stats */}
                          <View className="absolute left-5 top-[86px] mt-4">
                            <Text className="text-center text-[13px] font-bold text-foreground">
                              {workoutData.progressStats.weightLifted} kg
                            </Text>
                            <Text className="mt-5 text-center text-[10px] text-muted-foreground">
                              Remaining : {workoutData.progressStats.weightRemaining}
                            </Text>
                          </View>

                          {/* Progress Bar */}
                          <View className="absolute bottom-8 left-5 right-5">
                            <View className="relative h-[5px] w-[117px] rounded-[39px] bg-muted">
                              <View className="absolute left-0 top-0 h-[5px] w-[61px] rounded-[39px] bg-primary" />
                            </View>
                          </View>
                        </View>
                      </View>
                    </View>
                  </>
                )}

                <TouchableOpacity
                  onPress={() => {
                    router.push('/exercise');
                  }}
                  className="h-[46px] items-center justify-center rounded-[39px] bg-primary">
                  <Text className="text-[17px] font-bold uppercase tracking-wide text-primary-foreground">
                    {hasPausedWorkout ? 'Resume Workout' : 'Start Workout'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Last Workout Complete */}
              <LastWorkoutCard
                title="Last Workout Complete"
                workoutData={workoutData}
                cardPadding={cardPadding}
                isTablet={isTablet}
                visible
              />

              {/* Exercises Completed */}
              {/* <View className="gap-6">
                <View className="flex-row justify-between items-center">
                  <Text
                    className="font-semibold text-foreground"
                    style={{ fontSize: isTablet ? 20 : 18 }}
                  >
                    Exercises completed
                  </Text>

                  <View className="flex-row items-center gap-2">
                    <View className="w-2 h-2 rounded-full bg-primary" />
                    <Text className="text-primary text-[12px] font-medium">
                      {workoutData.exercisesCompleted.filter(ex => ex.completed).length} of {workoutData.exercisesCompleted.length}
                    </Text>
                  </View>
                </View>

                <View className="gap-4">
                  {workoutData.exercisesCompleted.length > 0 ? (
                    workoutData.exercisesCompleted.map((exercise, index) => (
                      <ExerciseCard
                        key={exercise.id}
                        {...exercise}
                        className={cn(
                          "border-l-4",
                          exercise.completed ? "border-l-primary" : "border-l-muted-foreground"
                        )}
                        onPress={() => {
                          console.log('Exercise pressed:', exercise.title);
                        }}
                        onMorePress={() => {
                          setSelectedExercise(exercise);
                          setIsDetailSheetVisible(true);
                        }}
                      />
                    ))
                  ) : (
                    <Text className="text-muted-foreground text-center italic py-4">No exercise was completed</Text>
                  )}
                </View>

                <View className="mt-2 p-4 rounded-lg bg-card border border-border">
                  <Text className=" font-semibold text-[16px] mb-3 text-foreground">Session Summary</Text>

                  <View className="flex-row justify-between">
                    <View className="items-center">
                      <Text className="text-muted-foreground text-[12px] mb-1">Total Time</Text>
                      <Text className=" font-semibold text-foreground">
                        {workoutData.exercisesCompleted.reduce((acc, ex) => acc + parseInt(ex.duration), 0)} sec
                      </Text>
                    </View>

                    <View className="items-center">
                      <Text className="text-muted-foreground text-[12px] mb-1">Total Calories</Text>
                      <Text className="text-orange-500 font-semibold">
                        {workoutData.exercisesCompleted.reduce((acc, ex) => {
                          const calories = parseInt(ex.calories.replace(/[^0-9]/g, ''));
                          return acc + (isNaN(calories) ? 0 : calories);
                        }, 0)} kcal
                      </Text>
                    </View>

                    <View className="items-center">
                      <Text className="text-muted-foreground text-[12px] mb-1">Avg TUT</Text>
                      <Text className="text-primary font-semibold">
                        {Math.round(workoutData.exercisesCompleted.reduce((acc, ex) => {
                          const tut = parseInt(ex.tut.replace('%', ''));
                          return acc + (isNaN(tut) ? 0 : tut);
                        }, 0) / (workoutData.exercisesCompleted.length || 1))}%
                      </Text>
                    </View>
                  </View>
                </View>
              </View> */}
            </>
          ) : (
            /* Search Results View */
            <View className="flex-1 gap-4">
              <Text className="text-lg font-semibold text-foreground">
                Search Results {loading && '...'}
              </Text>

              {loading ? (
                <View className="gap-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="border-border bg-card">
                      <CardContent className="flex-row items-center justify-between p-4">
                        <View className="flex-1 gap-2">
                          <Skeleton className="h-5 w-48" />
                          <Skeleton className="h-4 w-32" />
                        </View>
                        <Skeleton className="ml-4 h-10 w-10 rounded-full" />
                      </CardContent>
                    </Card>
                  ))}
                </View>
              ) : searchResults.length > 0 ? (
                <View className="gap-4">
                  {searchResults.map((result, idx) => (
                    <TouchableOpacity
                      key={result.id || idx}
                      onPress={() => {
                        setSelectedExercise(result);
                        setIsDetailSheetVisible(true);
                      }}
                      activeOpacity={0.7}>
                      <Card className="border-border bg-card">
                        <CardContent className="flex-row items-center justify-between p-4">
                          <View className="flex-1">
                            <Text className="text-base font-semibold text-card-foreground">
                              {result.name}
                            </Text>
                            {result.muscles && result.muscles.length > 0 && (
                              <Text className="mt-1 text-sm text-muted-foreground">
                                {result.muscles
                                  .map((m) => (typeof m === 'string' ? m : m.muscle?.name))
                                  .join(', ')}
                              </Text>
                            )}
                          </View>
                          <View className="ml-4 rounded-full bg-primary/10 p-2">
                            <DumbbellIcon />
                          </View>
                        </CardContent>
                      </Card>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View className="items-center py-8">
                  <Text className="text-muted-foreground">No exercises found.</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <ExerciseDetailSheetV3
        isVisible={isDetailSheetVisible}
        onClose={() => {
          setIsDetailSheetVisible(false);
          setSelectedExercise(null);
        }}
        exercise={selectedExercise}
        showRemove={false}
      />
    </SafeAreaView>
  );
}
