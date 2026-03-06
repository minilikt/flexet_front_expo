import { View, Text, Pressable, Dimensions } from 'react-native';
import React from 'react';
import { Card, CardContent } from './ui/card';
import { cn } from '@/lib/utils';
import { LineChart } from 'react-native-chart-kit';
import { useColorScheme } from 'nativewind';
import { ChartData } from '@/services/analyticsService';

interface MetricsSectionProps {
  getChartData: () => ChartData;
  getChartConfig: (colorScheme: string, activeMetricFilter: string) => any;
  activeMetricFilter: string;
  setActiveMetricFilter: (filter: string) => void;
  metricFilters: string[];
}

export default function MetricsSection({
  getChartData,
  getChartConfig,
  activeMetricFilter,
  setActiveMetricFilter,
  metricFilters,
}: MetricsSectionProps) {
  const { colorScheme } = useColorScheme();
  const { width: screenWidth } = Dimensions.get('window');
  const chartData = getChartData();

  return (
    <Card className="rounded-2xl border border-border bg-card p-4">
      <CardContent className="space-y-4 p-0">
        <View className="flex-row justify-center space-x-2">
          {metricFilters.map((filter) => (
            <Pressable
              key={filter}
              onPress={() => setActiveMetricFilter(filter)}
              className={cn(
                'rounded-full border px-6 py-2',
                activeMetricFilter === filter
                  ? 'border-primary bg-primary'
                  : 'border-border bg-muted'
              )}>
              <Text
                className={cn(
                  'text-xs font-semibold',
                  activeMetricFilter === filter
                    ? 'text-primary-foreground'
                    : 'text-muted-foreground'
                )}>
                {filter}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="rounded-2xl bg-muted/30 p-2 overflow-hidden items-center min-h-[220px] justify-center">
          {chartData.labels[0] === 'No Data' ? (
            <View className="items-center justify-center py-10">
              <Text className="text-muted-foreground font-medium">No activity data for this period</Text>
              <Text className="text-muted-foreground/60 text-xs mt-1">Start a workout to see your progress!</Text>
            </View>
          ) : (
            <LineChart
              data={{
                ...chartData,
                datasets: chartData.datasets.map(dataset => ({
                  ...dataset,
                  data: dataset.data.map((v: number) => isFinite(v) ? v : 0)
                }))
              }}
              width={screenWidth - 60}
              height={220}
              chartConfig={getChartConfig(colorScheme ?? 'light', activeMetricFilter)}
              bezier={chartData.datasets[0].data.length > 1}
              style={{
                borderRadius: 16,
                marginVertical: 8,
              }}
              withInnerLines={false}
              withOuterLines={false}
              withVerticalLines={false}
              withHorizontalLines={true}
              yAxisSuffix={
                activeMetricFilter === 'Tonnage'
                  ? 'kg'
                  : activeMetricFilter === 'Weight'
                    ? 'kg'
                    : activeMetricFilter === 'Calories'
                      ? 'kcal'
                      : 'm'
              }
            />
          )}
        </View>

        <Text className="text-center text-xs text-muted-foreground">
          {new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </Text>
      </CardContent>
    </Card>
  );
}
