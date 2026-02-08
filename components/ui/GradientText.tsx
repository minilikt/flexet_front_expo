import React from 'react';
import { View, StyleSheet, TextProps } from 'react-native';
import Svg, {
    Text as SvgText,
    Defs,
    LinearGradient,
    Stop
} from 'react-native-svg';

interface GradientTextProps extends TextProps {
    colors?: readonly [string, string, ...string[]];
    start?: { x: number; y: number };
    end?: { x: number; y: number };
    center?: boolean;
}

/**
 * A reusable component for rendering text with a linear gradient using SVG.
 * High compatibility with New Architecture (Fabric) and Expo 54.
 */
export const GradientText = ({
    colors = ['#3B82F6', '#2DD4BF'],
    start = { x: 0, y: 0 },
    end = { x: 1, y: 0 },
    children,
    style,
    center = true,
    ...props
}: GradientTextProps) => {
    // Extract essential styles for SVG Text
    const flattenedStyle = StyleSheet.flatten(style);
    const fontSize = (flattenedStyle?.fontSize as number) || 24;
    const fontWeight = flattenedStyle?.fontWeight || 'bold';

    // Use fontSize as the container height to provide a reliable baseline anchor for flex layout
    const height = fontSize + 6;

    const textContent = typeof children === 'string' ? children : '';

    return (
        <View style={[{ height, overflow: 'visible' }, style as any]}>
            <Svg height={fontSize * 1.5} width="100%">
                <Defs>
                    <LinearGradient
                        id="textGradient"
                        x1={`${start.x * 100}%`}
                        y1={`${start.y * 100}%`}
                        x2={`${end.x * 100}%`}
                        y2={`${end.y * 100}%`}
                    >
                        {colors.map((color, index) => (
                            <Stop
                                key={index}
                                offset={`${(index / (colors.length - 1)) * 100}%`}
                                stopColor={color}
                            />
                        ))}
                    </LinearGradient>
                </Defs>
                <SvgText
                    fill="url(#textGradient)"
                    fontSize={fontSize}
                    fontWeight={fontWeight}
                    x={center ? "50%" : "0"}
                    y={fontSize}
                    textAnchor={center ? "middle" : "start"}
                    alignmentBaseline="baseline"
                >
                    {textContent}
                </SvgText>
            </Svg>
        </View>
    );
};
