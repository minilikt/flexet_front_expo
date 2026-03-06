import React from 'react';
import { View, Modal, StyleSheet } from 'react-native';
import { Text } from '@/components/ui/text';
import { Progress } from '@/components/ui/progress';
import { BlurView } from 'expo-blur';
import { useAuth } from '@/context/auth';

export function SyncOverlay() {
  const { isSyncing, syncProgress } = useAuth();

  if (!isSyncing) return null;

  return (
    <Modal transparent visible={isSyncing} animationType="fade">
      <View className="flex-1 items-center justify-center px-10">
        <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
        <View className="w-full gap-y-6 rounded-3xl border border-border bg-card p-8 shadow-2xl">
          <View className="gap-y-2">
            <Text className="text-center text-2xl font-bold">Preparing Flex</Text>
            <Text className="text-center text-muted-foreground">
              Syncing your workout data for offline access...
            </Text>
          </View>

          <View className="gap-y-2">
            <Progress value={syncProgress * 100} className="h-3" />
            <Text className="text-right text-xs font-medium text-muted-foreground">
              {Math.round(syncProgress * 100)}%
            </Text>
          </View>

          <Text className="text-center text-[10px] italic text-muted-foreground/50">
            This happens after registration or login to ensure your data is ready
          </Text>
        </View>
      </View>
    </Modal>
  );
}
