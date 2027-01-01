import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, type SharedValue } from "react-native-reanimated";

/** Diffuse shadow glow that can sit behind any component. */
export function AmbientGlow({ color, fromColor, toColor, progress, blurRadius = 28, spreadDistance = 6, style }: {
  color?: string;
  fromColor?: string;
  toColor?: string;
  progress?: SharedValue<number>;
  blurRadius?: number;
  spreadDistance?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const glow = useAnimatedStyle(() => {
    const shade = progress && fromColor && toColor
      ? interpolateColor(progress.value, [0, 1], [fromColor, toColor])
      : color ?? fromColor ?? "#ffffff";
    return {
      boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius, spreadDistance, color: shade }],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.glow, glow, style]} />;
}

const styles = StyleSheet.create({
  glow: { position: "absolute", backgroundColor: "transparent" },
});
