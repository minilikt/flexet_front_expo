import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Image, LayoutAnimation } from 'react-native';
import { Text } from '@/components/ui/text';
import { router } from 'expo-router';
import {
  ChevronLeft,
  SlidersHorizontal,
  CheckCircle2,
  AlertCircle,
  Edit3,
} from 'lucide-react-native';
import { cn } from '@/lib/utils';
import { useColorScheme } from 'nativewind';
import { useAnalytics } from '@/hooks/useAnalytics';
import { format } from 'date-fns';
import { ActivityIndicator } from 'react-native';

interface HistoryEvent {
  id: string;
  exercise: string;
  bodyPart: string;
  time: string;
  sets: number;
  reps: number;
  weight: number;
  metric: string;
  isPR: boolean;
  prWeight: number;
  calories: number;
  duration: number;
  type?: string;
}

interface HistoryGroup {
  date: string;
  rawDate: string;
  items: HistoryEvent[];
}

const FILTERS = ['All', 'Strength', 'Cardio', 'Chest', 'Back', 'Legs', 'Arms', 'Abs'];

const StatusColor = (status: string) => {
  switch (
    status // Keeping for fallback, though API doesn't return status yet
  ) {
    case 'Completed':
      return 'text-blue-500';
    case 'Skipped':
      return 'text-red-500';
    case 'Modified':
      return 'text-emerald-500';
    default:
      return 'text-blue-500';
  }
};

const HistoryItem = ({ item }: { item: HistoryEvent }) => {
  return (
    <View className="mb-6 flex-row items-center px-6">
      {/* Icon/Image Placeholder */}
      <View className="relative h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 shadow-lg">
        {/* TODO: Use real image if avail */}
        <Image
          source={{ uri: 'https://cdn-icons-png.flaticon.com/512/2843/2843914.png' }}
          className="h-8 w-8 opacity-80"
          style={{ tintColor: '#0070F0' }}
        />
      </View>

      <View className="ml-4 flex-1">
        <View className="mb-1 flex-row items-center justify-between">
          <Text className="text-base font-bold text-foreground">{item.exercise}</Text>
          {item.isPR && (
            <View className="rounded bg-yellow-500/20 px-2 py-0.5">
              <Text className="text-[10px] font-bold text-yellow-500">PR</Text>
            </View>
          )}
        </View>

        <Text className="mb-1 text-xs text-zinc-500">
          {item.time} | {item.duration} min | {item.calories} kcal
        </Text>

        <Text className="text-xs font-medium text-zinc-400">
          {item.sets} sets • {item.reps} reps • {item.weight}
          {item.metric}
        </Text>
      </View>
    </View>
  );
};

export default function HistoryPage() {
  const { colorScheme } = useColorScheme();
  const { getHistory } = useAnalytics();
  const [activeFilter, setActiveFilter] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [historyGroups, setHistoryGroups] = useState<HistoryGroup[]>([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const response = await getHistory(50, 0);
      if (response.status === 'success' && response.data?.history) {
        setHistoryGroups(response.data.history);
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleFilters = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowFilters(!showFilters);
  };

  // Client-side filtering
  const filteredGroups = React.useMemo(() => {
    if (activeFilter === 'All') return historyGroups;

    return historyGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          // Heuristic filtering since backend data might not have explicit tags yet
          if (activeFilter === 'Strength') return !item.type || item.type === 'Strength'; // Default assumption
          if (activeFilter === 'Cardio') return item.type === 'Cardio';
          // Muscle Group matching
          return item.bodyPart === activeFilter;
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [historyGroups, activeFilter]);

  return (
    <View className="flex-1 bg-background pt-12">
      {/* Custom Header */}
      <View className="mb-8 flex-row items-center justify-between px-6">
        <TouchableOpacity
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900/50">
          <ChevronLeft size={24} color="#FFF" />
        </TouchableOpacity>

        <Text className="text-3xl font-bold text-foreground">History</Text>

        <TouchableOpacity
          onPress={toggleFilters}
          className={cn(
            'h-10 w-10 items-center justify-center rounded-full border',
            showFilters ? 'border-primary bg-primary' : 'border-zinc-800 bg-zinc-900/50'
          )}>
          <SlidersHorizontal size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Filter Chips */}
      {showFilters && (
        <View className="mb-10">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }}>
            {FILTERS.map((filter) => (
              <TouchableOpacity
                key={filter}
                onPress={() => setActiveFilter(filter)}
                className={cn(
                  'rounded-lg border px-4 py-2',
                  activeFilter === filter
                    ? 'border-primary bg-primary/20'
                    : 'border-zinc-800 bg-zinc-900/40'
                )}>
                <Text
                  className={cn(
                    'text-xs font-bold',
                    activeFilter === filter ? 'text-primary' : 'text-zinc-400'
                  )}>
                  {filter}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* History List */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}>
        {loading ? (
          <View className="items-center py-20">
            <ActivityIndicator size="large" color="#0070F0" />
          </View>
        ) : filteredGroups.length > 0 ? (
          filteredGroups.map((group, index) => (
            <View key={group.date || index} className="mb-2">
              <Text className="mb-4 px-6 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {group.date}
              </Text>
              {group.items.map((item) => (
                <HistoryItem key={item.id} item={item} />
              ))}
            </View>
          ))
        ) : (
          <View className="items-center py-20">
            <Text className="text-zinc-500">No activity found</Text>
          </View>
        )}
        {/* Spacer for bottom navigation if any */}
        <View className="h-20" />
      </ScrollView>
    </View>
  );
}
