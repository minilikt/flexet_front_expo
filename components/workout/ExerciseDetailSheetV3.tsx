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
import { X, Flame, Clock, Layers, ChevronRight, Info } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { cn } from '@/lib/utils';

interface ExerciseDetailSheetV3Props {
  isVisible: boolean;
  onClose: () => void;
  onRemove?: () => void;
  showRemove?: boolean;
  exercise: any;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.8;

export function ExerciseDetailSheetV3({
  isVisible,
  onClose,
  onRemove,
  showRemove = true,
  exercise,
}: ExerciseDetailSheetV3Props) {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          damping: 25,
          stiffness: 100,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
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

  const title = exercise.title || exercise.name || 'Exercise';
  const day = exercise.day || 'N/A';
  const calories = exercise.calories || '120';
  const duration = exercise.duration || '60';
  const sets = exercise.exerciseCount || exercise.totalSets || '0';
  const imageUrlFallback = 'https://api.builder.io/api/v1/image/assets/TEMP/9b56fbbf630de01e3ea216c45355184a5e633abd?width=485';
  const imageUrl = exercise.image || exercise.gifUrl || imageUrlFallback;
  const imageDisplay = typeof imageUrl === 'string' ? { uri: imageUrl } : imageUrl;

  // Extract muscles - prioritizing "primary_muscles" if they exist separately
  const rawMuscles = exercise.primary_muscles || exercise.primaryMuscles || exercise.muscles || [];
  const equipmentList = exercise.equipment?.map((e: any) => e.name || e).join(', ') || 'None';

  // Robust data processing for real-time hydration
  const targetMuscles = Array.isArray(rawMuscles)
    ? rawMuscles
      .map((m: any) => {
        if (typeof m === 'string') return m;
        // Robust handling for various muscle data structures
        return m.muscle?.name || m.name || m.muscle_name || m.display_name || null;
      })
      .filter(Boolean)
    : [];

  // [DEBUG] ExerciseDetailSheetV3 data check
  // console.log('[DEBUG] ExerciseDetailSheetV3 - Title:', title, 'Image:', imageUrl, 'Muscles:', targetMuscles);

  const rawInstructions = exercise.instructions || [];
  const instructionsList = Array.isArray(rawInstructions)
    ? rawInstructions
    : typeof rawInstructions === 'string'
      ? rawInstructions.split('\n').filter((l) => l.trim())
      : [];

  return (
    <Modal visible={isVisible} transparent animationType="none" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        {/* Backdrop Blur-like effect */}
        <Pressable onPress={onClose} className="absolute inset-0 bg-black/40">
          <Animated.View style={{ opacity: opacityAnim, flex: 1 }} />
        </Pressable>

        {/* Main Sheet */}
        <Animated.View
          style={{
            transform: [{ translateY: slideAnim }],
            height: SHEET_HEIGHT,
          }}
          className="overflow-hidden rounded-t-[40px] bg-card shadow-2xl">
          {/* Header Image Section */}
          <View className="relative h-64 w-full bg-zinc-900">
            <Image
              source={imageDisplay}
              style={{ width: '100%', height: '100%' }}
              contentFit="contain"
              transition={1000}
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.8)']}
              className="absolute inset-0"
            />

            {/* Control Buttons */}
            <View className="absolute left-6 right-6 top-6 flex-row items-center justify-between">
              <TouchableOpacity
                onPress={onClose}
                className="rounded-full border border-white/20 bg-black/50 p-2">
                <X size={24} color="#FFF" />
              </TouchableOpacity>
              {showRemove && (
                <View className="rounded-full bg-primary px-3 py-1">
                  <TouchableOpacity onPress={onRemove}>
                    <Text className="text-xs font-bold uppercase text-primary-foreground">
                      Remove
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <View className="absolute bottom-6 left-8">
              <Text className="text-3xl font-bold text-primary">{title}</Text>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 60 }}
            className="flex-1 px-6 pt-6">
            {/* Bento Grid Stats */}
            <View className="mb-8 flex-row flex-wrap gap-3 bg-background">
              <StatCard
                icon={<Flame size={20} color="#0070f0" />}
                value={calories}
                label="Kcal"
                color="bg-blue-500/10"
              />
              <StatCard
                icon={<Clock size={20} color="#0070d0" />}
                value={`${duration}s`}
                label="Time"
                color="bg-blue-500/10"
              />
              <StatCard
                icon={<Layers size={20} color="#0070f0" />}
                value={sets}
                label="Sets"
                color="bg-blue-500/10"
              />
            </View>

            {/* Muscle Info Section */}
            <SectionHeader title="PRIMARY MUSCLES" icon={<Info size={16} />} />
            <View className="mb-8 flex-row flex-wrap gap-2">
              {targetMuscles.length > 0 ? (
                targetMuscles.map((muscle: string) => (
                  <View
                    key={muscle}
                    className="rounded-2xl border border-border bg-muted px-4 py-2">
                    <Text className="text-xs font-semibold text-foreground">{muscle}</Text>
                  </View>
                ))
              ) : (
                <Text className="text-xs italic text-muted-foreground">
                  No target muscles listed
                </Text>
              )}
            </View>

            {/* Instructions */}
            <SectionHeader title="INSTRUCTIONS" />
            <View className="mb-8 rounded-3xl border border-border bg-muted/50 p-6">
              {instructionsList.length > 0 ? (
                instructionsList.map((step: string, idx: number) => (
                  <View key={idx} className="mb-4 flex-row last:mb-0">
                    <View className="mr-3 mt-1 h-6 w-6 items-center justify-center rounded-full bg-primary/20">
                      <Text className="text-xs font-bold text-primary">{idx + 1}</Text>
                    </View>
                    <Text className="flex-1 text-sm leading-6 text-foreground/80">
                      {typeof step === 'string'
                        ? step.replace(/^\d+\.\s*/, '')
                        : 'Invalid instruction step'}
                    </Text>
                  </View>
                ))
              ) : (
                <Text className="text-sm italic text-muted-foreground">
                  No instructions available
                </Text>
              )}
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

function StatCard({
  icon,
  value,
  label,
  color,
}: {
  icon: any;
  value: any;
  label: string;
  color: string;
}) {
  return (
    <View
      className={cn('min-w-[30%] flex-1 rounded-3xl border border-border p-4 shadow-sm', color)}>
      <View className="mb-2">{icon}</View>
      <Text className="text-xl font-black text-foreground">{value}</Text>
      <Text className="text-xs uppercase tracking-tighter text-muted-foreground">{label}</Text>
    </View>
  );
}

function SectionHeader({ title, icon }: { title: string; icon?: any }) {
  return (
    <View className="mb-4 flex-row items-center gap-2">
      <Text className="text-xs font-black uppercase tracking-widest text-muted-foreground">
        {title}
      </Text>
      {icon && <View className="opacity-50">{icon}</View>}
    </View>
  );
}
