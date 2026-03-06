import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';
import { storage } from '@/lib/storage';
import { ChevronLeft, RefreshCw, Trash2, Share2, Database, ShieldCheck, Activity, Cloud } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { syncService } from '@/services/syncService';
import { seedService } from '@/services/seedService';
import { ActivityIndicator, Alert } from 'react-native';

export default function DebugStoragePage() {
    const db = useSQLiteContext();
    const router = useRouter();
    const [data, setData] = useState<any>({});
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'sqlite' | 'secure'>('sqlite');
    const [isSyncing, setIsSyncing] = useState(false);
    const [isSeeding, setIsSeeding] = useState(false);

    const loadAllData = async () => {
        setLoading(true);
        try {
            const sqliteData: any = {};

            // Fetch from all tables
            sqliteData.users = await db.getAllAsync('SELECT * FROM users');
            sqliteData.workout_plans = await db.getAllAsync('SELECT * FROM workout_plans');
            sqliteData.active_session = await db.getAllAsync('SELECT * FROM active_session');
            sqliteData.analytics_cache = await db.getAllAsync('SELECT * FROM analytics_cache');
            sqliteData.daily_activities = await db.getAllAsync('SELECT * FROM daily_activities');
            sqliteData.active_workout_session = await db.getAllAsync('SELECT * FROM active_workout_session');
            sqliteData.sync_queue = await db.getAllAsync('SELECT * FROM sync_queue');
            sqliteData.exercises = await db.getAllAsync('SELECT * FROM exercises');

            const secureData: any = {};
            secureData.accessToken = await storage.getItem('accessToken');
            secureData.refreshToken = await storage.getItem('refreshToken');

            setData({ sqlite: sqliteData, secure: secureData });
        } catch (error) {
            console.error('Failed to load debug data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAllData();
    }, []);

    const handleClearDb = async () => {
        try {
            await localDbService.clearDatabase(db);
            await loadAllData();
        } catch (error) {
            console.error('Failed to clear DB:', error);
        }
    };

    const handleSyncAll = async () => {
        setIsSyncing(true);
        try {
            await syncService.syncAll(db);
            await loadAllData();
        } catch (error) {
            console.error('Sync failed:', error);
        } finally {
            setIsSyncing(false);
        }
    };

    const handleSeedData = async () => {
        setIsSeeding(true);
        try {
            await seedService.seedSixWeeksData(db);
            Alert.alert('Success', '6 weeks of workout data seeded locally.');
            await loadAllData();
        } catch (error) {
            console.error('Seeding failed:', error);
            Alert.alert('Error', 'Failed to seed data.');
        } finally {
            setIsSeeding(false);
        }
    };

    const handleShare = async () => {
        try {
            await Share.share({
                message: JSON.stringify(data, null, 2),
            });
        } catch (error) {
            console.error('Failed to share data:', error);
        }
    };

    const renderJson = (json: any) => {
        return (
            <View className="bg-slate-900 p-4 rounded-xl mt-2 border border-slate-800">
                <Text className="text-blue-400 font-mono text-[10px]">
                    {JSON.stringify(json, (key, value) => {
                        if (typeof value === 'string' && value.length > 500) return value.substring(0, 500) + '...';
                        // Parse nested JSON strings for readability
                        if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
                            try {
                                return JSON.parse(value);
                            } catch (e) {
                                return value;
                            }
                        }
                        return value;
                    }, 2)}
                </Text>
            </View>
        );
    };

    return (
        <SafeAreaView className="flex-1 bg-black">
            <View className="px-4 py-4 border-b border-slate-800 flex-row items-center justify-between">
                <View className="flex-row items-center">
                    <TouchableOpacity onPress={() => router.back()} className="mr-3">
                        <ChevronLeft size={24} color="#60a5fa" />
                    </TouchableOpacity>
                    <Text className="text-xl font-bold text-white">Storage Debugger</Text>
                </View>
                <View className="flex-row gap-3">
                    <TouchableOpacity onPress={() => router.push('/debug-exercises')}>
                        <Activity size={22} color="#60a5fa" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleShare}>
                        <Share2 size={22} color="#60a5fa" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={loadAllData}>
                        <RefreshCw size={22} color="#60a5fa" />
                    </TouchableOpacity>
                </View>
            </View>

            <View className="flex-row px-4 mt-4 gap-2">
                <TouchableOpacity
                    onPress={() => setActiveTab('sqlite')}
                    className={`flex-1 flex-row items-center justify-center py-2 rounded-lg border ${activeTab === 'sqlite' ? 'bg-blue-500/10 border-blue-500' : 'bg-slate-900 border-slate-800'}`}
                >
                    <Database size={16} color={activeTab === 'sqlite' ? '#60a5fa' : '#64748b'} />
                    <Text className={`ml-2 font-bold ${activeTab === 'sqlite' ? 'text-blue-400' : 'text-slate-500'}`}>SQLite</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => setActiveTab('secure')}
                    className={`flex-1 flex-row items-center justify-center py-2 rounded-lg border ${activeTab === 'secure' ? 'bg-blue-500/10 border-blue-500' : 'bg-slate-900 border-slate-800'}`}
                >
                    <ShieldCheck size={16} color={activeTab === 'secure' ? '#60a5fa' : '#64748b'} />
                    <Text className={`ml-2 font-bold ${activeTab === 'secure' ? 'text-blue-400' : 'text-slate-500'}`}>SecureStore</Text>
                </TouchableOpacity>
            </View>

            <ScrollView className="flex-1 px-4 mt-6" showsVerticalScrollIndicator={false}>
                {loading ? (
                    <View className="py-10 items-center">
                        <Activity color="#60a5fa" />
                        <Text className="text-slate-500 mt-2">Loading data...</Text>
                    </View>
                ) : activeTab === 'sqlite' ? (
                    <View className="pb-10">
                        {Object.entries(data.sqlite || {}).map(([table, rows]: [string, any]) => (
                            <View key={table} className="mb-6">
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-lg font-bold text-slate-200 uppercase tracking-tighter">{table}</Text>
                                    <Text className="text-xs text-slate-500">{rows.length} rows</Text>
                                </View>
                                {renderJson(rows)}
                            </View>
                        ))}

                        <TouchableOpacity
                            onPress={handleSyncAll}
                            disabled={isSyncing}
                            className={`mt-4 flex-row items-center justify-center border py-4 rounded-xl ${isSyncing ? 'bg-slate-800 border-slate-700' : 'bg-blue-500/10 border-blue-500/20'}`}
                        >
                            {isSyncing ? <ActivityIndicator size="small" color="#64748b" /> : <Cloud size={20} color="#3b82f6" />}
                            <Text className={`ml-2 font-bold ${isSyncing ? 'text-slate-500' : 'text-blue-400'}`}>
                                {isSyncing ? 'Syncing...' : 'Force Full Sync Now'}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={handleSeedData}
                            disabled={isSeeding}
                            className={`mt-4 flex-row items-center justify-center border py-4 rounded-xl ${isSeeding ? 'bg-slate-800 border-slate-700' : 'bg-green-500/10 border-green-500/20'}`}
                        >
                            {isSeeding ? <ActivityIndicator size="small" color="#64748b" /> : <Activity size={20} color="#10b981" />}
                            <Text className={`ml-2 font-bold ${isSeeding ? 'text-slate-500' : 'text-green-400'}`}>
                                {isSeeding ? 'Seeding...' : 'Seed 6 Weeks Mock Data'}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={handleClearDb}
                            className="mt-4 flex-row items-center justify-center bg-red-500/10 border border-red-500/20 py-4 rounded-xl"
                        >
                            <Trash2 size={20} color="#ef4444" />
                            <Text className="ml-2 font-bold text-red-500">Clear Entire Database</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View className="pb-10">
                        <Text className="text-lg font-bold text-slate-200 uppercase tracking-tighter">Auth Tokens</Text>
                        {renderJson(data.secure)}
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
