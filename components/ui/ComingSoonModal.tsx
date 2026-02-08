import React from 'react';
import { View, Text, Modal, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Clock } from 'lucide-react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

interface ComingSoonModalProps {
  visible: boolean;
  onClose: () => void;
  featureName?: string;
  message?: string;
}

export default function ComingSoonModal({
  visible,
  onClose,
  featureName = 'this feature',
  message = "We're working on this feature. Stay tuned for updates.",
}: ComingSoonModalProps) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent>
      <Pressable className="flex-1 items-center justify-center bg-black/60 px-6" onPress={onClose}>
        <Animated.View
          entering={ZoomIn.duration(300)}
          exiting={FadeOut.duration(200)}
          className="w-full max-w-sm">
          <Pressable onPress={(e) => e.stopPropagation()}>
            <LinearGradient
              colors={['#0f172a', '#1e293b']}
              className="rounded-3xl border border-white/10 p-6 shadow-2xl"
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}>
              {/* Glow Effect */}
              <View className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-blue-500/20 blur-[60px]" />

              {/* Icon */}
              <View className="mb-4 items-center">
                <View className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4">
                  <Clock size={40} color="#3b82f6" strokeWidth={2} />
                </View>
              </View>

              {/* Title */}
              <Text className="mb-2 text-center text-2xl font-bold text-white">Coming Soon</Text>

              {/* Feature Name */}
              {featureName !== 'this feature' && (
                <Text className="mb-3 text-center text-sm font-semibold uppercase tracking-wider text-blue-400">
                  {featureName}
                </Text>
              )}

              {/* Message */}
              <Text className="mb-6 text-center leading-6 text-gray-300">{message}</Text>

              {/* Button */}
              <Pressable
                onPress={onClose}
                className="rounded-2xl bg-blue-600 px-6 py-3 active:bg-blue-700">
                <Text className="text-center text-base font-bold text-white">Okay</Text>
              </Pressable>
            </LinearGradient>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
