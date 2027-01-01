import { useMotionEnabled } from "@/components/animations/Motion";
import { goalTone } from "./appearance";
import { mixHex } from "@/theme/expressivePalette";
import { GoalOverviewCard } from "./GoalOverviewCard";
import { useIsFocused } from "@react-navigation/native";
import Animated, { FadeIn, FadeOut, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, Easing } from "react-native-reanimated";
import React from "react";
import { AppState, StyleSheet, View } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { DesignText as Text } from "@/components/DesignText";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { type Goal } from "./model";

export function GoalCard({ goal, compact = false, square = false, onEdit, onProgress, progressOpen, progressDrawer }: {
  goal: Goal; compact?: boolean; square?: boolean; onEdit?: () => void; onProgress?: () => void; progressOpen?: boolean; progressDrawer?: React.ReactNode;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const tone = goalTone(goal.color, theme);
  const motion = useMotionEnabled();
  const [drawerHeight, setDrawerHeight] = React.useState(0);
  const progress = useSharedValue(0);
  React.useEffect(() => {
    const target = progressOpen ? 1 : 0;
    progress.value = motion ? withTiming(target, { duration: 320, easing: Easing.inOut(Easing.cubic) }) : target;
  }, [motion, progress, progressOpen]);
  const frame = useAnimatedStyle(() => ({ height: progress.value * drawerHeight, marginTop: -10 * progress.value }));
  const drawer = useAnimatedStyle(() => ({ transform: [{ translateY: (progress.value - 1) * drawerHeight }] }));

  return <View>
    <View style={{ zIndex: 1 }}>
      <GoalOverviewCard goal={goal} onPress={compact ? onEdit : onProgress} editing={!compact} square={square} showReason={!compact}
        onEdit={compact ? undefined : onEdit} progressOpen={progressOpen} />
    </View>
    {progressDrawer ? <Animated.View style={[{ overflow: "hidden", marginHorizontal: 8 }, frame]}
      pointerEvents={progressOpen ? "auto" : "none"} accessibilityElementsHidden={!progressOpen}
      importantForAccessibility={progressOpen ? "auto" : "no-hide-descendants"}>
      <Animated.View onLayout={event => setDrawerHeight(event.nativeEvent.layout.height)}
        style={[{ position: "absolute", top: 0, left: 0, right: 0, borderBottomLeftRadius: 22, borderBottomRightRadius: 22,
          backgroundColor: mixHex(tone.background, theme.colors.surfaceVariant, 0.35), borderWidth: 1, borderTopWidth: 0, borderColor: theme.colors.outlineVariant,
          paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12 }, drawer]}>
        {progressDrawer}
      </Animated.View>
    </Animated.View> : null}
  </View>;
}

export function GoalsEmptyCard({ onCreate, compact = false, active = true }: { onCreate?: () => void; compact?: boolean; active?: boolean }) {
  const theme = useTheme<ExtendedMD3Theme>();
  const c = theme.colors;
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const [foreground, setForeground] = React.useState(AppState.currentState === "active");
  const [index, setIndex] = React.useState(0);
  React.useEffect(() => {
    const listener = AppState.addEventListener("change", state => setForeground(state === "active"));
    return () => listener.remove();
  }, []);
  React.useEffect(() => {
    if (compact || !active || !focused || !foreground || reducedMotion) return;
    const timer = setInterval(() => setIndex(value => (value + 1) % 3), 2800);
    return () => clearInterval(timer);
  }, [compact, active, focused, foreground, reducedMotion]);
  const icon = (["flag-checkered", "target", "piggy-bank-outline"] as const)[index];
  return <View style={{ alignSelf: "center", width: "100%", maxWidth: compact ? undefined : 360, padding: compact ? 12 : 20, gap: 16, alignItems: compact ? "flex-start" : "center" }}>
    <View style={{ width: compact ? 44 : 76, height: compact ? 44 : 76, borderRadius: 26, backgroundColor: c.primaryContainer, alignItems: "center", justifyContent: "center" }}><View style={{ width: compact ? 24 : 36, height: compact ? 24 : 36 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View key={icon} style={StyleSheet.absoluteFill} entering={FadeIn.duration(240).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)}><Icon name={icon} size={compact ? 24 : 36} color={c.onPrimaryContainer} /></Animated.View>
    </View></View>
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: compact ? 19 : 26, fontWeight: "800", color: c.onSurface, textAlign: compact ? "left" : "center" }}>Give your savings a purpose</Text>
      <Text style={{ color: c.onSurfaceVariant, textAlign: compact ? "left" : "center", lineHeight: 21 }}>A rainy-day fund or something to look forward to. Set a target and build it at your pace.</Text>
    </View>
    {onCreate && <Button mode={"contained"} icon="plus" onPress={onCreate}>Create a goal</Button>}
  </View>;
}
