import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { useMotionEnabled } from "@/components/animations/Motion";

export function ManagementSelectionFooter({ children, count, embedded, onCancel, onDelete }: {
  children: React.ReactNode;
  count: number;
  embedded: boolean;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const { colors } = useTheme();
  const motionEnabled = useMotionEnabled();
  const selecting = count > 0;
  const progress = useSharedValue(0);
  React.useEffect(() => {
    progress.value = withTiming(selecting ? 1 : 0, { duration: motionEnabled ? 200 : 0 });
  }, [progress, motionEnabled, selecting]);
  const regular = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.65, 1], [1, 0, 0]),
    transform: [{ translateY: -14 * progress.value }],
  }));
  const selection = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.35, 1], [0, 0, 1]),
    transform: [{ translateY: 16 * (1 - progress.value) }],
  }));

  // Keep the normal controls in layout, so changing the footer never resizes the grid.
  return <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: embedded ? 16 : 0 }}>
    <View style={{ overflow: "hidden" }}>
      <Animated.View style={[{ gap: 10 }, embedded && styles.row, regular]}
        pointerEvents={selecting ? "none" : "auto"} accessibilityElementsHidden={selecting}
        importantForAccessibility={selecting ? "no-hide-descendants" : "auto"}>
        {children}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFillObject, styles.row, { gap: 12 }, selection]}
        pointerEvents={selecting ? "auto" : "none"} accessibilityElementsHidden={!selecting}
        importantForAccessibility={selecting ? "auto" : "no-hide-descendants"}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel selection" onPress={onCancel}
          style={({ pressed }) => [styles.circle, { borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.surface, opacity: pressed ? 0.72 : 1 }]}>
          <MaterialCommunityIcons name="close" size={22} color={colors.onSurface} />
        </Pressable>
        <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: colors.onSurface, fontWeight: "700" }}>{count} selected</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Delete selected" onPress={onDelete}
          style={({ pressed }) => [styles.circle, { backgroundColor: colors.error, opacity: pressed ? 0.72 : 1 }]}>
          <MaterialCommunityIcons name="trash-can-outline" size={21} color={colors.onError} />
        </Pressable>
      </Animated.View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  circle: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
});
