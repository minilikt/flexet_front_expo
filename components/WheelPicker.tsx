import * as React from 'react';
import {
    Animated,
    FlatList,
    NativeScrollEvent,
    NativeSyntheticEvent,
    View,
} from 'react-native';
import { Text } from './ui/text';
import { cn } from '@/lib/utils';

interface WheelPickerProps {
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
    height?: number;
    itemHeight?: number;
    unit?: string;
}

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

export function WheelPicker({
    value,
    min,
    max,
    onChange,
    height = 250,
    itemHeight = 60,
    unit,
}: WheelPickerProps) {
    const data = React.useMemo(() =>
        Array.from({ length: max - min + 1 }, (_, i) => min + i),
        [min, max]
    );

    const scrollY = React.useRef(new Animated.Value(0)).current;
    const flatListRef = React.useRef<FlatList>(null);

    // Initial scroll to the current value
    React.useEffect(() => {
        const index = value - min;
        if (index >= 0 && index < data.length) {
            // Small delay to ensure FlatList is ready
            setTimeout(() => {
                flatListRef.current?.scrollToOffset({
                    offset: index * itemHeight,
                    animated: false,
                });
            }, 50);
        }
    }, []);

    React.useEffect(() => {
        const listener = scrollY.addListener(({ value: y }) => {
            const index = Math.round(y / itemHeight);
            const newValue = data[index];
            if (newValue !== undefined && newValue !== value) {
                console.log('[DEBUG] WheelPicker real-time update:', newValue);
                onChange(newValue);
            }
        });
        return () => scrollY.removeListener(listener);
    }, [data, itemHeight, value, onChange]);

    const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const y = event.nativeEvent.contentOffset.y;
        const index = Math.round(y / itemHeight);
        const newValue = data[index];
        console.log('[DEBUG] WheelPicker final snap value:', newValue);
        if (newValue !== undefined && newValue !== value) {
            onChange(newValue);
        }
    };

    const renderItem = ({ item, index }: { item: number; index: number }) => {
        const inputRange = [
            (index - 2) * itemHeight,
            (index - 1) * itemHeight,
            index * itemHeight,
            (index + 1) * itemHeight,
            (index + 2) * itemHeight,
        ];

        const scale = scrollY.interpolate({
            inputRange,
            outputRange: [0.7, 0.85, 1.2, 0.85, 0.7],
            extrapolate: 'clamp',
        });

        const opacity = scrollY.interpolate({
            inputRange,
            outputRange: [0.2, 0.5, 1, 0.5, 0.2],
            extrapolate: 'clamp',
        });

        const isSelected = item === value;

        return (
            <Animated.View
                style={{
                    height: itemHeight,
                    transform: [{ scale }],
                    opacity,
                }}
                className="items-center justify-center"
            >
                <View className="flex-row items-baseline">
                    <Text
                        className={cn(
                            "font-poppins text-white",
                            isSelected ? "font-bold" : "font-medium"
                        )}
                        style={{ fontSize: isSelected ? 32 : 24 }}
                    >
                        {item}
                    </Text>
                    {isSelected && unit && (
                        <Text className="ml-1 font-poppins text-[14px] font-normal text-white/70">
                            {unit}
                        </Text>
                    )}
                </View>
            </Animated.View>
        );
    };

    const topSpacer = (height - itemHeight) / 2;
    const bottomSpacer = (height - itemHeight) / 2;

    return (
        <View style={{ height, width: '100%' }} className="relative items-center justify-center">
            {/* Selection indicators - Gradient-like borders */}
            <View
                pointerEvents="none"
                style={{
                    height: 2,
                    width: 100,
                    backgroundColor: '#0070F0',
                    position: 'absolute',
                    top: topSpacer,
                    opacity: 0.5,
                    borderRadius: 1,
                }}
            />
            <View
                pointerEvents="none"
                style={{
                    height: 2,
                    width: 100,
                    backgroundColor: '#0070F0',
                    position: 'absolute',
                    bottom: bottomSpacer,
                    opacity: 0.5,
                    borderRadius: 1,
                }}
            />

            <AnimatedFlatList
                ref={flatListRef}
                data={data}
                keyExtractor={(item: any) => item.toString()}
                renderItem={renderItem as any}
                showsVerticalScrollIndicator={false}
                snapToInterval={itemHeight}
                decelerationRate="fast"
                onMomentumScrollEnd={onMomentumScrollEnd}
                scrollEventThrottle={16}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: true }
                )}
                ListHeaderComponent={<View style={{ height: topSpacer }} />}
                ListFooterComponent={<View style={{ height: bottomSpacer }} />}
                getItemLayout={(_: any, index: number) => ({
                    length: itemHeight,
                    offset: itemHeight * index,
                    index,
                })}
            />
        </View>
    );
}
