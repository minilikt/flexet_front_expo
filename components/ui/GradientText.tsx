import React from 'react';
import { View, Text, StyleSheet, TextProps } from 'react-native';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';

interface GradientTextProps extends TextProps {
    colors?: readonly [string, string, ...string[]];
    start?: { x: number; y: number };
    end?: { x: number; y: number };
    center?: boolean;
}

/**
 * A reusable component for rendering text with a linear gradient.
 * Uses MaskedView and Expo LinearGradient for high compatibility with Android and iOS.
 */
export const GradientText = ({
    colors = ['#3B82F6', '#2DD4BF'],
    start = { x: 0, y: 0 },
    end = { x: 1, y: 0 },
    children,
    style,
    center = false,
    ...props
}: GradientTextProps) => {
    return (
        <MaskedView
            maskElement={
                <View style={styles.maskContainer}>
                    <Text
                        {...props}
                        style={[
                            style,
                            { backgroundColor: 'transparent' },
                            center && { textAlign: 'center' }
                        ]}
                    >
                        {children}
                    </Text>
                </View>
            }
        >
            <LinearGradient
                colors={colors as any}
                start={start}
                end={end}
            >
                <Text
                    {...props}
                    style={[
                        style,
                        { opacity: 0 },
                        center && { textAlign: 'center' }
                    ]}
                >
                    {children}
                </Text>
            </LinearGradient>
        </MaskedView>
    );
};

const styles = StyleSheet.create({
    maskContainer: {
        backgroundColor: 'transparent',
        flexDirection: 'row',
        alignItems: 'center',
    },
});
