import React, { useState, useEffect } from 'react';
import {
  View,
  Modal,
  Dimensions,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
  TouchableOpacity,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { X, RotateCw, Check, Maximize2 } from 'lucide-react-native';
import { Text } from './ui/text';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CROP_SIZE = SCREEN_WIDTH * 0.8;
const MASK_RADIUS = CROP_SIZE / 2;

interface ImageCropperProps {
  isVisible: boolean;
  imageUri: string | null;
  onCancel: () => void;
  onCropComplete: (croppedUri: string) => void;
}

export function ImageCropper({
  isVisible,
  imageUri,
  onCancel,
  onCropComplete,
}: ImageCropperProps) {
  const [loading, setLoading] = useState(false);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [rotation, setRotation] = useState(0);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  useEffect(() => {
    if (!imageUri) return;

    scale.value = 1;
    savedScale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
    setRotation(0);

    RNImage.getSize(imageUri, (w: number, h: number) => {
      setImageSize({ width: w, height: h });
    });
  }, [imageUri, isVisible]);

  const pinchGesture = Gesture.Pinch()
    .onUpdate(e => {
      scale.value = savedScale.value * e.scale;
    })
    .onEnd(() => {
      if (scale.value < 1) {
        scale.value = withSpring(1);
        savedScale.value = 1;
      } else {
        savedScale.value = scale.value;
      }
    });

  const panGesture = Gesture.Pan()
    .onUpdate(e => {
      translateX.value = savedTranslateX.value + e.translationX;
      translateY.value = savedTranslateY.value + e.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const gesture = Gesture.Simultaneous(pinchGesture, panGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
      { rotate: `${rotation}deg` },
    ],
  }));

  const handleRotate = () => {
    setRotation(prev => (prev + 90) % 360);
  };

  const handleSave = async () => {
    if (!imageUri || imageSize.width === 0) return;

    try {
      setLoading(true);

      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          { rotate: rotation },
          {
            crop: {
              originX: 0,
              originY: 0,
              width: imageSize.width,
              height: imageSize.width,
            },
          },
          { resize: { width: 500, height: 500 } },
        ],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );

      onCropComplete(result.uri);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={isVisible} transparent animationType="slide">
      <View className="flex-1 bg-black">
        {/* Header */}
        <View
          className="flex-row items-center justify-between px-6 pb-4 pt-14"
          style={{ zIndex: 10 }}
        >
          <TouchableOpacity onPress={onCancel}>
            <X size={28} color="white" />
          </TouchableOpacity>

          <Text className="text-lg font-bold text-white">Edit Photo</Text>

          <TouchableOpacity onPress={handleSave} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Check size={28} color="#0070F0" />
            )}
          </TouchableOpacity>
        </View>

        {/* Crop Area */}
        <View className="flex-1 items-center justify-center">
          <View
            style={{ width: SCREEN_WIDTH, height: SCREEN_WIDTH }}
            className="overflow-hidden items-center justify-center"
          >
            <GestureHandlerRootView style={{ flex: 1, width: '100%' }}>
              <GestureDetector gesture={gesture}>
                <Animated.View
                  pointerEvents="box-only"
                  style={[StyleSheet.absoluteFill, animatedStyle]}
                >
                  {imageUri && (
                    <Image
                      source={{ uri: imageUri }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="contain"
                    />
                  )}
                </Animated.View>
              </GestureDetector>
            </GestureHandlerRootView>

            {/* Mask */}
            <View
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
              className="items-center justify-center"
            >
              <View
                style={{
                  width: CROP_SIZE,
                  height: CROP_SIZE,
                  borderRadius: MASK_RADIUS,
                  borderWidth: 2,
                  borderColor: 'rgba(255,255,255,0.5)',
                  shadowColor: '#000',
                  shadowOpacity: 1,
                  shadowRadius: 1000,
                }}
              />
            </View>
          </View>

          <Text className="mt-8 px-10 text-center text-sm text-zinc-500">
            Pinch to zoom and drag to position your photo
          </Text>
        </View>

        {/* Footer */}
        <View className="flex-row items-center justify-center gap-12 pb-14">
          <TouchableOpacity
            onPress={handleRotate}
            className="h-14 w-14 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900"
          >
            <RotateCw size={24} color="white" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              scale.value = withSpring(1);
              translateX.value = withSpring(0);
              translateY.value = withSpring(0);
            }}
            className="h-14 w-14 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900"
          >
            <Maximize2 size={24} color="white" />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const RNImage = require('react-native').Image;
