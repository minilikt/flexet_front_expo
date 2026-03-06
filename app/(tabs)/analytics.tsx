import React, { useState, useMemo, useEffect } from 'react';
import { View, ScrollView, Dimensions, Pressable, ActivityIndicator } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useColorScheme } from 'nativewind';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import RadarChart from '@/components/RadarChart';
import { BodyParameterChart } from '../../components/BodyParameter';
import { MetricCard } from '../../components/analysis/Metric.card';
import { MiniChart } from '../../components/analysis/minichart';
import { ClockIcon, Target } from 'lucide-react-native';
import TimeFilterButton from '../../components/analysis/timeFilter.button';
import { FireIcon } from '../../components/icons';
import { ChartData } from '@/services/analyticsService';
import { useAnalytics } from '@/hooks/useAnalytics';
import { ContributionGraph } from '../../components/analysis/ContributionGraph';
import { GradientText } from '../../components/ui/GradientText';
import MetricsSection from '@/components/MetricsSection';
import TodayActivitySection from '@/components/Home/TodayActivitySection';
import { mapHomeData } from '@/utils/homeDataMapper';
import { useAuth } from '@/context/auth';

interface AnalyticsProps {
  className?: string;
}

type TimeFilter = 'Week' | 'Month' | 'Year' | 'All';
type MetricFilter = 'Weight' | 'Calories' | 'Time';

const timeFilters: TimeFilter[] = ['Week', 'Month', 'Year', 'All'];
const metricFilters: MetricFilter[] = ['Weight', 'Calories', 'Time'];

