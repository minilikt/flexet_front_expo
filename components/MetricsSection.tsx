import { View, Text, Pressable, Dimensions } from 'react-native'
import React from 'react'
import { Card, CardContent } from './ui/card'
import { cn } from '@/lib/utils'
import { LineChart } from 'react-native-chart-kit'
import { useColorScheme } from 'nativewind'
import { ChartData } from '@/services/analyticsService'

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
  metricFilters 
}: MetricsSectionProps) {
  const { colorScheme } = useColorScheme();
  const { width: screenWidth } = Dimensions.get('window');

  return (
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
  )
}