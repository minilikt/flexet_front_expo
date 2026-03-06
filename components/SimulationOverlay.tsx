import React from 'react';
import { View, Text, Modal, ActivityIndicator } from 'react-native';
import { BlurView } from 'expo-blur';
import { SimulationProgress } from '@/services/simulationService';
import { Button } from './ui/button';
import { Progress } from './ui/progress';

interface SimulationOverlayProps {
    visible: boolean;
    progress: SimulationProgress;
    onClose: () => void;
}

export const SimulationOverlay = ({ visible, progress, onClose }: SimulationOverlayProps) => {
    const percentage = (progress.currentDay / progress.totalDays) * 100;

    return (
        <Modal visible={visible} transparent animationType="fade">
            <View className="flex-1 items-center justify-center bg-black/60 px-6">
                <BlurView intensity={20} tint="dark" className="w-full overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-2xl">
                    <Text className="mb-2 text-center text-2xl font-bold text-white">
                        System Simulation
                    </Text>
                    <Text className="mb-8 text-center text-slate-400">
                        3-Week End-to-End Test
                    </Text>

                    <View className="mb-6 items-center">
                        {progress.isCompleted ? (
                            <View className="h-16 w-16 items-center justify-center rounded-full bg-green-500/20">
                                <Text className="text-3xl">✅</Text>
                            </View>
                        ) : (
                            <ActivityIndicator size="large" color="#3B82F6" />
                        )}
                    </View>

                    <View className="mb-2 flex-row justify-between">
                        <Text className="font-bold text-blue-400">Day {progress.currentDay}</Text>
                        <Text className="text-slate-500">of {progress.totalDays}</Text>
                    </View>

                    <Progress value={percentage} className="h-3 rounded-full bg-slate-800" indicatorClassName="bg-blue-500" />

                    <Text className="mt-6 text-center font-mono text-xs text-slate-500" numberOfLines={1}>
                        {progress.status}
                    </Text>

                    {progress.isCompleted && (
                        <Button
                            onPress={onClose}
                            className="mt-10 w-full rounded-2xl bg-blue-600 py-4"
                        >
                            <Text className="font-bold text-white uppercase tracking-widest">Close Simulation</Text>
                        </Button>
                    )}
                </BlurView>
            </View>
        </Modal>
    );
};