const getChartConfig = (colorScheme: string, metric: string) => {
  const isDark = colorScheme === 'dark';
  let color;
  switch (metric) {
    case 'Weight':
      color = (opacity = 1) => `rgba(76, 175, 80, ${opacity})`;
      break;
    case 'Calories':
      color = (opacity = 1) => `rgba(255, 152, 0, ${opacity})`;
      break;
    case 'Time':
      color = (opacity = 1) => `rgba(33, 150, 243, ${opacity})`;
      break;
    default:
      color = (opacity = 1) => `rgba(33, 150, 243, ${opacity})`;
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

export default function Analytics({ className }: AnalyticsProps) {
  const { user: authUser } = useAuth();
  const { colorScheme } = useColorScheme();
  const {
    getLocalSummary,
    getLocalDistribution,
    getLocalTrends,
    getLocalHeatmap,
    fetchRemoteData,
  } = useAnalytics();

  const isDark = colorScheme === 'dark';
  const [activeTimeFilter, setActiveTimeFilter] = useState<TimeFilter>('Week');
  const [activeMetricFilter, setActiveMetricFilter] = useState<MetricFilter>('Calories');
  const [selectedDataPoint, setSelectedDataPoint] = useState<string | null>(null);

  const [summary, setSummary] = useState<any>(null);
  const [todayData, setTodayData] = useState<any>(null);
  const [trends, setTrends] = useState<any>(null);
  const [distribution, setDistribution] = useState<{ [key: string]: number }>({});
  const [heatmapData, setHeatmapData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const loadAllData = async () => {
      setLoading(true);
      try {
        // 1. Try Local First through hook
        const [localSum, localDist, localTrends, localHeatmap, localTodaySum] = await Promise.all([
          getLocalSummary(activeTimeFilter),
          getLocalDistribution(activeTimeFilter),
          getLocalTrends(activeMetricFilter, activeTimeFilter),
          getLocalHeatmap(180),
          getLocalSummary('Day'),
        ]);

        if (localSum) setSummary(localSum);
        if (localDist) setDistribution(localDist);
        if (localTrends) setTrends(localTrends);
        if (localHeatmap) setHeatmapData(localHeatmap);
        if (localTodaySum) {
          setTodayData(mapHomeData(localTodaySum, { user: authUser }));
        }

        if (localSum || localDist || localTrends) {
          setLoading(false);
        }

        // 2. Background Sync through hook
        setIsSyncing(true);
        const remoteResult = await fetchRemoteData(activeTimeFilter, activeMetricFilter);

        setSummary(remoteResult.summary);
        setDistribution(remoteResult.distribution);
        setTrends(remoteResult.trends);
        setHeatmapData(remoteResult.heatmap);

        // Refresh today's summary through hook
        const freshTodaySum = await getLocalSummary('Day');
        if (freshTodaySum) {
          setTodayData(mapHomeData(freshTodaySum, { user: authUser }));
        }
      } catch (err) {
        console.error('Failed to load analytics data:', err);
      } finally {
        setLoading(false);
        setIsSyncing(false);
      }
    };

    loadAllData();
  }, [activeTimeFilter, activeMetricFilter, authUser?.id]);

  const radarChartData = useMemo(() => {
    const values = Object.values(distribution);
    const total = values.reduce((acc, v) => acc + v, 0);
    if (total === 0 || isNaN(total)) return [];

    return Object.entries(distribution)
      .map(([name, value]) => {
        const percentage = total > 0 ? (value / total) * 100 : 0;
        return {
          key: name,
          value: isFinite(percentage) ? Math.round(percentage) : 0,
        };
      });
  }, [distribution]);

  const getChartData = (): ChartData => {
    if (trends && trends.labels && trends.labels.length > 0 && trends.datasets && trends.datasets[0]?.data) {
      // Sanitize data points
      const sanitizedData: number[] = (trends.datasets[0].data || []).map((v: number) => isFinite(v) ? v : 0);

      const labels = [...trends.labels];
      const data = sanitizedData;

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

  const getMiniChartData = (metric: string) => {
    let data: number[] = [20, 45, 28, 80, 43];
    if (trends && trends.datasets?.[0]?.data && activeMetricFilter === metric) {
      data = trends.datasets[0].data.slice(-5);
    }

    // Sanitize data points
    const sanitizedData = data.map((v: number) => isFinite(v) ? v : 0);

    // Ensure at least 2 data points for react-native-chart-kit
    if (sanitizedData.length === 0) return [0, 0];
    if (sanitizedData.length === 1) return [0, sanitizedData[0]];
    return sanitizedData;
  };

  const getDateRangeText = () => {
    const now = new Date();
    switch (activeTimeFilter) {
      case 'Week':
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - 6);
        return `${formatDate(weekStart)} - ${formatDate(now)}`;
      case 'Month':
        return `${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()}`;
      case 'Year':
        return `${now.getFullYear()}`;
      default:
        return 'All Time';
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleTimeFilterChange = (filter: TimeFilter) => {
    setActiveTimeFilter(filter);
    setSelectedDataPoint(null);
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 20 }}>
      <View className="space-y-6 px-5 pb-8 pt-14">
        {/* Header */}
        <View className="items-center space-y-4">
          <View className="flex-row items-center gap-2">
            <GradientText
              className="text-center text-3xl font-bold"
              colors={isDark ? ['#60A5FA', '#34D399'] : ['#2563EB', '#059669']}>
              Analytics
            </GradientText>
          </View>

          <View className="w-full flex-row items-center justify-between">
            <Text className="text-xl font-bold text-foreground">{activeTimeFilter} Summary</Text>
            <Text className="text-xs text-muted-foreground">{getDateRangeText()}</Text>
          </View>
        </View>

        {/* Body Analytics Card */}
        <Card className="rounded-2xl border border-border bg-card p-8">
          <CardContent className="p-0">
            <View className="mb-8 flex-row space-x-1 rounded-2xl border border-border bg-muted/30 p-1">
              {timeFilters.map((filter) => (
                <TimeFilterButton
                  key={filter}
                  title={filter}
                  isActive={activeTimeFilter === filter}
                  onPress={() => handleTimeFilterChange(filter)}
                  isDark={isDark}
                />
              ))}
            </View>

            <View className="mb-4 flex-1 h-80 min-h-[320px] justify-center items-center w-full">
              {loading ? (
                <ActivityIndicator size="large" color="#3B82F6" />
              ) : (
                <View className="w-full h-full flex-1 items-center justify-center">
                  <RadarChart
                    data={radarChartData}
                    maxValue={30}
                    levels={6}
                    strokeColor={isDark ? '#59a6ff' : '#1976D2'}
                    gridColor={isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)'}
                    fillColor={isDark ? 'rgba(59,147,255,0.4)' : 'rgba(33,150,243,0.3)'}
                    labelColor={isDark ? '#dfeeff' : '#1565C0'}
                    labelFontSize={12}
                    backgroundColor="transparent"
                    animate
                    animationDuration={600}
                    style={{ flex: 1, width: '100%' }}
                    onDataPointPress={setSelectedDataPoint}
                  />
                </View>
              )}
            </View>

            {selectedDataPoint && (
              <View className="mb-4 rounded-lg bg-primary/10 p-3">
                <Text className="text-center text-sm text-primary">
                  {selectedDataPoint}:{' '}
                  {radarChartData.find((d) => d.key === selectedDataPoint)?.value}% of workouts
                </Text>
              </View>
            )}
          </CardContent>
        </Card>

        {/* Heatmap Section */}
        <Card className="rounded-2xl border border-border bg-card p-1">
          <CardContent className="p-0">
            <ContributionGraph
              data={heatmapData}
              numWeeks={12}
              isRTL={true}
              className="border-0 bg-transparent"
            />
          </CardContent>
        </Card>
        {/* Metrics Section */}
        <MetricsSection
          getChartData={getChartData}
          getChartConfig={getChartConfig}
          activeMetricFilter={activeMetricFilter}
          setActiveMetricFilter={(filter: string) => setActiveMetricFilter(filter as MetricFilter)}
          metricFilters={metricFilters}
        />

        {/* <BodyParameterChart /> */}

        <Card className="rounded-2xl border border-border bg-card p-4">
          <CardContent className="space-y-6 p-0">
            <View className="items-center">
              <Text className="text-lg font-bold text-foreground">Total Activity</Text>
              <Text className="text-xs text-muted-foreground">
                {activeTimeFilter === 'Week'
                  ? '7 Days'
                  : activeTimeFilter === 'Month'
                    ? '4 Weeks'
                    : activeTimeFilter === 'Year'
                      ? '12 Months'
                      : 'All Time'}
              </Text>
            </View>

            <View className="gap-4">
              <View className="flex-row gap-4">
                <MetricCard
                  title="Calories"
                  value={summary?.caloriesBurned != null ? summary.caloriesBurned.toLocaleString() : '0'}
                  icon={<FireIcon />}
                  chart={<MiniChart data={getMiniChartData('Calories')} isDark={isDark} />}
                />
                <MetricCard
                  title="Active Hours"
                  value={summary?.totalDuration != null ? summary.totalDuration.toString() : '0'}
                  icon={<ClockIcon className="text-foreground" />}
                  chart={<MiniChart data={getMiniChartData('Active Hours')} isDark={isDark} />}
                />
              </View>

              <View className="flex-row gap-4">
                <MetricCard
                  title="Workout"
                  value={summary?.totalWorkouts != null ? summary.totalWorkouts.toString() : '0'}
                  icon={<FireIcon />}
                  chart={<MiniChart data={getMiniChartData('Workout')} isDark={isDark} />}
                />
                <MetricCard
                  title="Goal Progress"
                  value={summary?.progressPercent != null ? `${summary.progressPercent}%` : '0%'}
                  icon={<Target className="text-foreground" />}
                  chart={<MiniChart data={getMiniChartData('Goal Progress')} isDark={isDark} />}
                />
              </View>
            </View>
          </CardContent>
        </Card>
        {/* {todayData && <TodayActivitySection data={todayData.todayActivity} />} */}
      </View>
    </ScrollView>
  );
}
