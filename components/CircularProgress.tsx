import React from "react";
import { Animated, View, ViewStyle, Text } from "react-native";
import Svg, { Path, G } from "react-native-svg";

interface DashedConfig {
  width: number;
  gap: number;
}

interface RenderCapParams {
  center: { x: number; y: number };
}

interface CircularProgressProps {
  style?: ViewStyle | ViewStyle[];
  size: number | Animated.Value;
  fill: number;
  width: number;
  backgroundWidth?: number;
  tintColor?: string;
  tintTransparency?: boolean;
  backgroundColor?: string;
  rotation?: number;
  lineCap?: "butt" | "round" | "square";
  fillLineCap?: "butt" | "round" | "square";
  arcSweepAngle?: number;
  children?: (fill: number) => React.ReactNode;
  childrenContainerStyle?: ViewStyle;
  padding?: number;
  renderCap?: (params: RenderCapParams) => React.ReactNode;
  dashedBackground?: DashedConfig;
  dashedTint?: DashedConfig;
}

export default class CircularProgress extends React.PureComponent<CircularProgressProps> {
  static defaultProps: Partial<CircularProgressProps> = {
    tintColor: "rgb(59 130 246)",       // Tailwind blue-500
    backgroundColor: "rgb(229 231 235)", // Tailwind gray-200
    tintTransparency: true,
    rotation: 90,
    lineCap: "butt",
    arcSweepAngle: 360,
    padding: 0,
    dashedBackground: { width: 0, gap: 0 },
    dashedTint: { width: 0, gap: 0 },
  };

  private polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: centerX + radius * Math.cos(angleInRadians),
      y: centerY + radius * Math.sin(angleInRadians),
    };
  }

  private circlePath(x: number, y: number, radius: number, startAngle: number, endAngle: number) {
    const start = this.polarToCartesian(x, y, radius, endAngle * 0.9999999);
    const end = this.polarToCartesian(x, y, radius, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

    return ["M", start.x, start.y, "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y].join(" ");
  }

  private clampFill(fill: number) {
    return Math.min(100, Math.max(0, fill));
  }

  render() {
    const {
      size,
      width,
      backgroundWidth,
      tintColor,
      tintTransparency,
      backgroundColor,
      style,
      rotation,
      lineCap,
      fillLineCap = lineCap,
      arcSweepAngle,
      fill,
      children,
      childrenContainerStyle,
      padding = 0,
      renderCap,
      dashedBackground = { width: 0, gap: 0 },
      dashedTint = { width: 0, gap: 0 },
    } = this.props;

    const maxWidthCircle = backgroundWidth ? Math.max(width, backgroundWidth) : width;
    const sizeWithPadding = (size as number) / 2 + padding / 2;
    const radius = (size as number) / 2 - maxWidthCircle / 2 - padding / 2;

    const currentFillAngle = (arcSweepAngle! * this.clampFill(fill)) / 100;
    const backgroundPath = this.circlePath(
      sizeWithPadding,
      sizeWithPadding,
      radius,
      tintTransparency ? 0 : currentFillAngle,
      arcSweepAngle!
    );
    const circlePath = this.circlePath(sizeWithPadding, sizeWithPadding, radius, 0, currentFillAngle);
    const coordinate = this.polarToCartesian(sizeWithPadding, sizeWithPadding, radius, currentFillAngle);
    const cap = renderCap ? renderCap({ center: coordinate }) : null;

    const offset = (size as number) - maxWidthCircle * 2;

    const localChildrenContainerStyle: ViewStyle = {
      position: "absolute",
      left: maxWidthCircle + padding / 2,
      top: maxWidthCircle + padding / 2,
      width: offset,
      height: offset,
      borderRadius: offset / 2,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      ...(childrenContainerStyle || {}),
    };

    const strokeDasharrayTint =
      dashedTint.gap > 0 ? Object.values(dashedTint).map((value) => parseInt(String(value), 10)) : undefined;

    const strokeDasharrayBackground =
      dashedBackground.gap > 0
        ? Object.values(dashedBackground).map((value) => parseInt(String(value), 10))
        : undefined;

    return (
      <View style={style} className="items-center justify-center">
        <Svg width={(size as number) + padding} height={(size as number) + padding}>
          <G rotation={rotation!} originX={(size as number + padding) / 2} originY={(size as number + padding) / 2}>
            {backgroundColor && (
              <Path
                d={backgroundPath}
                stroke={backgroundColor}
                strokeWidth={backgroundWidth || width}
                strokeLinecap={lineCap}
                strokeDasharray={strokeDasharrayBackground}
                fill="transparent"
              />
            )}
            {fill > 0 && (
              <Path
                d={circlePath}
                stroke={tintColor}
                strokeWidth={width}
                strokeLinecap={fillLineCap}
                strokeDasharray={strokeDasharrayTint}
                fill="transparent"
              />
            )}
            {cap}
          </G>
        </Svg>

        {children && (
          <View style={localChildrenContainerStyle} className="items-center justify-center">
            {children(fill)}
          </View>
        )}
      </View>
    );
  }
}
