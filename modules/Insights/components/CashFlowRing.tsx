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
      const slice = sliceGeometry(segment.start, segment.sweep);
      const relative = (angle - slice.angle + 360) % 360;
      return Math.abs(distance - radius) <= stroke / 2 && relative <= slice.sweep;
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
  const slice = useDerivedValue(() => {
    const p = progress.value;
    const total = from.sweep + (to.sweep - from.sweep) * p;
    return {
      ...sliceGeometry(from.start + (to.start - from.start) * p, total),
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
  const paint = useAnimatedStyle(() => ({ borderColor: slice.value.color, opacity: slice.value.opacity }));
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
              <Animated.View style={[{ position: "absolute", left: -half, width: size, height: size,
                borderRadius: half, borderWidth: stroke }, paint]} />
            </View>
          </Animated.View>
        </View>
      </Animated.View>
    ))}
  </>;
}

function sliceGeometry(start: number, total: number) {
  "worklet";
  const full = total > 359.99;
  const inset = full ? 0 : Math.min(2, total * 0.2);
  return { angle: start + inset, sweep: total - 2 * inset, full };
}
