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
} from 'react-native';
import { X } from 'lucide-react-native';
import { ExerciseCardData } from './exercise.cards';
import { cn } from '@/lib/utils';

interface ExerciseDetailSheetProps {
    isVisible: boolean;
    onClose: () => void;
    exercise: ExerciseCardData | null;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.75;

export function ExerciseDetailSheet({
    isVisible,
    onClose,
    exercise,
}: ExerciseDetailSheetProps) {
    const slideAnim = useRef(new Animated.Value(SHEET_HEIGHT)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isVisible) {
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: 0,
                    damping: 20,
                    stiffness: 90,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: SHEET_HEIGHT,
                    duration: 250,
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

    return (
        <Modal
            visible={isVisible}
            transparent
            animationType="none"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View className="flex-1">
                {/* Overlay */}
                <Pressable
                    onPress={onClose}
                    className="flex-1"
                    style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
                >
                    <Animated.View
                        style={{
                            opacity: opacityAnim,
                            flex: 1,
                        }}
                    />
                </Pressable>

                {/* Bottom Sheet */}
                <Animated.View
                    style={{
                        transform: [{ translateY: slideAnim }],
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: SHEET_HEIGHT,
                    }}
                    className="bg-background rounded-t-3xl shadow-2xl"
                >
                    {/* Grab Handle */}
                    <View className="items-center pt-3 pb-2">
                        <View className="w-12 h-1 rounded-full bg-muted-foreground/30" />
                    </View>

                    <ScrollView
                        className="flex-1"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 40 }}
                    >
                        {/* Header */}
                        <View className="px-6 pt-2 pb-4 border-b border-border">
                            <View className="flex-row justify-between items-start">
                                <View className="flex-1 pr-4">
                                    <Text className="text-2xl font-bold text-foreground mb-1">
                                        {exercise.title}
                                    </Text>
                                    <Text className="text-sm text-muted-foreground">
                                        Strength • {exercise.day}
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    onPress={onClose}
                                    className="p-2 rounded-full bg-muted/50"
                                >
                                    <X size={20} className="text-foreground" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Quick Stats */}
                        <View className="px-6 py-4">
                            <Text className="text-sm font-semibold text-muted-foreground mb-3">
                                QUICK STATS
                            </Text>
                            <View className="flex-row gap-3">
                                <View className="flex-1 bg-card border border-border rounded-xl p-4">
                                    <Text className="text-2xl font-bold text-foreground mb-1">
                                        {exercise.calories}
                                    </Text>
                                    <Text className="text-xs text-muted-foreground">Calories</Text>
                                </View>
                                <View className="flex-1 bg-card border border-border rounded-xl p-4">
                                    <Text className="text-2xl font-bold text-foreground mb-1">
                                        {exercise.duration}s
                                    </Text>
                                    <Text className="text-xs text-muted-foreground">Duration</Text>
                                </View>
                                <View className="flex-1 bg-card border border-border rounded-xl p-4">
                                    <Text className="text-2xl font-bold text-foreground mb-1">
                                        {exercise.exerciseCount}
                                    </Text>
                                    <Text className="text-xs text-muted-foreground">Sets</Text>
                                </View>
                            </View>
                        </View>

                        {/* Performance */}
                        <View className="px-6 py-4 border-t border-border">
                            <Text className="text-sm font-semibold text-muted-foreground mb-3">
                                PERFORMANCE
                            </Text>
                            <View className="bg-card border border-border rounded-xl p-4">
                                <View className="flex-row justify-between items-center mb-2">
                                    <Text className="text-sm text-muted-foreground">TUT Accuracy</Text>
                                    <Text className="text-lg font-bold text-primary">{exercise.tut}</Text>
                                </View>
                                <View className="flex-row justify-between items-center">
                                    <Text className="text-sm text-muted-foreground">Status</Text>
                                    <View
                                        className={cn(
                                            'px-3 py-1 rounded-full',
                                            exercise.completed ? 'bg-primary/10' : 'bg-muted'
                                        )}
                                    >
                                        <Text
                                            className={cn(
                                                'text-xs font-semibold',
                                                exercise.completed ? 'text-primary' : 'text-muted-foreground'
                                            )}
                                        >
                                            {exercise.completed ? 'Completed' : 'Pending'}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </View>

                        {/* Muscle Groups (Placeholder) */}
                        <View className="px-6 py-4 border-t border-border">
                            <Text className="text-sm font-semibold text-muted-foreground mb-3">
                                MUSCLE GROUPS
                            </Text>
                            <View className="flex-row flex-wrap gap-2">
                                <View className="px-3 py-2 rounded-full bg-primary">
                                    <Text className="text-xs font-semibold text-primary-foreground">
                                        Chest
                                    </Text>
                                </View>
                                <View className="px-3 py-2 rounded-full border border-border bg-background">
                                    <Text className="text-xs font-semibold text-muted-foreground">
                                        Triceps
                                    </Text>
                                </View>
                                <View className="px-3 py-2 rounded-full border border-border bg-background">
                                    <Text className="text-xs font-semibold text-muted-foreground">
                                        Shoulders
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* Equipment (Placeholder) */}
                        <View className="px-6 py-4 border-t border-border">
                            <Text className="text-sm font-semibold text-muted-foreground mb-3">
                                EQUIPMENT
                            </Text>
                            <View className="flex-row flex-wrap gap-2">
                                <View className="px-3 py-2 rounded-full bg-muted">
                                    <Text className="text-xs font-semibold text-foreground">Barbell</Text>
                                </View>
                                <View className="px-3 py-2 rounded-full bg-muted">
                                    <Text className="text-xs font-semibold text-foreground">Bench</Text>
                                </View>
                            </View>
                        </View>

                        {/* Instructions (Placeholder) */}
                        <View className="px-6 py-4 border-t border-border">
                            <Text className="text-sm font-semibold text-muted-foreground mb-3">
                                INSTRUCTIONS
                            </Text>
                            <View className="bg-card border border-border rounded-xl p-4">
                                <Text className="text-sm text-foreground leading-6">
                                    • Lie flat on the bench with feet firmly on the ground{'\n'}
                                    • Grip the bar slightly wider than shoulder-width{'\n'}
                                    • Lower the bar to mid-chest with control{'\n'}
                                    • Press back up explosively{'\n'}
                                    • Keep your back flat and core engaged
                                </Text>
                            </View>
                        </View>
                    </ScrollView>
                </Animated.View>
            </View>
        </Modal>
    );
}
