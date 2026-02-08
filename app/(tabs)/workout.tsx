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
import { BarbellIcon, ClockIcon, DumbbellIcon, FireIcon, GymIcon, GymWeightIcon, TreadmillIcon } from '@/components/icons';
import DayButton from '@/components/buttons/Day.button';
import { ExerciseCard, ExerciseCardData } from '@/components/workout/exercise.cards';
import { router } from 'expo-router';
import { Progress } from '@/components/ui/progress';
import { Search } from '@/components/search';
import api from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { Card, CardContent } from '@/components/ui/card';
import { ExerciseDetailSheetV2 } from '@/components/workout/ExerciseDetailSheetV2';
import { useLocalData } from '@/hooks/useLocalData';
import { Skeleton } from '@/components/ui/skeleton';
import WeeklyActivitySection from '@/components/Home/WeeklyActivitySection';
import { analyticsService } from '@/services/analyticsService';
import { GradientText } from '@/components/ui/GradientText';
import { useColorScheme } from 'nativewind';
import LastWorkoutCard from '@/components/workout/LastWorkoutCard';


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
    activityStates: ('active' | 'scheduled' | 'none')[];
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
    activityStates: ['none', 'none', 'none', 'none', 'none', 'none', 'none'],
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
  const { getProfile, getPlans, getAnalytics, sync, searchExercises } = useLocalData();
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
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
    async function loadData() {
      try {
        const [localSummary, localPlans, localProfile, localTrends] = await Promise.all([
          getAnalytics('summary_Week'),
          getPlans(),
          getProfile(),
          analyticsService.getTrends('Workout', 'Week').catch(() => null)
        ]);

        // Prioritize local data if anything is found
        if (localSummary || (localPlans && localPlans.length > 0)) {
          console.log('[WorkoutScreen] Loading from local cache');
          processData(localSummary || {}, localPlans || [], localProfile, localTrends);
          setIsInitialLoading(false);
        }

        // 2. Background Sync
        await sync();

        // 3. Refresh with Latest
        const [remoteSummary, remotePlans, remoteProfile, remoteTrends] = await Promise.all([
          getAnalytics('summary_Week'),
          getPlans(),
          getProfile(),
          analyticsService.getTrends('Workout', 'Week').catch(() => null)
        ]);

        if (remoteSummary || remotePlans) {
          console.log('[WorkoutScreen] refreshing with latest sync data');
          processData(remoteSummary || localSummary || {}, remotePlans || localPlans || [], remoteProfile || localProfile, remoteTrends || localTrends);
        }
      } catch (error) {
        console.error('Failed to fetch workout data:', error);
      } finally {
        setIsInitialLoading(false);
      }
    }


    function processData(summaryData: any, plansData: any, userData: any, trendsData: any) {
      summaryData = summaryData || {};
      plansData = plansData || [];
      const user = userData || {};

      // Calculate weekly progress states (M-S)
      const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const workoutDays = user.workoutDays || [];
      const workoutCounts = trendsData?.datasets?.[0]?.data || [0, 0, 0, 0, 0, 0, 0];

      const weeklyProgress = dayNames.map((name, index) => {
        if (workoutCounts[index] > 0) return 'active' as const;
        if (workoutDays.includes(name)) return 'scheduled' as const;
        return 'none' as const;
      });

      let lastWorkoutUpdates = {
        streak: summaryData.streak || 0,
        progress: summaryData.goalProgress ? Math.round(summaryData.goalProgress * 100) : 0,
        exerciseCompleted: 0,
        duration: '0 min',
        caloriesBurned: '0 kcal',
        weightLifted: '0 kg',
        tutAccuracy: 'N/A'
      };

      let completedExercisesList: ExerciseCardData[] = [];
      let activePlanSummary = {
        target: 'N/A',
        exerciseCount: 0,
        duration: 0,
        calories: 0
      };

      if (plansData && Array.isArray(plansData)) {
        // Find active plan
        const activePlan = plansData.find((p: any) => p.status === 'ACTIVE') || plansData[0];

        if (activePlan) {
          activePlanSummary = {
            target: activePlan.goal || 'Workout',
            exerciseCount: 0,
            duration: 0,
            calories: 0
          };

          // Try to find the next session or first session
          const allSessions = activePlan.sessions || [];
          const nextSession = allSessions.find((s: any) => !s.isCompleted) || allSessions[0];

          if (nextSession) {
            const exercises = nextSession.exercises || [];
            activePlanSummary.exerciseCount = exercises.length;
            activePlanSummary.duration = nextSession.durationMinutes || (exercises.length * 5); // Fallback
            activePlanSummary.calories = nextSession.calories || (activePlanSummary.duration * 5);
          }

          const completedSessions = allSessions.filter((s: any) => s.completedAt || s.isCompleted);
          const lastSession = completedSessions.length > 0
            ? completedSessions[completedSessions.length - 1]
            : null;

          if (lastSession) {
            const duration = lastSession.durationMinutes || 0;
            let totalWeight = 0;
            let exerciseCount = 0;

            if (lastSession.exercises && Array.isArray(lastSession.exercises)) {
              exerciseCount = lastSession.exercises.length;

              completedExercisesList = lastSession.exercises.map((ex: any, idx: number) => {
                const sets = ex.sets || [];
                const setWeight = sets.reduce((sum: number, s: any) => sum + ((s.weight || 0) * (s.reps || 0)), 0);
                totalWeight += setWeight;

                const exDuration = Math.round(duration * 60 / (exerciseCount || 1));
                const exCalories = Math.round((lastSession.calories || duration * 5) / (exerciseCount || 1));

                return {
                  id: ex.workoutExerciseId || `ex-${idx}`,
                  title: ex.exercise?.name || `Exercise ${idx + 1}`,
                  day: new Date(lastSession.completedAt || Date.now()).toLocaleDateString('en-US', { weekday: 'long' }),
                  duration: `${exDuration}`,
                  exerciseCount: `${sets.length}`,
                  tut: 'N/A',
                  calories: `${exCalories} kcal`,
                  completed: true
                };
              });
            }

            const calories = lastSession.calories || (duration * 5);

            lastWorkoutUpdates = {
              ...lastWorkoutUpdates,
              exerciseCompleted: exerciseCount,
              duration: `${duration} min`,
              caloriesBurned: `${Math.round(calories)} kcal`,
              weightLifted: `${Math.round(totalWeight)} kg`,
            };
          }
        }
      }

      setWorkoutData(prev => ({
        ...prev,
        workoutSummary: activePlanSummary.target !== 'N/A' ? activePlanSummary : prev.workoutSummary,
        lastWorkout: {
          ...prev.lastWorkout,
          ...lastWorkoutUpdates
        },
        progressStats: {
          ...prev.progressStats,
          caloriesProgress: summaryData.goalProgress ? Math.round(summaryData.goalProgress * 100) : prev.progressStats.caloriesProgress,
          caloriesTarget: summaryData.caloriesTarget || 300,
        },
        exercisesCompleted: completedExercisesList.length > 0 ? completedExercisesList : prev.exercisesCompleted,
        weeklyActivity: {
          days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
          activityStates: weeklyProgress,
        }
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

      setLoading(true);
      try {
        // 1. Try local search first for speed/offline
        const localResults = await searchExercises(debouncedSearch);
        if (localResults && localResults.length > 0) {
          setSearchResults(localResults);
        }

        // 2. Fetch from remote
        const response = await api.get('/exercises', {
          params: { search: debouncedSearch }
        });

        if (response.data?.success && response.data?.data?.exercises) {
          setSearchResults(response.data.data.exercises);
        }
      } catch (error) {
        console.error('Search failed:', error);
        // If remote fails, localResults (if any) are already set
      } finally {
        setLoading(false);
      }
    }

    searchExercisesAsync();
  }, [debouncedSearch]);


  return (
    <SafeAreaView className={cn("flex-1 bg-background", className)}>
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 120,
          paddingHorizontal: containerPadding
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-1" style={{ gap: sectionGap }}>
          {/* Header */}
          <View className="items-center pt-4">
            <GradientText
              className="font-bold text-center"
              style={{ fontSize: titleSize }}
              colors={isDark ? ['#60A5FA', '#34D399'] : ['#2563EB', '#059669']}
            >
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
              <Skeleton className="w-full h-24 rounded-2xl" />
              <Skeleton className="w-full h-48 rounded-2xl" />
              <View className="flex-row gap-4">
                <Skeleton className="flex-1 h-40 rounded-2xl" />
                <Skeleton className="flex-1 h-40 rounded-2xl" />
              </View>
              <Skeleton className="w-full h-64 rounded-2xl" />
            </View>
          ) : !searchText ? (
            /* Dashboard View */

            <>
              {/* Weekly Plans */}
              <WeeklyActivitySection data={workoutData.weeklyActivity} />


              {/* Workout Summary Card */}
              <View
                className="rounded-lg bg-background shadow-lg shadow-blue-500/50 elevation-10"
                style={{ padding: cardPadding }}
              >
                <Text
                  className="font-semibold mb-5 text-foreground"
                  style={{ fontSize: bodySize }}
                >
                  Target: {workoutData.workoutSummary.target}
                </Text>

                <View className="flex-row items-end justify-around mb-6">
                  <View className="items-center gap-3">
                    <GymIcon />
                    <Text className="text-[13px] font-semibold text-center text-foreground">
                      {workoutData.workoutSummary.exerciseCount} exercises
                    </Text>
                  </View>

                  <View className="items-center gap-5">
                    <ClockIcon />
                    <Text className="text-[13px] font-semibold text-center text-foreground">
                      {workoutData.workoutSummary.duration} min
                    </Text>
                  </View>

                  <View className="items-center gap-5">
                    <FireIcon />
                    <Text className="text-[13px] font-semibold text-center text-foreground">
                      {workoutData.workoutSummary.calories} kcal
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => { router.push('/exercise'); }}
                  className="h-[46px] rounded-[39px] bg-primary items-center justify-center"
                >
                  <Text className="text-primary-foreground text-[17px] font-bold uppercase tracking-wide">
                    Start Workout
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Progress Charts */}
              <View className="items-center justify-center">

                <View className="flex-row items-center gap-8" >
                  <View
                    className="w-[157px] h-[167px] relative shadow-lg shadow-blue-500/50 elevation-10 bg-background rounded-xl"
                  >
                    {/* Chart Area */}
                    <View className="absolute left-[27px] top-[22px] w-[98px] h-[98px] items-center justify-center">
                      <CircularProgress
                        size={78}
                        width={8}
                        fill={workoutData.progressStats.caloriesProgress}
                        tintColor="#0070F0"
                        backgroundColor="#F5F5F5"
                        rotation={270}
                      >
                        {(fill: number) => (
                          <Text className="text-[13px] font-bold text-center text-foreground">
                            {fill}%
                          </Text>
                        )}
                      </CircularProgress>
                    </View>

                    {/* Bottom Stats */}
                    <View className="absolute bottom-[22px] left-0 right-0">
                      <View className="flex-row items-center justify-center">
                        <View className="items-center">
                          <Text className="text-primary text-[13px] font-bold text-center">
                            {workoutData.progressStats.caloriesTarget}
                          </Text>
                          <Text className="text-muted-foreground text-[10px] text-center">kcal</Text>
                        </View>

                        <View className="items-center mx-3">
                          <Text className="text-[13px] font-bold text-center text-foreground">
                            {workoutData.progressStats.timeMinutes}
                          </Text>
                          <Text className="text-muted-foreground text-[10px] text-center">min</Text>
                        </View>

                        <View className="items-center">
                          <Text className="text-[13px] font-bold text-center text-foreground">
                            {workoutData.progressStats.timeHours}
                          </Text>
                          <Text className="text-muted-foreground text-[10px] text-center">hour</Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Weight Progress */}
                  <View
                    className="w-[157px] h-[167px] relative shadow-lg shadow-blue-500/50 elevation-10 bg-background rounded-xl"
                  >
                    {/* Gym Icon */}
                    <View className="absolute left-[53px] top-[32px]">
                      <GymWeightIcon />
                    </View>

                    {/* Weight Stats */}
                    <View className="absolute left-5 mt-4 top-[86px]">
                      <Text className="text-[13px] font-bold text-center text-foreground">
                        {workoutData.progressStats.weightLifted} kg
                      </Text>
                      <Text className="text-muted-foreground text-[10px] mt-5 text-center">
                        Remaining : {workoutData.progressStats.weightRemaining}
                      </Text>
                    </View>

                    {/* Progress Bar */}
                    <View className="absolute bottom-8 left-5 right-5">
                      <View className="w-[117px] h-[5px] rounded-[39px] bg-muted relative">
                        <View className="w-[61px] h-[5px] rounded-[39px] bg-primary absolute left-0 top-0" />
                      </View>
                    </View>
                  </View>
                </View>
              </View>

              {/* Last Workout Complete */}
              <LastWorkoutCard
                title="Last Workout Complete"
                workoutData={workoutData}
                cardPadding={cardPadding}
                isTablet={isTablet}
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
                Search Results {loading && "..."}
              </Text>

              {loading ? (
                <View className="gap-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="bg-card border-border">
                      <CardContent className="p-4 flex-row justify-between items-center">
                        <View className="flex-1 gap-2">
                          <Skeleton className="w-48 h-5" />
                          <Skeleton className="w-32 h-4" />
                        </View>
                        <Skeleton className="w-10 h-10 rounded-full ml-4" />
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
                      activeOpacity={0.7}
                    >
                      <Card className="bg-card border-border">
                        <CardContent className="p-4 flex-row justify-between items-center">
                          <View className="flex-1">
                            <Text className="text-card-foreground font-semibold text-base">{result.name}</Text>
                            {result.muscles && result.muscles.length > 0 && (
                              <Text className="text-muted-foreground text-sm mt-1">
                                {result.muscles.map(m => (typeof m === 'string' ? m : m.muscle?.name)).join(', ')}
                              </Text>
                            )}
                          </View>
                          <View className="bg-primary/10 rounded-full p-2 ml-4">
                            <DumbbellIcon />
                          </View>
                        </CardContent>
                      </Card>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View className="py-8 items-center">
                  <Text className="text-muted-foreground">No exercises found.</Text>
                </View>
              )}
            </View>
          )}

        </View>
      </ScrollView>

      <ExerciseDetailSheetV2
        isVisible={isDetailSheetVisible}
        onClose={() => {
          setIsDetailSheetVisible(false);
          setSelectedExercise(null);
        }}
        exercise={selectedExercise}
      />
    </SafeAreaView>
  );
}
