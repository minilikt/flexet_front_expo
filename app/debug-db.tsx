import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalData } from '@/hooks/useLocalData';
import { localDbService } from '@/services/localDbService';
import { useSQLiteContext } from 'expo-sqlite';
import { router } from 'expo-router';

export default function DebugDbScreen() {
    const { getProfile, getPlans, getAnalytics, sync } = useLocalData();
    const db = useSQLiteContext();
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');

    const loadData = async () => {
        setLoading(true);
        setStatus('Loading local data...');
        try {
            const [profile, plans, summary] = await Promise.all([
                getProfile(),
                getPlans(),
                getAnalytics('summary_Week')
            ]);
            setData({ profile, plans, summary });
            setStatus('Local data loaded.');
        } catch (err: any) {
            setStatus('Error: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSync = async () => {
        setLoading(true);
        setStatus('Syncing with backend...');
        try {
            await sync();
            await loadData();
            setStatus('Sync completed.');
        } catch (err: any) {
            setStatus('Sync failed: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleClear = async () => {
        setLoading(true);
        setStatus('Clearing local DB...');
        try {
            await localDbService.clearDatabase(db);
            await loadData();
            setStatus('Database cleared.');
        } catch (err: any) {
            setStatus('Clear failed: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    return (
        <SafeAreaView className="flex-1 bg-background">
            <View className="px-4 py-4 border-b border-border flex-row justify-between items-center">
                <Text className="text-xl font-bold text-foreground">Debug SQLite</Text>
                <TouchableOpacity onPress={() => router.back()}>
                    <Text className="text-primary font-bold">Close</Text>
                </TouchableOpacity>
            </View>

            <View className="p-4 flex-row flex-wrap gap-2">
                <TouchableOpacity
                    onPress={loadData}
                    disabled={loading}
                    className="bg-secondary px-4 py-2 rounded-lg"
                >
                    <Text className="text-secondary-foreground font-semibold">Refresh</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={handleSync}
                    disabled={loading}
                    className="bg-primary px-4 py-2 rounded-lg"
                >
                    <Text className="text-primary-foreground font-semibold">Sync Now</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={handleClear}
                    disabled={loading}
                    className="bg-destructive px-4 py-2 rounded-lg"
                >
                    <Text className="text-destructive-foreground font-semibold">Clear DB</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => router.push('/exercise-plan-trial')}
                    disabled={loading}
                    className="bg-zinc-800 px-4 py-2 rounded-lg"
                >
                    <Text className="text-white font-semibold">API Trial</Text>
                </TouchableOpacity>
            </View>


            <View className="px-4 pb-2">
                <Text className="text-muted-foreground text-sm italic">{status || 'Ready'}</Text>
            </View>

            <ScrollView className="flex-1 px-4 bg-zinc-950/50 dark:bg-zinc-950 m-2 rounded-xl border border-border">
                {loading && !data ? (
                    <View className="py-20 items-center">
                        <ActivityIndicator color="#0070F0" />
                    </View>
                ) : (
                    <Text className="text-zinc-400 font-mono text-xs py-4">
                        {JSON.stringify(data, null, 2)}
                    </Text>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
