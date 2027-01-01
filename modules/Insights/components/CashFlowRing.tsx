import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, type SharedValue } from "react-native-reanimated";
import { AmbientGlow } from "@/components/AmbientGlow";

export type RingSector = { start: number; sweep: number; color: string };

export function CashFlowRing({ expense, income, progress, drawProgress, size, isIncome, onSelect }: {
  expense: RingSector[];
  income: RingSector[];
  progress: SharedValue<number>;
  drawProgress: SharedValue<number>;
  size: number;
  isIncome: boolean;
  onSelect: (index: number) => void;
}) {
  const count = Math.max(expense.length, income.length);
  const empty = (color: string): RingSector => ({ start: 0, sweep: 0, color });
  const pairs = Array.from({ length: count }, (_, index) => ({
    from: expense[index] ?? empty(income[index].color),
    to: income[index] ?? empty(expense[index].color),
  }));
  return <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={({ nativeEvent: { locationX, locationY } }) => {
    if (drawProgress.value < 0.98) return;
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
      {pairs.map(({ from, to }, index) => (
        <RingLight key={`light:${index}`} size={size} progress={progress} drawProgress={drawProgress} from={from} to={to} />
      ))}
      {pairs.map(({ from, to }, index) => (
        <RingSlice key={index} size={size} progress={progress} drawProgress={drawProgress} from={from} to={to} />
      ))}
    </View>
  </Pressable>;
}

type SliceProps = { from: RingSector; to: RingSector; progress: SharedValue<number>; drawProgress: SharedValue<number>; size: number };

function RingLight({ from, to, progress, drawProgress, size }: SliceProps) {
  const samples = Math.max(1, Math.ceil(Math.max(from.sweep, to.sweep) / 22));
  const radius = size * 0.4425;
  const spreadDistance = Math.min(size / 2 * 0.16, 6 + Math.max(from.sweep, to.sweep) * 0.8);
  const light = useDerivedValue(() => {
    const p = progress.value;
    const draw = drawProgress.value;
    return {
      start: (from.start + (to.start - from.start) * p) * draw,
      sweep: (from.sweep + (to.sweep - from.sweep) * p) * draw,
    };
  });
  return <>{Array.from({ length: samples }, (_, index) => (
    <LightPoint key={index} fraction={(index + 0.5) / samples} samples={samples} center={size / 2} radius={radius}
      light={light} fromColor={from.color} toColor={to.color} progress={progress} spreadDistance={spreadDistance} />
  ))}</>;
}

function LightPoint({ fraction, samples, center, radius, light, fromColor, toColor, progress, spreadDistance }: {
  fraction: number;
  samples: number;
  center: number;
  radius: number;
  light: SharedValue<{ start: number; sweep: number }>;
  fromColor: string;
  toColor: string;
  progress: SharedValue<number>;
  spreadDistance: number;
}) {
  const style = useAnimatedStyle(() => {
    const { start, sweep } = light.value;
    const angle = (start + sweep * fraction) * Math.PI / 180;
    return {
      left: center + Math.sin(angle) * radius - 2,
      top: center - Math.cos(angle) * radius - 2,
      opacity: 0.32 * Math.min(1, sweep / (samples * 14)),
    };
  });
  return <AmbientGlow fromColor={fromColor} toColor={toColor} progress={progress}
    blurRadius={center * 0.34} spreadDistance={spreadDistance} style={[styles.light, style]} />;
}

function RingSlice({ from, to, progress, drawProgress, size }: {
  from: RingSector;
  to: RingSector;
  progress: SharedValue<number>;
  drawProgress: SharedValue<number>;
  size: number;
}) {
  const half = size / 2;
  const stroke = size * 0.115;
  const radius = half - stroke / 2;
  const slice = useDerivedValue(() => {
    const p = progress.value;
    const draw = drawProgress.value;
    const total = (from.sweep + (to.sweep - from.sweep) * p) * draw;
    return {
      ...sliceGeometry((from.start + (to.start - from.start) * p) * draw, total, stroke, radius),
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
  const leading = useAnimatedStyle(() => capStyle(slice.value, radius, half, false));
  const trailing = useAnimatedStyle(() => capStyle(slice.value, radius, half, true));
  const fullRing = useAnimatedStyle(() => ({
    opacity: slice.value.full ? 1 : 0,
    borderColor: slice.value.color,
  }));
  return <>
    <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: half, borderWidth: stroke }, fullRing]} />
    {[[first, clipFirst], [second, clipSecond]].map(([rotation, clip], index) => (
      <Animated.View key={index} style={[StyleSheet.absoluteFill, rotation]}>
        <View style={{ position: "absolute", left: half, width: half, height: size, overflow: "hidden" }}>
          <Animated.View style={[{ position: "absolute", left: -half, width: size, height: size }, clip]}>
            <View style={{ position: "absolute", left: half, width: half, height: size, overflow: "hidden" }}>
              <Animated.View style={[{ position: "absolute", borderRadius: half }, paint]} />
            </View>
          </Animated.View>
        </View>
      </Animated.View>
    ))}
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
  radius: number, center: number, end: boolean) {
  "worklet";
  const angle = (slice.angle + (end ? slice.sweep : 0)) * Math.PI / 180;
  const r = slice.thickness / 2;
  return {
    width: r * 2, height: r * 2, borderRadius: r,
    left: center + Math.sin(angle) * radius - r, top: center - Math.cos(angle) * radius - r,
    backgroundColor: slice.color, opacity: slice.full ? 0 : slice.opacity,
  };
}

const styles = StyleSheet.create({
  cap: { position: "absolute" },
  light: { position: "absolute", width: 4, height: 4, borderRadius: 2 },
});
