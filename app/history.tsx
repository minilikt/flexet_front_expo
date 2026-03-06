import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Image, LayoutAnimation } from 'react-native';
import { Text } from '@/components/ui/text';
import { router } from 'expo-router';
import {
  ChevronLeft,
  SlidersHorizontal,
  Dumbbell,
  Clock,
  Flame,
  TrendingUp,
} from 'lucide-react-native';
import { cn } from '@/lib/utils';
import { useColorScheme } from 'nativewind';
import { useAnalytics } from '@/hooks/useAnalytics';
import { format, isToday, isYesterday, parseISO } from 'date-fns';
import { ActivityIndicator } from 'react-native';

interface HistorySession {
  id: string;
  date: string;
  duration: number;
  exercisesCompleted: number;
  caloriesBurned: number;
  weightLifted: number;
  planName: string;
  sessionName: string;
  performanceScore: number;
}

interface HistoryGroup {
  date: string;
  items: HistorySession[];
}

const FILTERS = ['All', 'Strength', 'Cardio'];

const formatDateHeader = (dateStr: string) => {
  try {
    const date = parseISO(dateStr);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMMM d, yyyy');
  } catch (e) {
    return dateStr;
  }
};

const HistoryItem = ({ item }: { item: HistorySession }) => {
  const formattedTime = format(parseISO(item.date), 'HH:mm');

  return (
    <TouchableOpacity
      onPress={() => router.push(`/summary?sessionId=${item.id}`)}
      className="mb-4 flex-row items-center rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 mx-6"
    >
      <View className="h-12 w-12 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
        <Dumbbell size={24} color="#0070F0" />
      </View>

      <View className="ml-4 flex-1">
        <View className="mb-1 flex-row items-center justify-between">
          <Text className="text-base font-bold text-foreground" numberOfLines={1}>
            {item.sessionName}
          </Text>
          <Text className="text-xs text-zinc-500">{formattedTime}</Text>
        </View>

        <Text className="mb-2 text-xs text-zinc-400" numberOfLines={1}>
          {item.planName}
        </Text>

        <View className="flex-row items-center gap-4">
          <View className="flex-row items-center gap-1">
            <Clock size={12} color="#71717a" />
            <Text className="text-[10px] font-medium text-zinc-500">
              {Math.round(item.duration / 60)}m
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Flame size={12} color="#71717a" />
            <Text className="text-[10px] font-medium text-zinc-500">{item.caloriesBurned} kcal</Text>
          </View>
          <View className="flex-row items-center gap-1">
            <TrendingUp size={12} color="#71717a" />
            <Text className="text-[10px] font-medium text-zinc-500">{item.weightLifted} kg</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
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

  const groupSessionsByDate = (sessions: HistorySession[]): HistoryGroup[] => {
    const groups: { [key: string]: HistorySession[] } = {};

    sessions.forEach((session) => {
      const dateKey = session.date.split('T')[0];
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(session);
    });

    return Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map((date) => ({
        date,
        items: groups[date],
      }));
  };

  const loadHistory = async () => {
    try {
      setLoading(true);
      const response = await getHistory(50, 0);
      if (response.status === 'success' && response.data?.history) {
        const grouped = groupSessionsByDate(response.data.history);
        setHistoryGroups(grouped);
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

  const filteredGroups = React.useMemo(() => {
    if (activeFilter === 'All') return historyGroups;

    // Filtering by session type (if we had it) - for now just mock filtering
    // since backend sessions don't explicitly have 'Strength' or 'Cardio' tags yet
    return historyGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (activeFilter === 'Strength') return true; // Most are strength
          if (activeFilter === 'Cardio') return false; // Mock
          return true;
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
          className="h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900/50"
        >
          <ChevronLeft size={24} color="#FFF" />
        </TouchableOpacity>

        <Text className="text-3xl font-bold text-foreground">History</Text>

        <TouchableOpacity
          onPress={toggleFilters}
          className={cn(
            'h-10 w-10 items-center justify-center rounded-full border',
            showFilters ? 'border-primary bg-primary' : 'border-zinc-800 bg-zinc-900/50'
          )}
        >
          <SlidersHorizontal size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Filter Chips */}
      {showFilters && (
        <View className="mb-6">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }}
          >
            {FILTERS.map((filter) => (
              <TouchableOpacity
                key={filter}
                onPress={() => setActiveFilter(filter)}
                className={cn(
                  'rounded-lg border px-4 py-2',
                  activeFilter === filter
                    ? 'border-primary bg-primary/20'
                    : 'border-zinc-800 bg-zinc-900/40'
                )}
              >
                <Text
                  className={cn(
                    'text-xs font-bold',
                    activeFilter === filter ? 'text-primary' : 'text-zinc-400'
                  )}
                >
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
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {loading ? (
          <View className="items-center py-20">
            <ActivityIndicator size="large" color="#0070F0" />
          </View>
        ) : filteredGroups.length > 0 ? (
          filteredGroups.map((group, index) => (
            <View key={group.date || index} className="mb-6">
              <Text className="mb-4 px-6 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {formatDateHeader(group.date)}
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
        <View className="h-20" />
      </ScrollView>
    </View>
  );
}
