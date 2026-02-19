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
  onRemove?: () => void;
  exercise: ExerciseCardData | null;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.75;

export function ExerciseDetailSheet({
  isVisible,
  onClose,
  onRemove,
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
        style={{ backgroundColor: 'black' }}
      visible={isVisible}
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent>
      <View className="flex-1 bg-primary">
        {/* Overlay */}
        <Pressable onPress={onClose} className="flex-1 bg-primary">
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
          className="rounded-t-3xl bg-background shadow-2xl">
          {/* Grab Handle */}
          <View className="items-center pb-2 pt-3">
            <View className="h-1 w-12 rounded-full bg-muted-foreground/30" />
          </View>

          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}>
            {/* Header */}
            <View className="border-b border-border px-6 pb-4 pt-2">
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-4">
                  <Text className="mb-1 text-2xl font-bold text-foreground">{exercise.title}</Text>
                  <Text className="text-sm text-muted-foreground">Strength • {exercise.day}</Text>
                </View>
                <TouchableOpacity onPress={onClose} className="rounded-full bg-muted/50 p-2">
                  <X size={20} className="text-foreground" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Quick Stats */}
            <View className="px-6 py-4">
              <Text className="mb-3 text-sm font-semibold text-muted-foreground">QUICK STATS</Text>
              <View className="flex-row gap-3">
                <View className="flex-1 rounded-xl border border-border bg-card p-4">
                  <Text className="mb-1 text-2xl font-bold text-foreground">
                    {exercise.calories}
                  </Text>
                  <Text className="text-xs text-muted-foreground">Calories</Text>
                </View>
                <View className="flex-1 rounded-xl border border-border bg-card p-4">
                  <Text className="mb-1 text-2xl font-bold text-foreground">
                    {exercise.duration}s
                  </Text>
                  <Text className="text-xs text-muted-foreground">Duration</Text>
                </View>
                <View className="flex-1 rounded-xl border border-border bg-card p-4">
                  <Text className="mb-1 text-2xl font-bold text-foreground">
                    {exercise.exerciseCount}
                  </Text>
                  <Text className="text-xs text-muted-foreground">Sets</Text>
                </View>
              </View>
            </View>

            {/* Performance */}
            <View className="border-t border-border px-6 py-4">
              <Text className="mb-3 text-sm font-semibold text-muted-foreground">PERFORMANCE</Text>
              <View className="rounded-xl border border-border bg-card p-4">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-sm text-muted-foreground">TUT Accuracy</Text>
                  <Text className="text-lg font-bold text-primary">{exercise.tut}</Text>
                </View>
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm text-muted-foreground">Status</Text>
                  <View
                    className={cn(
                      'rounded-full px-3 py-1',
                      exercise.completed ? 'bg-primary/10' : 'bg-muted'
                    )}>
                    <Text
                      className={cn(
                        'text-xs font-semibold',
                        exercise.completed ? 'text-primary' : 'text-muted-foreground'
                      )}>
                      {exercise.completed ? 'Completed' : 'Pending'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Muscle Groups (Placeholder) */}
            <View className="border-t border-border px-6 py-4">
              <Text className="mb-3 text-sm font-semibold text-muted-foreground">
                MUSCLE GROUPS
              </Text>
              <View className="flex-row flex-wrap gap-2">
                <View className="rounded-full bg-primary px-3 py-2">
                  <Text className="text-xs font-semibold text-primary-foreground">Chest</Text>
                </View>
                <View className="rounded-full border border-border bg-background px-3 py-2">
                  <Text className="text-xs font-semibold text-muted-foreground">Triceps</Text>
                </View>
                <View className="rounded-full border border-border bg-background px-3 py-2">
                  <Text className="text-xs font-semibold text-muted-foreground">Shoulders</Text>
                </View>
              </View>
            </View>

            {/* Equipment (Placeholder) */}
            <View className="border-t border-border px-6 py-4">
              <Text className="mb-3 text-sm font-semibold text-muted-foreground">EQUIPMENT</Text>
              <View className="flex-row flex-wrap gap-2">
                <View className="rounded-full bg-muted px-3 py-2">
                  <Text className="text-xs font-semibold text-foreground">Barbell</Text>
                </View>
                <View className="rounded-full bg-muted px-3 py-2">
                  <Text className="text-xs font-semibold text-foreground">Bench</Text>
                </View>
              </View>
            </View>

            {/* Instructions (Placeholder) */}
            <View className="border-t border-border px-6 py-4">
              <Text className="mb-3 text-sm font-semibold text-muted-foreground">INSTRUCTIONS</Text>
              <View className="rounded-xl border border-border bg-card p-4">
                <Text className="text-sm leading-6 text-foreground">
                  • Lie flat on the bench with feet firmly on the ground{'\n'}• Grip the bar
                  slightly wider than shoulder-width{'\n'}• Lower the bar to mid-chest with control
                  {'\n'}• Press back up explosively{'\n'}• Keep your back flat and core engaged
                </Text>
              </View>
            </View>

            {/* Actions */}
            {onRemove && (
              <View className="border-t border-border px-6 py-6">
                <TouchableOpacity
                  onPress={onRemove}
                  className="h-14 items-center justify-center rounded-2xl border border-red-600/20 bg-red-600/10 shadow-md"
                  accessible
                  accessibilityLabel="Remove exercise from workout"
                  accessibilityRole="button">
                  <Text className="text-base font-bold uppercase tracking-wider text-red-500">
                    Delete Exercise
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
