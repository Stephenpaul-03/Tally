import { useMotionEnabled } from "@/components/animations/Motion";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

export const WORKSPACE_ACTION_WIDTH = 80;
const MAX_SWIPE = WORKSPACE_ACTION_WIDTH - 8;
type Side = -1 | 0 | 1;

export type WorkspaceSwipeRowHandle = { close: () => void; openLeft: () => void; openRight: () => void };

export const WorkspaceSwipeRow = React.forwardRef<WorkspaceSwipeRowHandle, {
  children: React.ReactNode;
  leftAction: React.ReactNode;
  rightAction: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  leftColor: string;
  rightColor: string;
  onTouchStart?: () => void;
}>(function WorkspaceSwipeRow({ children, leftAction, rightAction, leftColor, rightColor, style, onTouchStart }, ref) {
  const motion = useMotionEnabled();
  const duration = motion ? 170 : 0;
  const [side, setSide] = React.useState<Side>(0);
  const offset = useSharedValue(0);
  const settledSide = useSharedValue<Side>(0);
  const origin = useSharedValue(0);
  const dragging = useSharedValue(false);

  React.useImperativeHandle(ref, () => {
    const settle = (next: Side) => {
      settledSide.value = next;
      offset.value = withTiming(next * MAX_SWIPE, { duration });
      setSide(next);
    };
    return { close: () => settle(0), openLeft: () => settle(1), openRight: () => settle(-1) };
  }, [duration, offset, settledSide]);

  const pan = React.useMemo(() => Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-12, 12])
    .onStart(() => {
      cancelAnimation(offset);
      origin.value = offset.value;
      dragging.value = true;
    })
    .onUpdate(({ translationX }) => {
      offset.value = Math.max(-MAX_SWIPE, Math.min(MAX_SWIPE, origin.value + translationX));
    })
    .onEnd(({ velocityX }, success) => {
      if (!success) return;
      dragging.value = false;
      const projected = offset.value + velocityX * 0.045;
      const next = Math.abs(projected) < MAX_SWIPE / 2 ? 0 : projected > 0 ? 1 : -1;
      settledSide.value = next;
      offset.value = withTiming(next * MAX_SWIPE, { duration });
      runOnJS(setSide)(next);
    })
    .onFinalize(() => {
      if (!dragging.value) return;
      dragging.value = false;
      offset.value = withTiming(settledSide.value * MAX_SWIPE, { duration });
    }), [dragging, duration, offset, origin, settledSide]);

  const foreground = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  const left = useAnimatedStyle(() => ({ opacity: offset.value > 0 ? 1 : 0 }));
  const right = useAnimatedStyle(() => ({ opacity: offset.value < 0 ? 1 : 0 }));
  const radius = StyleSheet.flatten(style)?.borderRadius;
  const actionWidth = WORKSPACE_ACTION_WIDTH + (typeof radius === "number" ? radius : 0);

  return (
    <View onTouchStart={onTouchStart} style={[styles.clip, style]}>
      <Animated.View style={[styles.action, styles.left, { width: actionWidth, backgroundColor: leftColor }, left]} pointerEvents={side === 1 ? "auto" : "none"}
        accessibilityElementsHidden={side !== 1} importantForAccessibility={side === 1 ? "auto" : "no-hide-descendants"}>
        {leftAction}
      </Animated.View>
      <Animated.View style={[styles.action, styles.right, { width: actionWidth, backgroundColor: rightColor }, right]} pointerEvents={side === -1 ? "auto" : "none"}
        accessibilityElementsHidden={side !== -1} importantForAccessibility={side === -1 ? "auto" : "no-hide-descendants"}>
        {rightAction}
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={foreground}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
});

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  action: { position: "absolute", top: 0, bottom: 0 },
  left: { left: 0, alignItems: "flex-start" },
  right: { right: 0, alignItems: "flex-end" },
});
