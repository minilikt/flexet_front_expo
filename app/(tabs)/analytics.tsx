import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  ScrollView,
  Dimensions,
  Pressable,
  ActivityIndicator,
} from 'react-native';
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
import { analyticsService, AnalyticsSummary, ChartData } from '@/services/analyticsService';
import { useLocalData } from '@/hooks/useLocalData';

const { width: screenWidth } = Dimensions.get('window');

interface AnalyticsProps {
  className?: string;
}

type TimeFilter = 'Week' | 'Month' | 'Year' | 'All';
type MetricFilter = 'Weight' | 'Calories' | 'Time';



const getChartConfig = (colorScheme: 'light' | 'dark' | 'none', metric: string) => {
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
    labelColor: (opacity = 1) => isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`,
    propsForDots: {
      r: "4",
      strokeWidth: "2",
      stroke: isDark ? "#FFFFFF" : "#000000"
    }
  };
};

export default function Analytics({ className }: AnalyticsProps) {
  const { colorScheme } = useColorScheme();
  const { getAnalytics, sync } = useLocalData();
  const isDark = colorScheme === 'dark';
  const [activeTimeFilter, setActiveTimeFilter] = useState<TimeFilter>('Week');
  const [activeMetricFilter, setActiveMetricFilter] = useState<MetricFilter>('Calories');
  const [selectedDataPoint, setSelectedDataPoint] = useState<string | null>(null);

  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [trends, setTrends] = useState<ChartData | null>(null);
  const [distribution, setDistribution] = useState<{ [key: string]: number }>({});
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const timeFilters: TimeFilter[] = ['Week', 'Month', 'Year', 'All'];
  const metricFilters: MetricFilter[] = ['Weight', 'Calories', 'Time'];

  useEffect(() => {
    const loadAllData = async () => {
      setLoading(true);
      try {
        // 1. Try Local First
        const [localSum, localDist, localTrends] = await Promise.all([
          getAnalytics(`summary_${activeTimeFilter}`),
          getAnalytics(`muscles_${activeTimeFilter}`),
          getAnalytics(`trends_${activeMetricFilter}_${activeTimeFilter}`)
        ]);

        if (localSum) setSummary(localSum);
        if (localDist) setDistribution(localDist);
        if (localTrends) setTrends(localTrends);

        if (localSum || localDist || localTrends) {
          setLoading(false);
        }

        // 2. Background Sync
        setIsSyncing(true);
        await sync();

        // 3. Refresh from Remote
        const [remoteSum, remoteDist, remoteTrends] = await Promise.all([
          analyticsService.getSummary(activeTimeFilter),
          analyticsService.getMuscleDistribution(activeTimeFilter),
          analyticsService.getTrends(activeMetricFilter, activeTimeFilter)
        ]);

        setSummary(remoteSum);
        setDistribution(remoteDist);
        setTrends(remoteTrends);
      } catch (err) {
        console.error('Failed to load analytics data:', err);
      } finally {
        setLoading(false);
        setIsSyncing(false);
      }
    };

    loadAllData();
  }, [activeTimeFilter, activeMetricFilter]);

  const radarChartData = useMemo(() => {
    const total = Object.values(distribution).reduce((acc, v) => acc + v, 0);
    if (total === 0) return [];
    return Object.entries(distribution).map(([name, value]) => ({
      key: name,
      value: Math.round((value / total) * 100),
    }));
  }, [distribution]);

  const getChartData = (): ChartData => {
    if (trends) return trends;
    return {
      labels: ['Loading...'],
      datasets: [{ data: [0] }]
    };
  };

  const getMiniChartData = (metric: string) => {
    // For mini charts, we can use trends data if available, or static mocks for now
    if (trends && activeMetricFilter === metric) {
      return trends.datasets[0].data.slice(-5);
    }
    return [20, 45, 28, 80, 43];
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
      contentContainerStyle={{ paddingBottom: 20 }}
    >
      <View className="px-5 pt-14 pb-8 space-y-6">

        {/* Header */}
        <View className="items-center space-y-4">
          <Text className="text-3xl font-bold text-center text-foreground">
            Analytics
          </Text>

          <View className="flex-row items-center justify-between w-full">
            <Text className="text-xl font-bold text-foreground">
              {activeTimeFilter} Summary
            </Text>
            <Text className="text-xs text-muted-foreground">
              {getDateRangeText()}
            </Text>
          </View>
        </View>

        {/* Body Analytics Card */}
        <Card className="rounded-2xl p-8 border border-border bg-card">
          <CardContent className="p-0">
            <View className="mb-8 p-1 rounded-2xl flex-row space-x-1 border border-border bg-muted/30">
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

            <View className="h-80 mb-4 justify-center">
              {loading ? (
                <ActivityIndicator size="large" color="#3B82F6" />
              ) : (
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
                  style={{ flex: 1 }}
                  onDataPointPress={setSelectedDataPoint}
                />
              )}
            </View>

            {selectedDataPoint && (
              <View className="p-3 rounded-lg mb-4 bg-primary/10">
                <Text className="text-sm text-center text-primary">
                  {selectedDataPoint}:{' '}
                  {radarChartData.find(d => d.key === selectedDataPoint)?.value}% of workouts
                </Text>
              </View>
            )}
          </CardContent>
        </Card>

        {/* Metrics Section */}
        <Card className="rounded-2xl p-4 border border-border bg-card">
          <CardContent className="p-0 space-y-4">
            <View className="flex-row justify-center space-x-2">
              {metricFilters.map((filter) => (
                <Pressable
                  key={filter}
                  onPress={() => setActiveMetricFilter(filter)}
                  className={cn(
                    'px-6 py-2 rounded-full border',
                    activeMetricFilter === filter
                      ? 'bg-primary border-primary'
                      : 'bg-muted border-border'
                  )}
                >
                  <Text className={cn(
                    'text-xs font-semibold',
                    activeMetricFilter === filter ? 'text-primary-foreground' : 'text-muted-foreground'
                  )}>
                    {filter}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View className="rounded-xl p-4 bg-muted/50">
              <LineChart
                data={getChartData()}
                width={screenWidth - 80}
                height={180}
                chartConfig={getChartConfig(colorScheme ?? 'light', activeMetricFilter)}
                bezier
                style={{ borderRadius: 8 }}
              />
            </View>

            <Text className="text-xs text-muted-foreground text-center">
              {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </Text>
          </CardContent>
        </Card>

        <BodyParameterChart />

        <Card className="rounded-2xl p-4 border border-border bg-card">
          <CardContent className="p-0 space-y-6">
            <View className="items-center">
              <Text className="text-lg font-bold text-foreground">
                Total Activity
              </Text>
              <Text className="text-xs text-muted-foreground">
                {activeTimeFilter === 'Week' ? '7 Days' : activeTimeFilter === 'Month' ? '4 Weeks' : activeTimeFilter === 'Year' ? '12 Months' : 'All Time'}
              </Text>
            </View>

            <View className="gap-4">
              <View className="flex-row gap-4">
                <MetricCard
                  title="Calories"
                  value={summary ? summary.caloriesBurned.toLocaleString() : '0'}
                  icon={<FireIcon />}
                  chart={<MiniChart data={getMiniChartData('Calories')} isDark={isDark} />}
                />
                <MetricCard
                  title="Active Hours"
                  value={summary ? summary.totalDuration.toString() : '0'}
                  icon={<ClockIcon className="text-foreground" />}
                  chart={<MiniChart data={getMiniChartData('Active Hours')} isDark={isDark} />}
                />
              </View>

              <View className="flex-row gap-4">
                <MetricCard
                  title="Workout"
                  value={summary ? summary.totalWorkouts.toString() : '0'}
                  icon={<FireIcon />}
                  chart={<MiniChart data={getMiniChartData('Workout')} isDark={isDark} />}
                />
                <MetricCard
                  title="Goal Progress"
                  value={summary ? `${summary.progressPercent}%` : '0%'}
                  icon={<Target className="text-foreground" />}
                  chart={<MiniChart data={getMiniChartData('Goal Progress')} isDark={isDark} />}
                />
              </View>
            </View>
          </CardContent>
        </Card>
      </View>
    </ScrollView>
  );
}