import React, { useMemo, useRef, useEffect, useState } from "react";
import { View, Animated, StyleSheet, LayoutChangeEvent, Pressable } from "react-native";
import Svg, { G, Polygon, Line, Circle, Text as SvgText } from "react-native-svg";
import { useColorScheme } from "nativewind";

interface RadarDataPoint {
  key: string;
  value: number;
}

interface RadarChartProps {
  data: RadarDataPoint[];
  maxValue?: number;
  levels?: number;
  strokeColor?: string;
  gridColor?: string;
  fillColor?: string;
  labelColor?: string;
  labelFontSize?: number;
  labelOffset?: number;
  backgroundColor?: string;
  animate?: boolean;
  animationDuration?: number;
  style?: object;
  aspectRatio?: number;
  onDataPointPress?: (pointKey: string) => void;
}

const RadarChart: React.FC<RadarChartProps> = React.memo(({
  data = [],
  maxValue = 100,
  levels = 5,
  strokeColor,
  gridColor,
  fillColor,
  labelColor,
  labelFontSize = 12,
  labelOffset = 16,
  backgroundColor = "transparent",
  animate = true,
  animationDuration = 600,
  aspectRatio = 1,
  onDataPointPress,
  style,
}) => {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  // Theme-aware defaults
  const activeStrokeColor = strokeColor || (isDark ? "#59a6ff" : "#1976D2");
  const activeGridColor = gridColor || (isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)");
  const activeFillColor = fillColor || (isDark ? "rgba(59,147,255,0.4)" : "rgba(33,150,243,0.3)");
  const activeLabelColor = labelColor || (isDark ? "#dfeeff" : "#1565C0");
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const animatedScale = useRef(new Animated.Value(animate ? 0 : 1)).current;

  useEffect(() => {
    if (animate) {
      Animated.timing(animatedScale, {
        toValue: 1,
        duration: animationDuration,
        useNativeDriver: true,
      }).start();
    }
  }, [animatedScale, animate, animationDuration]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setContainerSize({ width, height });
  };

  // Calculate chart dimensions
  const { size, half, radius } = useMemo(() => {
    const { width, height } = containerSize;
    let chartSize = Math.min(width, height);
    if (chartSize <= 0) chartSize = 100;
    const h = chartSize / 2;
    const r = h * 0.85;
    return { size: chartSize, half: h, radius: r };
  }, [containerSize]);

  const angleSlice = (2 * Math.PI) / Math.max(1, data && data.length ? data.length : 1);

  // Precompute chart elements
  const { gridPolygons, axesLines, dataPoints, labels, touchPoints } = useMemo(() => {
    if (size <= 0) return { gridPolygons: [], axesLines: [], dataPoints: "", labels: [], touchPoints: [] };

    const gridPolygons = [];
    const axesLines = [];
    const dataPoints = [];
    const labels = [];
    const touchPoints = [];

    // Grid levels
    for (let lvl = 1; lvl <= levels; lvl++) {
      const r = (radius * lvl) / levels;
      const pts = [];
      for (let i = 0; i < data.length; i++) {
        const angle = i * angleSlice - Math.PI / 2;
        const x = half + r * Math.cos(angle);
        const y = half + r * Math.sin(angle);
        if (isFinite(x) && isFinite(y)) {
          pts.push(`${x},${y}`);
        }
      }
      if (pts.length > 0) {
        gridPolygons.push(pts.join(" "));
      }
    }

    // Axes lines
    for (let i = 0; i < data.length; i++) {
      const angle = i * angleSlice - Math.PI / 2;
      const x = half + radius * Math.cos(angle);
      const y = half + radius * Math.sin(angle);
      if (isFinite(x) && isFinite(y)) {
        axesLines.push({ x, y });
      }
    }

    // Data points and touch points
    const safeMaxValue = maxValue > 0 ? maxValue : 1;
    for (let i = 0; i < data.length; i++) {
      const value = Math.max(0, Math.min(safeMaxValue, data[i].value ?? 0));
      const r = (value / safeMaxValue) * radius;
      const angle = i * angleSlice - Math.PI / 2;
      const x = half + r * Math.cos(angle);
      const y = half + r * Math.sin(angle);

      if (isFinite(x) && isFinite(y)) {
        dataPoints.push(`${x},${y}`);
        // Store touch points for interaction
        touchPoints.push({
          key: data[i].key,
          x,
          y,
          angle,
          value
        });
      }
    }

    // Labels
    for (let i = 0; i < data.length; i++) {
      const angle = i * angleSlice - Math.PI / 2;
      const x = half + (radius + labelOffset) * Math.cos(angle);
      const y = half + (radius + labelOffset) * Math.sin(angle);

      if (isFinite(x) && isFinite(y)) {
        let anchor: "start" | "middle" | "end" = "middle";
        if (Math.cos(angle) > 0.3) anchor = "start";
        else if (Math.cos(angle) < -0.3) anchor = "end";
        labels.push({ x, y, label: data[i].key, anchor });
      }
    }

    return {
      gridPolygons,
      axesLines,
      dataPoints: dataPoints.join(" "),
      labels,
      touchPoints
    };
  }, [data, size, half, radius, angleSlice, levels, maxValue, labelOffset]);

  const svgStyle = {
    transform: [{ scale: animatedScale }],
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor, aspectRatio },
        style
      ]}
      onLayout={handleLayout}
    >
      {size > 0 && (
        <Animated.View style={[styles.center, svgStyle]}>
          <Svg width={size} height={size}>
            <G>
              {/* Grid rings */}
              {gridPolygons.map((pts, idx) => (
                <Polygon
                  key={`grid-${idx}`}
                  points={pts}
                  fill="none"
                  stroke={activeGridColor}
                  strokeWidth={1}
                />
              ))}

              {/* Axes */}
              {axesLines.map((line, i) => (
                <Line
                  key={`axis-${i}`}
                  x1={half}
                  y1={half}
                  x2={line.x}
                  y2={line.y}
                  stroke={activeGridColor}
                  strokeWidth={1}
                />
              ))}

              {/* Center dot */}
              <Circle cx={half} cy={half} r={2} fill={activeGridColor} />

              {/* Data shape */}
              <Polygon
                points={dataPoints}
                fill={activeFillColor}
                stroke={activeStrokeColor}
                strokeWidth={2}
                opacity={0.95}
              />
            </G>

            {/* Labels */}
            {labels.map((l, idx) => (
              <SvgText
                key={`label-${idx}`}
                x={l.x}
                y={l.y}
                fontSize={labelFontSize}
                fill={activeLabelColor}
                textAnchor={l.anchor}
                alignmentBaseline="middle"
              >
                {l.label}
              </SvgText>
            ))}
          </Svg>

          {/* Touch targets for data points */}
          {touchPoints.map((point, index) => (
            <Pressable
              key={`touch-${index}`}
              style={{
                position: 'absolute',
                left: point.x - 15,
                top: point.y - 15,
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: 'transparent',
              }}
              onPress={() => onDataPointPress && onDataPointPress(point.key)}
            />
          ))}
        </Animated.View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 100,
    minHeight: 100,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default RadarChart;