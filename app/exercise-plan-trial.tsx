import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, LayoutAnimation, Platform, UIManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { workoutService } from '@/services/workoutService';
import { router } from 'expo-router';
import { ChevronDown, ChevronRight, Activity, Calendar, Zap, LayoutGrid, Code } from 'lucide-react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function ExercisePlanTrialScreen() {
    const [plansRes, setPlansRes] = useState<any>(null);
    const [view, setView] = useState<'visual' | 'json'>('visual');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await workoutService.getPlans();
            setPlansRes(res);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const switchView = (newView: 'visual' | 'json') => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setView(newView);
    };

    const plans = plansRes?.data?.plans || [];

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            <View className="px-6 py-4 border-b border-zinc-900 flex-row justify-between items-center bg-zinc-950">
                <View>
                    <Text className="text-2xl font-bold text-emerald-400">Workout Plans</Text>
                    <TouchableOpacity onPress={() => router.back()}>
                        <Text className="text-zinc-500 text-xs mt-1">← Back to Dashboard</Text>
                    </TouchableOpacity>
                </View>
                <View className="flex-row bg-zinc-900 p-1 rounded-xl">
                    <TouchableOpacity
                        onPress={() => switchView('visual')}
                        className={`px-4 py-2 rounded-lg flex-row items-center ${view === 'visual' ? 'bg-emerald-500/10 border border-emerald-500/20' : ''}`}
                    >
                        <LayoutGrid size={14} color={view === 'visual' ? '#10b981' : '#71717a'} />
                        <Text className={`ml-2 text-xs font-bold ${view === 'visual' ? 'text-emerald-400' : 'text-zinc-500'}`}>Visual</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => switchView('json')}
                        className={`px-4 py-2 rounded-lg flex-row items-center ${view === 'json' ? 'bg-emerald-500/10 border border-emerald-500/20' : ''}`}
                    >
                        <Code size={14} color={view === 'json' ? '#10b981' : '#71717a'} />
                        <Text className={`ml-2 text-xs font-bold ${view === 'json' ? 'text-emerald-400' : 'text-zinc-500'}`}>JSON</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {loading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator color="#10b981" />
                    <Text className="text-zinc-500 mt-4 font-medium">Loading your workout plans...</Text>
                </View>
            ) : error ? (
                <View className="p-6">
                    <View className="bg-red-500/10 p-4 rounded-2xl border border-red-500/20">
                        <Text className="text-red-400 font-semibold text-center">{error}</Text>
                    </View>
                    <TouchableOpacity onPress={fetchData} className="mt-4 bg-emerald-500 py-4 rounded-2xl">
                        <Text className="text-black font-bold text-center">Retry Connection</Text>
                    </TouchableOpacity>
                </View>
            ) : view === 'visual' ? (
                <ScrollView className="flex-1" contentContainerStyle={{ padding: 20 }}>
                    {plans.length === 0 ? (
                        <View className="py-20 items-center">
                            <Text className="text-zinc-500 italic text-center">No workout plans found. Generate one in the dashboard!</Text>
                        </View>
                    ) : (
                        <View className="gap-6">
                            {plans.map((plan: any) => (
                                <View key={plan.id} className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl">
                                    <View className="p-6 border-b border-zinc-800 bg-emerald-500/5">
                                        <Text className="text-xl font-bold text-white mb-2">{plan.goal || 'Custom Plan'}</Text>
                                        <View className="flex-row gap-2">
                                            <View className="bg-zinc-800 px-3 py-1 rounded-md">
                                                <Text className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{plan.daysPerWeek || plan.frequency || 'N/A'}/WEEK</Text>
                                            </View>
                                            <View className="bg-zinc-800 px-3 py-1 rounded-md">
                                                <Text className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{new Date(plan.createdAt).toLocaleDateString()}</Text>
                                            </View>
                                        </View>
                                    </View>
                                    <View className="p-6">
                                        <Text className="text-zinc-500 text-xs font-bold uppercase mb-4 tracking-widest">Sessions</Text>
                                        <View className="gap-2">
                                            {plan.sessions?.map((session: any) => (
                                                <View key={session.id} className="flex-row justify-between items-center py-3 border-b border-zinc-800/50">
                                                    <View>
                                                        <Text className="text-emerald-400 font-bold">{session.focus || 'Active Session'}</Text>
                                                        <Text className="text-zinc-500 text-xs">
                                                            {session.exercises?.length || 0} exercises • {session.isCompleted ? <Text className="text-emerald-500">Completed</Text> : 'Pending'}
                                                        </Text>
                                                    </View>
                                                    <Text className="text-zinc-600 text-xs font-mono">W{session.weekNumber}-D{session.dayNumber}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                </ScrollView>
            ) : (
                <ScrollView className="flex-1 bg-zinc-950 p-4">
                    <View className="bg-zinc-900 p-6 rounded-3xl border border-zinc-800 shadow-2xl">
                        <Text className="text-emerald-500 font-mono text-xs leading-5">
                            {renderHighlightedJson(plansRes)}
                        </Text>
                    </View>
                </ScrollView>
            )}

            <TouchableOpacity
                onPress={fetchData}
                className="absolute bottom-8 right-8 w-16 h-16 bg-emerald-500 rounded-full items-center justify-center shadow-2xl shadow-emerald-500/40"
            >
                <Zap size={24} color="black" />
            </TouchableOpacity>
        </SafeAreaView>
    );
}

// Simple JSON highlighting for React Native
function renderHighlightedJson(data: any) {
    if (!data) return null;
    const jsonStr = JSON.stringify(data, null, 2);

    // This is a bit of a hack since we can't easily do nested spans in a single text block with regex replaces efficiently
    // So we'll just return the pre-formatted string for now, but in a real app we'd tokenise this nicely.
    return jsonStr;
}
