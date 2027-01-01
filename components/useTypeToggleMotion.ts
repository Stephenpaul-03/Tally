import React from "react";
import { Gesture } from "react-native-gesture-handler";
import { cancelAnimation, Easing, runOnJS, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useMotionEnabled } from "@/components/animations/Motion";
import type { TransactionType } from "@/utils/Types";

const transactionTypes = ["expense", "income"] as const;

export function useTypeToggleMotion(value: TransactionType, onChange: (type: TransactionType) => void, settleDuration = 145) {
  return useBinaryToggleMotion(value, onChange, transactionTypes, settleDuration);
}

export function useBinaryToggleMotion<T extends string>(
  value: T, onChange: (value: T) => void, options: readonly [T, T], settleDuration = 145,
) {
  const motionEnabled = useMotionEnabled();
  const index = value === options[1] ? 1 : 0;
  const progress = useSharedValue(index);
  const selected = useSharedValue(index);
  const duration = motionEnabled ? settleDuration : 0;
  const change = React.useRef(onChange);
  React.useLayoutEffect(() => { change.current = onChange; }, [onChange]);
  const apply = React.useCallback((next: number) => {
    change.current(options[next === 1 ? 1 : 0]);
  }, [options]);
  const select = React.useCallback((option: T) => {
    const next = option === options[1] ? 1 : 0;
    selected.value = next;
    progress.value = withTiming(next, { duration, easing: Easing.out(Easing.quad) });
    if (next !== index) apply(next);
  }, [apply, duration, index, options, progress, selected]);

  React.useEffect(() => {
    // Taps and gestures start the snap themselves. Only sync external changes.
    if (selected.value === index) return;
    selected.value = index;
    progress.value = withTiming(index, { duration, easing: Easing.out(Easing.quad) });
  }, [duration, index, progress, selected]);

  return React.useMemo(() => ({ apply, duration, progress, select, selected }), [apply, duration, progress, select, selected]);
}

export type TypeToggleMotion = ReturnType<typeof useTypeToggleMotion>;

export function useTypeTogglePan(
  { apply, duration, progress, selected }: Pick<TypeToggleMotion, "apply" | "duration" | "progress" | "selected">,
  distance: SharedValue<number>,
  page = false,
  enabled = true,
  pagePan?: ReturnType<typeof Gesture.Pan>,
) {
  const origin = useSharedValue(0);
  const dragging = useSharedValue(false);
  const direction = page ? -1 : 1;
  const threshold = page ? 0.34 : 0.5;
  const activation = page ? 6 : 3;
  return React.useMemo(() => {
    const pan = Gesture.Pan()
      .enabled(enabled)
      .activeOffsetX([-activation, activation])
      .failOffsetY([-12, 12])
      .onStart(() => {
        cancelAnimation(progress);
        origin.value = progress.value;
        dragging.value = true;
      })
      .onUpdate(({ translationX }) => {
        progress.value = Math.min(1, Math.max(0, origin.value + direction * translationX / Math.max(1, distance.value)));
      })
      .onEnd(({ velocityX }, success) => {
        if (!success) return;
        dragging.value = false;
        const projected = progress.value + direction * velocityX * 0.1 / Math.max(1, distance.value);
        const previous = selected.value;
        const boundary = previous === 0 ? threshold : 1 - threshold;
        const next = projected >= boundary ? 1 : 0;
        progress.value = withTiming(next, { duration, easing: Easing.out(Easing.quad) }, finished => {
          if (!finished || next === selected.value) return;
          selected.value = next;
          runOnJS(apply)(next);
        });
      })
      .onFinalize(() => {
        if (!dragging.value) return;
        dragging.value = false;
        progress.value = withTiming(selected.value, { duration, easing: Easing.out(Easing.quad) });
      });
    return pagePan ? pan.blocksExternalGesture(pagePan) : pan;
  }, [activation, apply, direction, distance, dragging, duration, enabled, origin, pagePan, progress, selected, threshold]);
}
