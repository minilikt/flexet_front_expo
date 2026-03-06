import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  ScrollView,
  Dimensions,
  Pressable,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useColorScheme } from 'nativewind';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { analyticsService, ChartData } from '@/services/analyticsService';
import { homeService } from '@/services/homeService';
import { useLocalData } from '@/hooks/useLocalData';

const { width: screenWidth } = Dimensions.get('window');

interface BodyParameterChartProps {
  className?: string;
}



const getChartConfig = (colorScheme: 'light' | 'dark' | 'none') => {
  const isDark = colorScheme === 'dark';
  return {
    backgroundColor: 'transparent',
    backgroundGradientFrom: isDark ? '#1A1A1A' : '#FFFFFF',
    backgroundGradientTo: isDark ? '#1A1A1A' : '#FFFFFF',
    decimalPlaces: 1,
    color: (opacity = 1) => isDark ? `rgba(59, 130, 246, ${opacity})` : `rgba(37, 99, 235, ${opacity})`,
    labelColor: (opacity = 1) => isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(115, 115, 115, ${opacity})`,
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: isDark ? '#60A5FA' : '#2563EB',
    },
    propsForBackgroundLines: {
      stroke: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
      strokeWidth: 1,
    },
    propsForLabels: {
      fontSize: 10,
    },
  };
};

export function BodyParameterChart({ className }: BodyParameterChartProps) {
  const { colorScheme } = useColorScheme();
  const { getAnalytics, getProfile, sync } = useLocalData();
  const isDark = colorScheme === 'dark';
  const [activeTimeFilter, setActiveTimeFilter] = useState('1 Week');
  const [trends, setTrends] = useState<ChartData | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const timeFilters = ['3 Days', '1 Week', '1 Month', '3 Months', '6 Months', '1 Year'];

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. Try local
        const [localTrends, localProfile] = await Promise.all([
          getAnalytics(`trends_Weight_${activeTimeFilter}`),
          getProfile()
        ]);

        if (localTrends) setTrends(localTrends);
        if (localProfile) setProfile(localProfile);

        if (localTrends || localProfile) {
          setLoading(false);
        }

        // 2. Refresh from remote
        const [trendData, profileData] = await Promise.all([
          analyticsService.getTrends('Weight', activeTimeFilter),
          homeService.getUserProfile()
        ]);
        setTrends(trendData);
        setProfile(profileData.data.user);
      } catch (err) {
        console.error('Failed to fetch body metrics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [activeTimeFilter]);

  const hasData = trends && trends.labels.length > 0 && trends.labels[0] !== 'No Data';
  const currentWeight = hasData ? (trends?.datasets[0].data.slice(-1)[0] || 0) : 0;
  const startWeight = hasData ? (trends?.datasets[0].data[0] || 0) : 0;
  const goalWeight = profile?.goalWeight || 70;

  const rawChange = (hasData && startWeight !== 0) ? ((currentWeight - startWeight) / startWeight) * 100 : 0;
  const change = isFinite(rawChange) ? rawChange : 0;
  const isPositiveChange = change >= 0;

  const progressPercent = useMemo(() => {
    if (!profile || !startWeight || !currentWeight || !goalWeight) return 0;
    const totalToChange = Math.abs(startWeight - goalWeight);
    if (totalToChange === 0) return 100;
    const changed = Math.abs(startWeight - currentWeight);
    const percent = Math.min(100, Math.round((changed / totalToChange) * 100));
    return isFinite(percent) ? percent : 0;
  }, [profile, startWeight, currentWeight, goalWeight]);

  const chartConfig = getChartConfig(colorScheme ?? 'light');

  const chartData = {
    labels: trends?.labels || ['No Data'],
    datasets: [{
      data: (trends?.datasets[0].data || [0]).map((v: number) => isFinite(v) ? v : 0),
      strokeWidth: 2,
    }],
  };

  return (
    <Card className={cn("rounded-2xl p-6 bg-card border border-border shadow-sm", className)}>
      <CardContent className="p-0 space-y-6">
        {/* Header */}
        <View className="flex-row items-center justify-between">
          <View className="space-y-1">
            <Text className="text-lg font-bold text-foreground">Body Parameter</Text>
            <Text className="text-sm text-muted-foreground">Weight • {activeTimeFilter}</Text>
          </View>

          <View className={cn(
            "px-2 py-1 rounded-lg",
            isPositiveChange ? "bg-emerald-500/10" : "bg-destructive/10"
          )}>
            <Text className={cn(
              "text-xs font-bold",
              isPositiveChange ? "text-emerald-500" : "text-destructive"
            )}>
              {isPositiveChange ? '+' : ''}{change.toFixed(1)}%
            </Text>
          </View>
        </View>

        {/* Time Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2">
          {timeFilters.map((filter) => (
            <Pressable
              key={filter}
              onPress={() => setActiveTimeFilter(filter)}
              className={cn(
                "px-3 py-1.5 rounded-full border",
                activeTimeFilter === filter ? "bg-primary border-primary" : "bg-muted/50 border-border"
              )}
            >
              <Text className={cn(
                "text-xs font-semibold",
                activeTimeFilter === filter ? "text-primary-foreground" : "text-muted-foreground"
              )}>
                {filter}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Chart */}
        <View className="rounded-xl p-4 bg-muted/30 items-center justify-center min-h-[220px]">
          {loading ? (
            <ActivityIndicator size="large" color="#3B82F6" />
          ) : !hasData ? (
            <View className="items-center space-y-2">
              <Text className="text-muted-foreground text-center italic">No weight records found for this period</Text>
              <TouchableOpacity
                onPress={() => sync()}
                className="bg-primary/10 px-4 py-2 rounded-full"
              >
                <Text className="text-primary font-semibold text-xs transition-opacity active:opacity-50">Log Body Weight in Profile</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <LineChart
              data={chartData}
              width={screenWidth - 80}
              height={200}
              chartConfig={chartConfig}
              bezier
              style={{ borderRadius: 16 }}
            />
          )}
        </View>

        {/* Stats Summary */}
        <View className="flex-row justify-between items-center px-2">
          {[
            { label: 'Current', value: `${currentWeight}kg` },
            { label: 'Starting', value: `${startWeight}kg` },
            { label: 'Change', value: `${Math.abs(change).toFixed(1)}%`, color: isPositiveChange ? "text-emerald-500" : "text-destructive" }
          ].map((item) => (
            <View key={item.label} className="items-center">
              <Text className={cn("text-lg font-bold text-foreground", item.color)}>
                {item.value}
              </Text>
              <Text className="text-xs text-muted-foreground">{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Goal Progress */}
        <View className="rounded-2xl p-4 bg-primary/5 space-y-3">
          <View className="flex-row justify-between items-center">
            <Text className="text-sm font-semibold text-primary">Goal Progress</Text>
            <Text className="text-sm font-bold text-primary">{progressPercent}%</Text>
          </View>

          <View className="w-full h-2 rounded-full bg-primary/10">
            <View className="h-2 rounded-full bg-primary" style={{ width: `${progressPercent}%` }} />
          </View>

          <Text className="text-xs text-muted-foreground">
            Target: {goalWeight}kg • <Text className="font-bold text-foreground">Remaining: {Math.max(0, Math.abs(currentWeight - goalWeight)).toFixed(1)}kg</Text>
          </Text>
        </View>
      </CardContent>
    </Card>
  );
}
