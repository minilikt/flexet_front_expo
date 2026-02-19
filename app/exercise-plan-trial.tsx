import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';
import { router } from 'expo-router';
import { Icon } from '@/components/ui/icon';
import { ChevronLeft } from 'lucide-react-native';

export default function ExercisePlanTrialScreen() {
  const db = useSQLiteContext();
  const [plans, setPlans] = useState<any[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'Local' | 'Remote'>('Local');

  const loadLocalPlans = async () => {
    setLoading(true);
    setError(null);
    setSource('Local');
    try {
      console.log('[DEBUG] Loading plans from local storage...');
      const localPlans = await localDbService.getWorkoutPlans(db);
      console.log('[DEBUG] Local plans found:', localPlans?.length || 0);
      setPlans(localPlans || []);

      const tables = ['users', 'workout_plans', 'active_session', 'analytics_cache', 'exercises'];
      const st: Record<string, number> = {};
      for (const table of tables) {
        try {
          const res = await db.getFirstAsync<{ count: number }>(
            `SELECT COUNT(*) as count FROM ${table}`
          );
          st[table] = res?.count || 0;
        } catch (e) {
          st[table] = -1; // Error
        }
      }
      setStats(st);
    } catch (err: any) {
      console.error('[DEBUG] Error loading local plans:', err);
      setError(err.message || 'Failed to load local plans');
    } finally {
      setLoading(false);
    }
  };

  const loadRemotePlans = async () => {
    setLoading(true);
    setError(null);
    setSource('Remote');
    try {
      const api = (await import('@/lib/api')).default;
      console.log('[DEBUG] Loading plans from Remote API...');
      const response = await api.get('/plans/my-plans');
      if (response.data?.success || response.data?.status === 'success') {
        const remotePlans = response.data.data.plans || [];
        setPlans(remotePlans);
      } else {
        setError('API returned error or empty');
      }
    } catch (err: any) {
      console.error('[DEBUG] Error loading remote plans:', err);
      setError(err.message || 'Failed to fetch from API');
    } finally {
      setLoading(false);
    }
  };

  const syncRemotePlans = async () => {
    setLoading(true);
    setError(null);
    try {
      const { syncService } = await import('@/services/syncService');
      console.log('[DEBUG] Triggering explicit syncWorkoutPlans...');
      await syncService.syncWorkoutPlans(db);
      console.log('[DEBUG] Sync completed, reloading local plans...');
      await loadLocalPlans();
    } catch (err: any) {
      console.error('[DEBUG] Error syncing remote plans:', err);
      setError(err.message || 'Failed to sync from API');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLocalPlans();
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-black">
      <View className="flex-row items-center justify-between border-b border-zinc-800 px-4 py-4">
        <TouchableOpacity onPress={() => router.back()} className="p-2">
          <Icon as={ChevronLeft} size={24} className="text-white" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-white">Exercise Plan Preview</Text>
        <View style={{ width: 40 }} />
      </View>

      <View className="flex-row justify-between p-4">
        <View className="flex-row items-center rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2">
          {Object.entries(stats).map(([table, count]) => (
            <Text key={table} className="mr-3 text-[10px] text-zinc-400">
              {table.split('_')[0]}:{count < 0 ? 'ERR' : count}
            </Text>
          ))}
        </View>
        <View className="flex-row gap-2">
          <TouchableOpacity
            onPress={loadLocalPlans}
            disabled={loading}
            className="rounded-full border border-zinc-700 bg-zinc-800 px-4 py-2">
            <Text className="text-xs font-semibold text-white">Local</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={loadRemotePlans}
            disabled={loading}
            className="rounded-full border border-zinc-700 bg-zinc-800 px-4 py-2">
            <Text className="text-xs font-semibold text-white">Fetch</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={syncRemotePlans}
            disabled={loading}
            className="rounded-full bg-[#0070F0] px-4 py-2">
            <Text className="text-xs font-semibold text-white">Sync Remote</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1 px-4">
        {loading ? (
          <View className="items-center py-20">
            <ActivityIndicator color="#0070F0" size="large" />
            <Text className="mt-4 text-zinc-400">
              {source === 'Local' ? 'Fetching from SQLite...' : 'Loading from API...'}
            </Text>
          </View>
        ) : error ? (
          <View className="items-center py-20">
            <Text className="font-bold text-red-500">Error</Text>
            <Text className="mt-2 text-center text-zinc-400">{error}</Text>
          </View>
        ) : plans.length === 0 ? (
          <View className="items-center py-20">
            <Text className="text-center text-lg text-zinc-400">
              No plans found in {source === 'Local' ? 'local storage' : 'remote API'}.{'\n'}
              {source === 'Local' ? 'Registration might not have completed or sync failed.' : ''}
            </Text>
          </View>
        ) : (
          <View className="pb-10">
            <View className="mb-4">
              <Text className="text-xs font-bold uppercase text-zinc-500">
                Showing {plans.length} plans from {source}
              </Text>
            </View>
            {plans.map((plan, index) => (
              <View
                key={plan.id || index}
                className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
                <Text className="mb-2 text-lg font-bold text-white">
                  {plan.name || 'Workout Plan'}
                </Text>
                <View className="mb-4 flex-row justify-between">
                  <Text className="text-sm text-zinc-400">
                    Goal: <Text className="text-white">{plan.goal}</Text>
                  </Text>
                  <Text className="text-sm text-zinc-400">
                    Days/Week: <Text className="text-white">{plan.daysPerWeek}</Text>
                  </Text>
                </View>

                <Text className="mb-2 font-mono text-xs text-zinc-500">JSON STORAGE DATA:</Text>
                <View className="rounded-lg bg-zinc-950 p-3">
                  <Text className="font-mono text-[10px] text-zinc-400">
                    {JSON.stringify(plan, null, 2)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
