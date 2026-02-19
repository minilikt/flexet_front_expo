import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Polyline } from 'react-native-svg';
import { LucideIcon } from 'lucide-react-native';
import { cn } from '@/lib/utils';

interface ActivityCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  chartData?: number[];
  chartColor?: string;
}

export default function ActivityCard({
  title,
  value,
  icon: Icon,
  chartData = [10, 25, 15, 35, 20, 45, 30],
  chartColor = "#00707c"
}: ActivityCardProps) {

  // Simple sparkline generator
  const generatePath = () => {
    if (!chartData || chartData.length === 0) return "";
    const width = 100;
    const height = 40;
    const max = Math.max(...chartData, 1);
    const step = width / (chartData.length - 1);

    return chartData.map((val, i) => {
      const x = i * step;
      const y = height - (val / max) * height;
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  };

  return (
    <View className="flex-1 bg-card rounded-2xl p-4 shadow-xl shadow-primary border border-border">
      <View className="gap-3">
        {/* Top Info */}
        <View className="flex-row items-center justify-between">
          <View className="bg-primary/10 rounded-xl p-2.5">
            <Icon size={20} className="text-primary" />
          </View>
          <Text className="text-muted-foreground text-[11px] font-bold uppercase tracking-wider">
            {title}
          </Text>
        </View>

        {/* Value */}
        <View>
          <Text className="text-foreground text-2xl font-extrabold">
            {value}
          </Text>
        </View>

        {/* Mini Chart */}
        <View className="h-12 w-full mt-1 overflow-hidden">
          <Svg height="100%" width="100%" viewBox="0 0 100 40">
            <Path
              d={generatePath()}
              fill="none"
              stroke={chartColor}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>

        {/* Trend Indicator (Small dot) */}
        <View className="flex-row items-center gap-1.5 px-0.5">
          <View className="w-1.5 h-1.5 rounded-full bg-primary" />
          <Text className="text-muted-foreground text-[10px] font-medium">Synced today</Text>
        </View>
      </View>
    </View>
  );
}

