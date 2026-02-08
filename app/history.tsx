import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Image, LayoutAnimation } from 'react-native';
import { Text } from '@/components/ui/text';
import { router } from 'expo-router';
import { ChevronLeft, SlidersHorizontal, CheckCircle2, AlertCircle, Edit3 } from 'lucide-react-native';
import { cn } from '@/lib/utils';
import { useColorScheme } from 'nativewind';
import { analyticsService } from '@/services/analyticsService';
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
    switch (status) { // Keeping for fallback, though API doesn't return status yet
        case 'Completed': return 'text-blue-500';
        case 'Skipped': return 'text-red-500';
        case 'Modified': return 'text-emerald-500';
        default: return 'text-blue-500';
    }
};

const HistoryItem = ({ item }: { item: HistoryEvent }) => {
    return (
        <View className="flex-row items-center mb-6 px-6">
            {/* Icon/Image Placeholder */}
            <View className="w-14 h-14 rounded-2xl bg-zinc-900/50 items-center justify-center border border-zinc-800 shadow-lg relative overflow-hidden">
                {/* TODO: Use real image if avail */}
                <Image
                    source={{ uri: 'https://cdn-icons-png.flaticon.com/512/2843/2843914.png' }}
                    className="w-8 h-8 opacity-80"
                    style={{ tintColor: '#0070F0' }}
                />
            </View>

            <View className="ml-4 flex-1">
                <View className="flex-row justify-between items-center mb-1">
                    <Text className="text-base font-bold text-foreground">{item.exercise}</Text>
                    {item.isPR && (
                        <View className="bg-yellow-500/20 px-2 py-0.5 rounded">
                            <Text className="text-yellow-500 text-[10px] font-bold">PR</Text>
                        </View>
                    )}
                </View>

                <Text className="text-zinc-500 text-xs mb-1">
                    {item.time} | {item.duration} min | {item.calories} kcal
                </Text>

                <Text className="text-zinc-400 text-xs font-medium">
                    {item.sets} sets • {item.reps} reps • {item.weight}{item.metric}
                </Text>
            </View>
        </View>
    );
};

export default function HistoryPage() {
    const { colorScheme } = useColorScheme();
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
            const response = await analyticsService.getHistory(50);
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

        return historyGroups.map(group => ({
            ...group,
            items: group.items.filter(item => {
                // Heuristic filtering since backend data might not have explicit tags yet
                if (activeFilter === 'Strength') return !item.type || item.type === 'Strength'; // Default assumption
                if (activeFilter === 'Cardio') return item.type === 'Cardio';
                // Muscle Group matching
                return item.bodyPart === activeFilter;
            })
        })).filter(group => group.items.length > 0);
    }, [historyGroups, activeFilter]);

    return (
        <View className="flex-1 bg-background pt-12">
            {/* Custom Header */}
            <View className="flex-row items-center justify-between px-6 mb-8">
                <TouchableOpacity
                    onPress={() => router.back()}
                    className="w-10 h-10 items-center justify-center rounded-full bg-zinc-900/50 border border-zinc-800"
                >
                    <ChevronLeft size={24} color="#FFF" />
                </TouchableOpacity>

                <Text className="text-3xl font-bold text-foreground">History</Text>

                <TouchableOpacity
                    onPress={toggleFilters}
                    className={cn(
                        "w-10 h-10 items-center justify-center rounded-full border",
                        showFilters ? "bg-primary border-primary" : "bg-zinc-900/50 border-zinc-800"
                    )}
                >
                    <SlidersHorizontal size={20} color="#FFF" />
                </TouchableOpacity>
            </View>

            {/* Filter Chips */}
            {showFilters && (
                <View className="mb-10">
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
                                    "px-4 py-2 rounded-lg border",
                                    activeFilter === filter
                                        ? "bg-primary/20 border-primary"
                                        : "bg-zinc-900/40 border-zinc-800"
                                )}
                            >
                                <Text className={cn(
                                    "text-xs font-bold",
                                    activeFilter === filter ? "text-primary" : "text-zinc-400"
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
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {loading ? (
                    <View className="py-20 items-center">
                        <ActivityIndicator size="large" color="#0070F0" />
                    </View>
                ) : filteredGroups.length > 0 ? (
                    filteredGroups.map((group, index) => (
                        <View key={group.date || index} className="mb-2">
                            <Text className="px-6 text-zinc-500 font-semibold mb-4 uppercase text-xs tracking-wider">
                                {group.date}
                            </Text>
                            {group.items.map((item) => (
                                <HistoryItem key={item.id} item={item} />
                            ))}
                        </View>
                    ))
                ) : (
                    <View className="py-20 items-center">
                        <Text className="text-zinc-500">No activity found</Text>
                    </View>
                )}
                {/* Spacer for bottom navigation if any */}
                <View className="h-20" />
            </ScrollView>
        </View>
    );
}
