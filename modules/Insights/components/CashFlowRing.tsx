import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, type SharedValue } from "react-native-reanimated";

export type RingSector = { start: number; sweep: number; color: string };

export function CashFlowRing({ expense, income, progress, size, isIncome, onSelect }: {
  expense: RingSector[];
  income: RingSector[];
  progress: SharedValue<number>;
  size: number;
  isIncome: boolean;
  onSelect: (index: number) => void;
}) {
  const count = Math.max(expense.length, income.length);
  const empty = (color: string): RingSector => ({ start: 0, sweep: 0, color });
  return <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={({ nativeEvent: { locationX, locationY } }) => {
    if (Math.abs(progress.value - Number(isIncome)) > 0.01) return;
    const segments = isIncome ? income : expense;
    const stroke = size * 0.115;
    const center = size / 2;
    const radius = center - stroke / 2;
    const x = locationX - center;
    const y = locationY - center;
    const distance = Math.hypot(x, y);
    const angle = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    const index = segments.findIndex(segment => {
      if (segment.sweep <= 0) return false;
      const slice = sliceGeometry(segment.start, segment.sweep, stroke, radius);
      const relative = (angle - slice.angle + 360) % 360;
      const halfStroke = slice.thickness / 2;
      if (Math.abs(distance - radius) > halfStroke) return false;
      if (relative <= slice.sweep) return true;
      return [slice.angle, slice.angle + slice.sweep].some(endpoint => {
        const radians = endpoint * Math.PI / 180;
        return Math.hypot(x - Math.sin(radians) * radius, y + Math.cos(radians) * radius) <= halfStroke;
      });
    });
    if (index >= 0) onSelect(index);
  }}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: count }, (_, index) => (
        <RingSlice key={index} size={size} progress={progress}
          from={expense[index] ?? empty(income[index].color)}
          to={income[index] ?? empty(expense[index].color)} />
      ))}
    </View>
  </Pressable>;
}

function RingSlice({ from, to, progress, size }: {
  from: RingSector;
  to: RingSector;
  progress: SharedValue<number>;
  size: number;
}) {
  const half = size / 2;
  const stroke = size * 0.115;
  const radius = half - stroke / 2;
  const slice = useDerivedValue(() => {
    const p = progress.value;
    const total = from.sweep + (to.sweep - from.sweep) * p;
    return {
      ...sliceGeometry(from.start + (to.start - from.start) * p, total, stroke, radius),
      color: interpolateColor(p, [0, 1], [from.color, to.color]),
      opacity: Math.min(1, total / 6),
    };
  });
  const joinOverlap = 0.6;
  const first = useAnimatedStyle(() => ({
    opacity: slice.value.full ? 0 : 1,
    transform: [{ rotate: `${slice.value.angle}deg` }],
  }));
  const second = useAnimatedStyle(() => ({
    opacity: !slice.value.full && slice.value.sweep > 180 ? 1 : 0,
    transform: [{ rotate: `${slice.value.angle + 180 - joinOverlap}deg` }],
  }));
  const clipFirst = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.min(slice.value.sweep, 180) - 180}deg` }],
  }));
  const clipSecond = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.max(0, slice.value.sweep - 180 + joinOverlap) - 180}deg` }],
  }));
  const paint = useAnimatedStyle(() => {
    const inset = (stroke - slice.value.thickness) / 2;
    return {
      width: size - inset * 2, height: size - inset * 2, top: inset, left: inset - half,
      borderWidth: slice.value.thickness, borderColor: slice.value.color, opacity: slice.value.opacity,
    };
  });
  const outerGlow = useAnimatedStyle(() => arcGlow(slice.value, size, 7, 0.08));
  const innerGlow = useAnimatedStyle(() => arcGlow(slice.value, size, 3.5, 0.15));
  const leading = useAnimatedStyle(() => capStyle(slice.value, radius, half, false));
  const trailing = useAnimatedStyle(() => capStyle(slice.value, radius, half, true));
  const leadingGlow = useAnimatedStyle(() => capStyle(slice.value, radius, half, false, 6));
  const trailingGlow = useAnimatedStyle(() => capStyle(slice.value, radius, half, true, 6));
  const fullRing = useAnimatedStyle(() => ({
    opacity: slice.value.full ? 1 : 0,
    borderColor: slice.value.color,
  }));
  const fullGlow = useAnimatedStyle(() => ({
    opacity: slice.value.full ? 0.14 : 0,
    borderColor: slice.value.color,
  }));
  return <>
    <Animated.View style={[{ position: "absolute", top: -4, left: -4, width: size + 8, height: size + 8,
      borderRadius: half + 4, borderWidth: stroke + 8 }, fullGlow]} />
    <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: half, borderWidth: stroke }, fullRing]} />
    {[[first, clipFirst], [second, clipSecond]].map(([rotation, clip], index) => (
      <Animated.View key={index} style={[StyleSheet.absoluteFill, rotation]}>
        <View style={{ position: "absolute", left: half, width: half, height: size, overflow: "hidden" }}>
          <Animated.View style={[{ position: "absolute", left: -half, width: size, height: size }, clip]}>
            <View style={{ position: "absolute", left: half, width: half, height: size, overflow: "hidden" }}>
              <Animated.View style={outerGlow} />
              <Animated.View style={innerGlow} />
              <Animated.View style={[{ position: "absolute", borderRadius: half }, paint]} />
            </View>
          </Animated.View>
        </View>
      </Animated.View>
    ))}
    <Animated.View style={[styles.cap, leadingGlow]} />
    <Animated.View style={[styles.cap, trailingGlow]} />
    <Animated.View style={[styles.cap, leading]} />
    <Animated.View style={[styles.cap, trailing]} />
  </>;
}

function sliceGeometry(start: number, total: number, stroke: number, radius: number) {
  "worklet";
  const full = total > 359.99;
  const inset = full ? 0 : Math.min(10, total * 0.4);
  const capAngle = inset - Math.min(1.25, inset * 0.25);
  const thickness = full ? stroke : Math.min(stroke, 2 * radius * Math.sin(capAngle * Math.PI / 180));
  return { angle: start + inset, sweep: total - 2 * inset, thickness, full };
}

function capStyle(slice: { angle: number; sweep: number; thickness: number; color: string; opacity: number; full: boolean },
  radius: number, center: number, end: boolean, spread = 0) {
  "worklet";
  const angle = (slice.angle + (end ? slice.sweep : 0)) * Math.PI / 180;
  const r = slice.thickness / 2 + spread;
  return {
    width: r * 2, height: r * 2, borderRadius: r,
    left: center + Math.sin(angle) * radius - r, top: center - Math.cos(angle) * radius - r,
    backgroundColor: slice.color, opacity: slice.full ? 0 : slice.opacity * (spread > 0 ? 0.13 : 1),
  };
}

function arcGlow(slice: { thickness: number; color: string; opacity: number }, size: number, spread: number, alpha: number) {
  "worklet";
  const inset = (size * 0.115 - slice.thickness) / 2 - spread;
  return {
    position: "absolute" as const, width: size - inset * 2, height: size - inset * 2,
    top: inset, left: inset - size / 2, borderRadius: size / 2 - inset,
    borderWidth: slice.thickness + spread * 2, borderColor: slice.color, opacity: slice.opacity * alpha,
  };
}

const styles = StyleSheet.create({ cap: { position: "absolute" } });
