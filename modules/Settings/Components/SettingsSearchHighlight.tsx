import React from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useTheme } from "react-native-paper";
import { useMotionEnabled } from "@/components/animations/Motion";
import { withOpacity } from "@/utils/color-helpers";
import { SettingsSearchDestinationReady, useSettingsSearchFocus } from "./SettingsSearchFocus";

type MeasurableScrollView = ScrollView & { getInnerViewRef?: () => View | null };

export function SettingsSearchHighlight({ target, scrollRef, children }: {
  target: string;
  scrollRef?: React.RefObject<ScrollView | null>;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const motion = useMotionEnabled();
  const ready = React.useContext(SettingsSearchDestinationReady);
  const element = React.useRef<View>(null);
  const progress = useSharedValue(0);
  const { request, claim } = useSettingsSearchFocus() ?? {};

  React.useEffect(() => {
    if (!ready || !request || !claim || request.label !== target) return;
    let active = true;
    let frame = 0;
    let scrolled = false;
    const deadline = Date.now() + 1800;

    const measure = () => {
      if (!active || Date.now() > deadline) return;
      const retry = () => { if (active) frame = requestAnimationFrame(measure); };
      const view = element.current;
      if (!view) { retry(); return; }

      view.measureInWindow((x, y, w, h) => {
        if (!active) return;
        if (!w || !h || x < -1 || x + w > width + 1) { retry(); return; }
        const show = (top: number, bottom: number) => {
          if (!active) return;
          const fullyVisible = y >= top - 1 && y + h <= bottom + 1;
          const intersects = y < bottom && y + h > top;
          if (fullyVisible || (intersects && (scrolled || h > bottom - top))) {
            if (claim(request)) {
              progress.value = 1;
              progress.value = withDelay(850, withTiming(0, { duration: motion ? 320 : 0 }));
            }
            return;
          }

          const scroll = scrollRef?.current as MeasurableScrollView | undefined;
          const parent = scroll?.getInnerViewRef?.() ?? scroll?.getInnerViewNode();
          if (scroll && parent && !scrolled) {
            view.measureLayout(parent, (_left, offset) => {
              if (!active) return;
              scrolled = true;
              scroll.scrollTo({ y: Math.max(0, offset - 12), animated: false });
              retry();
            }, retry);
            return;
          }
          retry();
        };

        const scroll = scrollRef?.current?.getNativeScrollRef();
        if (scroll) scroll.measureInWindow((_sx, sy, _sw, sh) => show(Math.max(0, sy), Math.min(height, sy + sh)));
        else show(0, height);
      });
    };
    frame = requestAnimationFrame(measure);

    return () => {
      active = false;
      cancelAnimationFrame(frame);
      cancelAnimation(progress);
      progress.value = 0;
    };
  }, [claim, height, motion, progress, ready, request, scrollRef, target, width]);

  const highlight = useAnimatedStyle(() => ({ opacity: progress.value }));
  return <View ref={element} collapsable={false}>
    {children}
    <Animated.View pointerEvents="none" style={[styles.overlay,
      { backgroundColor: withOpacity(colors.secondaryContainer, 0.25), borderColor: colors.secondary }, highlight]} />
  </View>;
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, borderRadius: 14, borderWidth: 2 },
});
