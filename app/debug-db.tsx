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
        getAnalytics('summary_Week'),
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
      <View className="flex-row items-center justify-between border-b border-border px-4 py-4">
        <Text className="text-xl font-bold text-foreground">Debug SQLite</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="font-bold text-primary">Close</Text>
        </TouchableOpacity>
      </View>

      <View className="flex-row flex-wrap gap-2 p-4">
        <TouchableOpacity
          onPress={loadData}
          disabled={loading}
          className="rounded-lg bg-secondary px-4 py-2">
          <Text className="font-semibold text-secondary-foreground">Refresh</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSync}
          disabled={loading}
          className="rounded-lg bg-primary px-4 py-2">
          <Text className="font-semibold text-primary-foreground">Sync Now</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleClear}
          disabled={loading}
          className="rounded-lg bg-destructive px-4 py-2">
          <Text className="font-semibold text-destructive-foreground">Clear DB</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push('/exercise-plan-trial')}
          disabled={loading}
          className="rounded-lg bg-zinc-800 px-4 py-2">
          <Text className="font-semibold text-white">API Trial</Text>
        </TouchableOpacity>
      </View>

      <View className="px-4 pb-2">
        <Text className="text-sm italic text-muted-foreground">{status || 'Ready'}</Text>
      </View>

      <ScrollView className="m-2 flex-1 rounded-xl border border-border bg-zinc-950/50 px-4 dark:bg-zinc-950">
        {loading && !data ? (
          <View className="items-center py-20">
            <ActivityIndicator color="#0070F0" />
          </View>
        ) : (
          <Text className="py-4 font-mono text-xs text-zinc-400">
            {JSON.stringify(data, null, 2)}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
