import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Dimensions,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { useColorScheme } from 'nativewind';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cn } from '@/lib/utils';
import { GradientText } from '@/components/ui/GradientText';
import LastWorkoutCard from '@/components/workout/LastWorkoutCard';
import ProfileStat from '@/components/ProfileStat';
import { ContributionGraph } from '@/components/analysis/ContributionGraph';
import MetricsSection from '@/components/MetricsSection';
import BestOfList from '@/components/Bestof';
import {
  analyticsService,
  AnalyticsSummary,
  ChartData,
  HeatmapData,
  ProfileSummary,
} from '@/services/analyticsService';
import { useLocalData } from '@/hooks/useLocalData';
import { router, Stack } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Download, RefreshCcw, RefreshCcwDot, Share2, Play } from 'lucide-react-native';
import ComingSoonModal from '@/components/ui/ComingSoonModal';
import { SimulationOverlay } from '@/components/SimulationOverlay';
import { simulationService, SimulationProgress } from '@/services/simulationService';
import { useSQLiteContext } from 'expo-sqlite';

const { width } = Dimensions.get('window');

// Reusing chart config from analytics
const getChartConfig = (colorScheme: string, metric: string) => {
  const isDark = colorScheme === 'dark';
  let color;
  switch (metric) {
    case 'Weight':
      color = (opacity = 1) => `rgba(76, 175, 80, ${opacity})`;
      break;
    case 'Tonnage':
      color = (opacity = 1) => `rgba(139, 92, 246, ${opacity})`;
      break;
    case 'Calories':
      color = (opacity = 1) => `rgba(249, 115, 22, ${opacity})`;
      break;
    case 'Time':
      color = (opacity = 1) => `rgba(59, 130, 246, ${opacity})`;
      break;
    default:
      color = (opacity = 1) => `rgba(59, 130, 246, ${opacity})`;
  }

  return {
    backgroundGradientFrom: isDark ? '#1A1A1A' : '#FFFFFF',
    backgroundGradientTo: isDark ? '#1A1A1A' : '#FFFFFF',
    color,
    strokeWidth: 2,
    barPercentage: 0.5,
    useShadowColorFromDataset: false,
    labelColor: (opacity = 1) =>
      isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`,
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: isDark ? '#FFFFFF' : '#000000',
    },
  };
};

export default function SummaryScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { width: screenWidth } = useWindowDimensions();
  const isTablet = screenWidth > 768;
  const { getAnalytics, getPlans, getProfile, sync } = useLocalData();
  const db = useSQLiteContext();

  const [loading, setLoading] = useState(true);
  const [profileSummary, setProfileSummary] = useState<ProfileSummary | null>(null);
  const [analyticsSummary, setAnalyticsSummary] = useState<AnalyticsSummary | null>(null);
  const [heatmapData, setHeatmapData] = useState<HeatmapData[]>([]);
  const [trends, setTrends] = useState<ChartData | null>(null);

  // Simulation state
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationProgress, setSimulationProgress] = useState<SimulationProgress>({
    currentDay: 0,
    totalDays: 21,
    status: 'Ready',
    isCompleted: false
  });

  // Default metric filter for the chart
  const [activeMetricFilter, setActiveMetricFilter] = useState('Tonnage');
  const metricFilters = ['Weight', 'Tonnage', 'Calories', 'Time'];

  // Coming Soon modal state
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [comingSoonFeature, setComingSoonFeature] = useState('');

  // Mock workout data structure for LastWorkoutCard until we have a unified type or refined prop
  const [workoutData, setWorkoutData] = useState<any>({
    lastWorkout: {
      streak: 0,
      progress: 0,
      exerciseCompleted: 0,
      duration: '0 min',
      caloriesBurned: '0 kcal',
      weightLifted: '0 kg',
      tutAccuracy: 'N/A',
    },
  });

  useEffect(() => {
    const loadAllData = async () => {
      setLoading(true);
      try {
        // Fetch everything in parallel
        const [pSummary, aSummary, hData, tData, lastWorkout] = await Promise.all([
          analyticsService.getProfileSummary(db).catch((_) => null),
          analyticsService.getSummary('Week', db).catch((_) => null),
          analyticsService.getHeatmapData(180, db).catch((_) => []),
          analyticsService.getTrends(activeMetricFilter, 'Week', db).catch((_) => null),
          analyticsService.getLastWorkout(db).catch((_) => null),
        ]);

        if (pSummary) setProfileSummary(pSummary);
        if (aSummary) setAnalyticsSummary(aSummary);
        if (hData) setHeatmapData(hData);
        if (tData) setTrends(tData);

        // Update workout data with real "Last Workout" details
        if (lastWorkout) {
          setWorkoutData({
            lastWorkout: {
              streak: pSummary?.stats.currentStreak || 0,
              progress: aSummary?.progressPercent || 0,
              exerciseCompleted: lastWorkout.exercisesCompleted,
              duration: `${lastWorkout.duration} min`,
              caloriesBurned: `${lastWorkout.caloriesBurned} kcal`,
              weightLifted: `${lastWorkout.weightLifted} kg`,
              tutAccuracy: '85%', // Default for now
            },
          });
        } else if (aSummary && pSummary) {
          // Fallback to summary-derived data if no specific session found
          setWorkoutData({
            lastWorkout: {
              streak: pSummary.stats.currentStreak || 0,
              progress: aSummary.progressPercent || 0,
              exerciseCompleted: 0,
              duration: `${Math.round(aSummary.totalDuration / (aSummary.totalWorkouts || 1))} min`,
              caloriesBurned: `${Math.round(aSummary.caloriesBurned / (aSummary.totalWorkouts || 1))} kcal`,
              weightLifted: `${Math.round(aSummary.totalTonnage)} kg`,
              tutAccuracy: 'N/A',
            },
          });
        }
      } catch (error) {
        console.error('Failed to load summary data', error);
      } finally {
        setLoading(false);
      }
    };

    loadAllData();
  }, [activeMetricFilter]);

  const handleRunSimulation = async () => {
    setIsSimulating(true);
    try {
      await simulationService.simulateThreeWeeks(db, (progress) => {
        setSimulationProgress(progress);
        if (progress.isCompleted) {
          // Final reload once everything is done
          loadAllDataSilently();
        }
      });
    } catch (error) {
      console.error('Simulation failed:', error);
    } finally {
      // Always do a final reload so UI reflects the latest state
      await loadAllDataSilently();
      setIsSimulating(false);
    }
  };

  const loadAllDataSilently = async () => {
    try {
      const [pSummary, aSummary, hData, tData, lastWorkout] = await Promise.all([
        analyticsService.getProfileSummary(db).catch((_) => null),
        analyticsService.getSummary('Week', db).catch((_) => null),
        analyticsService.getHeatmapData(180, db).catch((_) => []),
        analyticsService.getTrends(activeMetricFilter, 'Week', db).catch((_) => null),
        analyticsService.getLastWorkout(db).catch((_) => null),
      ]);
      if (pSummary) setProfileSummary(pSummary);
      if (aSummary) setAnalyticsSummary(aSummary);
      if (hData) setHeatmapData(hData);
      if (tData) setTrends(tData);
      if (lastWorkout) {
        setWorkoutData({
          lastWorkout: {
            streak: pSummary?.stats.currentStreak || 0,
            progress: aSummary?.progressPercent || 0,
            exerciseCompleted: lastWorkout.exercisesCompleted,
            duration: `${lastWorkout.duration} min`,
            caloriesBurned: `${lastWorkout.caloriesBurned} kcal`,
            weightLifted: `${lastWorkout.weightLifted} kg`,
            tutAccuracy: '85%',
          },
        });
      }
    } catch (e) { }
  };

  const getChartData = (): ChartData => {
    if (trends && trends.labels && trends.labels.length > 0 && trends.datasets && trends.datasets[0]?.data) {
      // Sanitize data points and handle react-native-chart-kit edge cases (Infinity/NaN)
      const sanitizedData: number[] = (trends.datasets[0].data || []).map((v: number) => isFinite(v) ? v : 0);

      const labels = [...trends.labels];
      const data = sanitizedData;

      // Ensure at least 2 data points for react-native-chart-kit to avoid SVG path errors
      if (data.length === 0) {
        return {
          labels: ['No Data'],
          datasets: [{ data: [0, 0] }],
        };
      }

      if (data.length === 1) {
        return {
          labels: ['', labels[0]],
          datasets: [{ data: [0, data[0]] }],
        };
      }
      return {
        ...trends,
        datasets: [{ ...trends.datasets[0], data }]
      };
    }
    return {
      labels: ['No Data', ''],
      datasets: [{ data: [0, 0] }],
    };
  };

  const containerPadding = isTablet ? 'px-12' : 'px-5';

  return (
    <SafeAreaView className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}>
        <View className={cn('space-y-8 pb-8 pt-6', containerPadding)}>
          {/* Header */}
          <View className="items-center">
            <GradientText
              className="text-center text-3xl font-bold"
              colors={isDark ? ['#60A5FA', '#34D399'] : ['#2563EB', '#059669']}>
              Summary
            </GradientText>
            <Text className="mt-1 text-muted-foreground">Your fitness journey at a glance</Text>
          </View>

          {loading && !profileSummary ? (
            <ActivityIndicator size="large" color="#3B82F6" className="mt-10" />
          ) : (
            <>
              {/* 1. Last Workout Card */}
              <LastWorkoutCard
                title="Last Workout"
                workoutData={workoutData}
                cardPadding={20}
                isTablet={isTablet}
                visible={false}
              />

              <Button
                onPress={() => {
                  router.push('/history');
                }}
                className="w-[80%] flex-row items-start gap-2 self-center rounded-2xl bg-primary shadow-lg shadow-blue-500/50">
                <RefreshCcwDot size={24} color="white" strokeWidth={3} />
                <Text className="font-bold text-primary-foreground">View Workout History</Text>
              </Button>

              <Button
                onPress={handleRunSimulation}
                className="w-[80%] flex-row items-center justify-center gap-2 self-center rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-500/50 py-4">
                <Play size={24} color="white" fill="white" />
                <Text className="font-bold text-white uppercase tracking-widest text-lg">Run 3-Week Simulation</Text>
              </Button>

              {/* 2. Profile Stats */}
              <View>
                <Text className="mb-4 text-xl font-bold text-foreground">Current Status</Text>
                <ProfileStat
                  bmi={profileSummary?.stats.bmi ?? 0}
                  bmiStatus={profileSummary?.stats.bmiStatus ?? 'N/A'}
                  goalWeight={profileSummary?.stats.goalWeight ?? 0}
                  currentStreak={profileSummary?.stats.currentStreak ?? 0}
                />
              </View>

              {/* 3. Heatmap */}
              <View>
                <ContributionGraph
                  data={heatmapData}
                  title="Consistency"
                  className="rounded-2xl border border-border bg-card p-4"
                />
              </View>

              {/* 4. Metrics Section */}
              <View>
                <Text className="mb-4 text-xl font-bold text-foreground">Performance Trends</Text>
                <MetricsSection
                  getChartData={getChartData}
                  getChartConfig={getChartConfig}
                  activeMetricFilter={activeMetricFilter}
                  setActiveMetricFilter={(filter) => setActiveMetricFilter(filter as any)}
                  metricFilters={metricFilters}
                />
              </View>

              {/* 5. Best Of */}
              <BestOfList
                bestOf={profileSummary?.bestOf || []}
                isTablet={isTablet}
                title="Personal Records"
              />
              <Button
                onPress={() => {
                  setComingSoonFeature('Personal Records');
                  setShowComingSoon(true);
                }}
                className="w-[80%] flex-row items-start gap-2 self-center rounded-2xl bg-primary shadow-lg shadow-blue-500/50">
                <Share2 size={24} color="white" strokeWidth={3} />
                <Text className="font-bold text-primary-foreground">View Personal Records</Text>
              </Button>
              <Button
                onPress={() => {
                  setComingSoonFeature('Data Export');
                  setShowComingSoon(true);
                }}
                className="w-[80%] flex-row items-start gap-2 self-center rounded-2xl bg-primary shadow-lg shadow-blue-500/50">
                <Download size={24} color="white" strokeWidth={3} />
                <Text className="font-bold text-primary-foreground">Export Workout Data</Text>
              </Button>
              <Button
                onPress={async () => {
                  setLoading(true);
                  try {
                    await sync();
                    // Reload data after sync
                    const [pSummary, aSummary, hData, tData, lastWorkout] = await Promise.all([
                      analyticsService.getProfileSummary(db),
                      analyticsService.getSummary('Week', db),
                      analyticsService.getHeatmapData(180, db),
                      analyticsService.getTrends(activeMetricFilter, 'Week', db),
                      analyticsService.getLastWorkout(db),
                    ]);
                    if (pSummary) setProfileSummary(pSummary);
                    if (aSummary) setAnalyticsSummary(aSummary);
                    if (hData) setHeatmapData(hData);
                    if (tData) setTrends(tData);
                    if (lastWorkout) {
                      setWorkoutData({
                        lastWorkout: {
                          streak: pSummary?.stats.currentStreak || 0,
                          progress: aSummary?.progressPercent || 0,
                          exerciseCompleted: lastWorkout.exercisesCompleted,
                          duration: `${lastWorkout.duration} min`,
                          caloriesBurned: `${lastWorkout.caloriesBurned} kcal`,
                          weightLifted: `${lastWorkout.weightLifted} kg`,
                          tutAccuracy: '85%',
                        },
                      });
                    }
                  } catch (e) {
                    console.error('Manual refresh failed', e);
                  } finally {
                    setLoading(false);
                  }
                }}
                className="w-[80%] flex-row items-start gap-2 self-center rounded-2xl bg-primary shadow-lg shadow-blue-500/50">
                <RefreshCcw size={24} color="white" strokeWidth={3} />
                <Text className="font-bold text-primary-foreground">Refresh Analytics</Text>
              </Button>
            </>
          )}
        </View>
      </ScrollView>

      {/* Coming Soon Modal */}
      <ComingSoonModal
        visible={showComingSoon}
        onClose={() => setShowComingSoon(false)}
        featureName={comingSoonFeature}
      />

      <SimulationOverlay
        visible={isSimulating}
        progress={simulationProgress}
        onClose={() => setIsSimulating(false)}
      />
    </SafeAreaView>
  );
}
