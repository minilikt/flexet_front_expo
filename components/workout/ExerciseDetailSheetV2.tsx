import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    Animated,
    Dimensions,
    ScrollView,
    Pressable,
    StyleSheet,
} from 'react-native';
import { X, Bookmark } from 'lucide-react-native';
import { Image } from 'expo-image';
import { cn } from '@/lib/utils';

interface ExerciseDetailSheetV2Props {
    isVisible: boolean;
    onClose: () => void;
    exercise: any; // Can be ExerciseCardData or SearchResult
}

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.7;

export function ExerciseDetailSheetV2({
    isVisible,
    onClose,
    exercise,
}: ExerciseDetailSheetV2Props) {
    const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isVisible) {
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: 0,
                    damping: 25,
                    stiffness: 120,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 1,
                    duration: 250,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: SCREEN_HEIGHT,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [isVisible]);

    if (!exercise) return null;

    // Data mapping/normalization
    const title = exercise.name || exercise.title || 'Exercise';
    const muscles = exercise.muscles?.map((m: any) => m.muscle?.name || m).join(' | ') || 'No muscles info';
    const equipmentList = exercise.equipment?.map((e: any) => e.name || e).join(', ') || 'None';

    // Mock data for missing fields to match mockup
    const setsInfo = "4 stes x 20 kgs x 13 Reps";
    const recommended = true;

    return (
        <Modal
            visible={isVisible}
            transparent
            animationType="none"
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-end">
                {/* Backdrop */}
                <Pressable
                    onPress={onClose}
                    className="absolute inset-0 bg-black/60"
                >
                    <Animated.View style={{ opacity: opacityAnim, flex: 1 }} />
                </Pressable>

                {/* Content */}
                <Animated.View
                    style={{
                        transform: [{ translateY: slideAnim }],
                        height: SHEET_HEIGHT,
                    }}
                    className="bg-black rounded-t-[40px] px-8 pt-4 pb-10"
                >
                    {/* Handle */}
                    <View className="items-center mb-6">
                        <View className="w-12 h-1 rounded-full bg-zinc-800" />
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        {/* Top Section: Photo + Title */}
                        <View className="flex-row items-center mb-8">
                            {/* Image with blue glow */}
                            <View className="relative">
                                <View
                                    style={{
                                        shadowColor: '#3B82F6',
                                        shadowOffset: { width: 0, height: 0 },
                                        shadowOpacity: 0.5,
                                        shadowRadius: 20,
                                        elevation: 10,
                                    }}
                                    className="w-32 h-32 rounded-3xl bg-zinc-900 items-center justify-center overflow-hidden border border-zinc-800"
                                >
                                    <Image
                                        source={exercise.image || exercise.gifUrl || ''}
                                        style={{ width: '90%', height: '90%' }}
                                        contentFit="contain"
                                        transition={500}
                                    />
                                </View>
                            </View>

                            {/* Title & Info */}
                            <View className="flex-1 ml-6">
                                <Text className="text-white text-2xl font-bold mb-1">
                                    {title}
                                </Text>
                                <Text className="text-zinc-500 text-sm mb-2">
                                    {muscles} | Intermediate
                                </Text>
                                {recommended && (
                                    <Text className="text-blue-500 text-sm font-medium">
                                        (Not) Recommended for you
                                    </Text>
                                )}
                            </View>
                        </View>

                        {/* Sets & Bookmark Row */}
                        <View className="flex-row items-center justify-between mb-8">
                            <Text className="text-zinc-400 text-base font-medium">
                                {setsInfo}
                            </Text>
                            <TouchableOpacity className="bg-blue-600/20 p-3 rounded-xl border border-blue-600/30">
                                <Bookmark size={24} className="text-blue-500" fill="#2563EB" />
                            </TouchableOpacity>
                        </View>

                        {/* Detail List */}
                        <View className="gap-4">
                            <DetailRow label="Equipment" value={equipmentList} />
                            <DetailRow label="Calories Estimate" value="~ 120 kcal" />
                            <DetailRow label="Rating" value="4.8 / 5.0" />
                            <DetailRow label="Relevance" value="95%" />
                        </View>
                    </ScrollView>

                    {/* Close Button */}
                    <TouchableOpacity
                        onPress={onClose}
                        className="absolute top-6 right-8 p-1"
                    >
                        <X size={24} color="#52525b" />
                    </TouchableOpacity>
                </Animated.View>
            </View>
        </Modal>
    );
}

function DetailRow({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-col gap-1">
            <Text className="text-white text-base font-semibold">{label} :</Text>
            <Text className="text-zinc-500 text-sm">{value}</Text>
        </View>
    );
}
