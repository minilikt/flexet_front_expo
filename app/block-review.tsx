import React, { useEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { GradientText } from '@/components/ui/GradientText';
import { LineChart } from 'react-native-chart-kit';
import { useColorScheme } from 'nativewind';
import { planService, BlockEvaluation } from '@/services/planService';
import { ArrowRight, TrendingUp, Info } from 'lucide-react-native';

export default function BlockReviewScreen() {
    const { planId } = useLocalSearchParams<{ planId: string }>();
    const router = useRouter();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [loading, setLoading] = useState(true);
    const [evolving, setEvolving] = useState(false);
    const [evaluation, setEvaluation] = useState<BlockEvaluation | null>(null);

    useEffect(() => {
        if (planId) {
            loadEvaluation();
        }
    }, [planId]);

    const loadEvaluation = async () => {
        try {
            setLoading(true);
            const data = await planService.getBlockEvaluation(planId);
            setEvaluation(data);
        } catch (error) {
            console.error('[BlockReview] Failed to load evaluation:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleEvolve = async () => {
        try {
            setEvolving(true);
            await planService.evolvePlan();
            // Redirect to home or workout tab after successful evolution
            router.replace('/(tabs)/workout');
        } catch (error) {
            console.error('[BlockReview] Evolution failed:', error);
            alert('Evolution failed. Please try again.');
        } finally {
            setEvolving(false);
        }
    };

    if (loading) {
        return (
            <View className="flex-1 items-center justify-center bg-background">
                <ActivityIndicator size="large" color="#3B82F6" />
                <Text className="mt-4 text-muted-foreground">Analyzing your progress...</Text>
            </View>
        );
    }

    if (!evaluation) {
        return (
            <View className="flex-1 items-center justify-center bg-background p-6">
                <Text className="text-xl font-bold text-foreground">No evaluation found</Text>
                <TouchableOpacity onPress={() => router.back()} className="mt-4 rounded-full bg-primary px-8 py-3">
                    <Text className="text-primary-foreground font-bold">Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const chartConfig = {
        backgroundGradientFrom: isDark ? '#1A1A1A' : '#FFFFFF',
        backgroundGradientTo: isDark ? '#1A1A1A' : '#FFFFFF',
        decimalPlaces: 1,
        color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
        labelColor: (opacity = 1) => isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`,
        propsForDots: {
            r: '6',
            strokeWidth: '2',
            stroke: '#3B82F6',
        },
    };

    return (
        <SafeAreaView className="flex-1 bg-background">
            <Stack.Screen options={{ title: 'Block Review', headerShown: false }} />
            <ScrollView className="flex-1" contentContainerStyle={{ padding: 20 }}>
                <Header />

                {/* Global Stats */}
                <View className="flex-row gap-4 mb-6">
                    <StatCard title="Compliance" value={`${Math.round(evaluation.completionRate * 100)}%`} subtitle="Completed" />
                    <StatCard title="Avg RPE" value={evaluation.avgRpe.toFixed(1)} subtitle="Intensity" />
                </View>

                {/* Action Insights */}
                <Card className="mb-6 rounded-3xl border border-border bg-card">
                    <CardHeader>
                        <CardTitle className="flex-row items-center gap-2">
                            <Info size={20} className="text-primary" />
                            <Text className="text-lg font-bold">Insights & Recommendations</Text>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {evaluation.actions.map((action, idx) => (
                            <View key={idx} className="mb-2 flex-row items-center gap-3 rounded-xl bg-muted/30 p-3">
                                <View className="h-2 w-2 rounded-full bg-primary" />
                                <Text className="text-sm font-medium text-foreground">
                                    {action.replace('_', ' ')}
                                </Text>
                            </View>
                        ))}
                        <Text className="mt-4 text-sm text-muted-foreground italic">
                            "Based on your trends, we're optimizing your next block to maximize results while managing fatigue."
                        </Text>
                    </CardContent>
                </Card>

                {/* Performance vs Fatigue Chart (Mock/Simplified for now as backend returns single values mostly) */}
                {/* In a real scenario, we'd want a line of values, but here we show the single trend score */}
                <Card className="mb-6 rounded-3xl border border-border bg-card">
                    <CardHeader>
                        <CardTitle className="text-lg font-bold">Performance Analytics</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <View className="items-center pb-4">
                            <View className="w-full flex-row justify-between mb-2">
                                <Text className="text-sm text-muted-foreground">Performance Trend</Text>
                                <Text className={cn("text-sm font-bold", evaluation.performanceTrend > 0 ? "text-green-500" : "text-amber-500")}>
                                    {evaluation.performanceTrend > 0 ? '+' : ''}{evaluation.performanceTrend.toFixed(2)}
                                </Text>
                            </View>
                            <View className="h-2 w-full bg-muted rounded-full overflow-hidden">
                                <View
                                    style={{ width: `${Math.min(100, Math.max(0, (evaluation.performanceTrend + 1) * 50))}%` }}
                                    className="h-full bg-blue-500"
                                />
                            </View>
                        </View>
                    </CardContent>
                </Card>

                {/* Muscle Specific Volume */}
                <Text className="text-xl font-bold mb-4 px-1">Muscle Profile Summary</Text>
                <View className="flex-wrap flex-row gap-3 mb-8">
                    {Object.entries(evaluation.muscleMetrics).map(([muscle, data]) => (
                        <View key={muscle} className="bg-card border border-border rounded-2xl p-4 w-[47%]">
                            <Text className="text-muted-foreground text-xs uppercase font-bold tracking-wider mb-1">{muscle}</Text>
                            <Text className="text-xl font-bold text-foreground">{Math.round(data.sets)} <Text className="text-xs font-normal">sets</Text></Text>
                        </View>
                    ))}
                </View>

                {/* CTA Button */}
                <TouchableOpacity
                    onPress={handleEvolve}
                    disabled={evolving}
                    className={cn(
                        "rounded-3xl p-5 items-center flex-row justify-center gap-3 shadow-lg",
                        evolving ? "bg-muted" : "bg-primary"
                    )}
                >
                    {evolving ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <>
                            <Text className="text-white text-lg font-bold">Start Next Block</Text>
                            <ArrowRight color="white" size={24} />
                        </>
                    )}
                </TouchableOpacity>

                <Text className="text-center text-muted-foreground mt-4 text-xs">
                    Evolution will generate a new training block adjusted to your metrics.
                </Text>
            </ScrollView>
        </SafeAreaView>
    );
}

function Header() {
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    return (
        <View className="mb-8 items-center pt-4">
            <GradientText
                className="text-3xl font-bold"
                colors={isDark ? ['#60A5FA', '#34D399'] : ['#2563EB', '#059669']}
            >
                Block Review
            </GradientText>
            <Text className="text-muted-foreground mt-1">Mesocycle Evaluation Summary</Text>
        </View>
    );
}

function StatCard({ title, value, subtitle }: { title: string, value: string, subtitle: string }) {
    return (
        <Card className="flex-1 rounded-3xl border border-border bg-card p-4">
            <Text className="text-muted-foreground text-xs font-bold uppercase tracking-wider">{title}</Text>
            <View className="my-2">
                <Text className="text-2xl font-bold text-foreground">{value}</Text>
            </View>
            <Text className="text-xs text-muted-foreground">{subtitle}</Text>
        </Card>
    );
}

function cn(...inputs: any[]) {
    return inputs.filter(Boolean).join(' ');
}
