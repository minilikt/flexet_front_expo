import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { ChevronLeft, Search, RefreshCw, CheckCircle2, Globe, Download, Play } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { imageService } from '@/services/imageService';
import { Image } from 'expo-image';

export default function DebugExercisesPage() {
    const db = useSQLiteContext();
    const router = useRouter();
    const [exercises, setExercises] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [cacheStatus, setCacheStatus] = useState<Record<string, string | null>>({});
    const [downloading, setDownloading] = useState<Record<string, boolean>>({});

    const loadExercises = async () => {
        setLoading(true);
        try {
            const rows: any[] = await db.getAllAsync('SELECT * FROM exercises ORDER BY name ASC');
            const parsed = rows.map(r => ({
                ...r,
                muscles: JSON.parse(r.muscles || '[]'),
                instructions: JSON.parse(r.instructions || '[]')
            }));
            setExercises(parsed);
            checkAllCacheStatus(parsed);
        } catch (error) {
            console.error('Failed to load exercises:', error);
        } finally {
            setLoading(false);
        }
    };

    const checkAllCacheStatus = async (exList: any[]) => {
        const status: Record<string, string | null> = {};
        for (const ex of exList) {
            if (ex.gif_url) {
                const localPath = await imageService.isGifCached(ex.gif_url);
                status[ex.id] = localPath;
            }
        }
        setCacheStatus(status);
    };

    const handleDownload = async (ex: any) => {
        if (!ex.gif_url) return;
        setDownloading(prev => ({ ...prev, [ex.id]: true }));
        try {
            const path = await imageService.cacheGif(ex.gif_url);
            setCacheStatus(prev => ({ ...prev, [ex.id]: path }));
        } catch (error) {
            console.error('Download failed:', error);
        } finally {
            setDownloading(prev => ({ ...prev, [ex.id]: false }));
        }
    };

    const handleDownloadAll = async () => {
        const missing = filteredExercises.filter(ex => !cacheStatus[ex.id] && ex.gif_url);
        for (const ex of missing) {
            await handleDownload(ex);
        }
    };

    useEffect(() => {
        loadExercises();
    }, []);

    const filteredExercises = exercises.filter(ex =>
        ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ex.category?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <SafeAreaView className="flex-1 bg-black">
            <View className="px-4 py-4 border-b border-slate-800 flex-row items-center justify-between">
                <View className="flex-row items-center">
                    <TouchableOpacity onPress={() => router.back()} className="mr-3">
                        <ChevronLeft size={24} color="#60a5fa" />
                    </TouchableOpacity>
                    <Text className="text-xl font-bold text-white">Exercise Debugger</Text>
                </View>
                <TouchableOpacity onPress={loadExercises}>
                    <RefreshCw size={22} color="#60a5fa" />
                </TouchableOpacity>
            </View>

            <View className="px-4 py-3 bg-slate-900 mx-4 mt-4 rounded-xl flex-row items-center border border-slate-800">
                <Search size={20} color="#64748b" />
                <TextInput
                    placeholder="Search exercises..."
                    placeholderTextColor="#64748b"
                    className="flex-1 ml-2 text-white"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            <View className="px-4 mt-4 flex-row justify-between items-center">
                <Text className="text-slate-500 text-sm">{filteredExercises.length} Exercises found</Text>
                <TouchableOpacity
                    onPress={handleDownloadAll}
                    className="bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-lg flex-row items-center"
                >
                    <Download size={14} color="#60a5fa" />
                    <Text className="text-blue-400 text-xs font-bold ml-1.5">Download Visible Missing</Text>
                </TouchableOpacity>
            </View>

            <ScrollView className="flex-1 mt-4" showsVerticalScrollIndicator={false}>
                {loading ? (
                    <View className="py-20 items-center">
                        <ActivityIndicator color="#60a5fa" />
                        <Text className="text-slate-500 mt-2">Loading library...</Text>
                    </View>
                ) : (
                    <View className="px-4 pb-10">
                        {filteredExercises.map((ex) => (
                            <View key={ex.id} className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl mb-3">
                                <View className="flex-row justify-between">
                                    <View className="flex-1">
                                        <Text className="text-white font-bold text-lg">{ex.name}</Text>
                                        <Text className="text-slate-500 text-xs uppercase mt-0.5">{ex.category} • {ex.id}</Text>
                                    </View>
                                    <View className="items-end">
                                        {cacheStatus[ex.id] ? (
                                            <View className="flex-row items-center bg-green-500/10 px-2 py-1 rounded-full border border-green-500/20">
                                                <CheckCircle2 size={12} color="#22c55e" />
                                                <Text className="text-green-500 text-[10px] font-bold ml-1">CACHED</Text>
                                            </View>
                                        ) : (
                                            <View className="flex-row items-center bg-orange-500/10 px-2 py-1 rounded-full border border-orange-500/20">
                                                <Globe size={12} color="#f97316" />
                                                <Text className="text-orange-500 text-[10px] font-bold ml-1">REMOTE</Text>
                                            </View>
                                        )}
                                    </View>
                                </View>

                                <View className="mt-4 flex-row gap-3">
                                    <View className="w-20 h-20 bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
                                        {ex.gif_url ? (
                                            <Image
                                                source={cacheStatus[ex.id] ? { uri: cacheStatus[ex.id] } : { uri: ex.gif_url }}
                                                contentFit="contain"
                                                className="w-full h-full"
                                            />
                                        ) : (
                                            <View className="w-full h-full items-center justify-center">
                                                <Play size={20} color="#334155" />
                                            </View>
                                        )}
                                    </View>

                                    <View className="flex-1 justify-center gap-2">
                                        <TouchableOpacity
                                            onPress={() => handleDownload(ex)}
                                            disabled={downloading[ex.id] || !!cacheStatus[ex.id]}
                                            className={`flex-row items-center justify-center py-2 rounded-xl border ${cacheStatus[ex.id] ? 'bg-slate-800 border-slate-700' : 'bg-blue-500/10 border-blue-500/20'}`}
                                        >
                                            {downloading[ex.id] ? (
                                                <ActivityIndicator size="small" color="#64748b" />
                                            ) : (
                                                <>
                                                    <Download size={16} color={cacheStatus[ex.id] ? '#64748b' : '#60a5fa'} />
                                                    <Text className={`ml-2 text-sm font-bold ${cacheStatus[ex.id] ? 'text-slate-500' : 'text-blue-400'}`}>
                                                        {cacheStatus[ex.id] ? 'Cached Locally' : 'Cache Now'}
                                                    </Text>
                                                </>
                                            )}
                                        </TouchableOpacity>

                                        <Text className="text-[10px] text-slate-600 font-mono" numberOfLines={1}>
                                            {ex.gif_url || 'No GIF URL'}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        ))}
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
