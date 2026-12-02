import { useMotionEnabled } from "@/components/animations/Motion";
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import React from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { DesignText as Text } from "@/components/DesignText";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import type { calculateInsights } from "../calculations";

export function ExpressiveOverview({ data, money, onIncome, onSpending }: {
  data: ReturnType<typeof calculateInsights>;
  money: (value: number) => string;
  onIncome: () => void;
  onSpending: () => void;
}) {
  const { colors, semantic } = useTheme<ExtendedMD3Theme>();
  const metrics = [
    { label: "Income", amount: data.income, color: semantic.income, icon: "arrow-bottom-left", onPress: onIncome },
    { label: "Expenses", amount: data.expense, color: semantic.expense, icon: "arrow-top-right", onPress: onSpending },
  ] as const;
  return <View style={{ backgroundColor: colors.surface, borderRadius: 28, padding: 18, gap: 14 }}>
    <View style={{ gap: 2 }}>
      <Text style={{ color: colors.onSurfaceVariant, fontWeight: "600" }}>Balance</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: data.remaining < 0 ? semantic.expense : colors.onSurface, fontSize: 36, fontWeight: "800" }}>
        {money(data.remaining)}
      </Text>
    </View>
    <View style={{ flexDirection: "row", gap: 10 }}>
      {metrics.map(metric => <Pressable key={metric.label} accessibilityRole="button" accessibilityLabel={metric.label + ", " + money(metric.amount)}
        onPress={metric.onPress} style={({ pressed }) => ({ flex: 1, minWidth: 0, gap: 5, padding: 10,
          borderRadius: 16, backgroundColor: colors.background, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Icon name={metric.icon} size={17} color={metric.color} />
          <Text style={{ color: colors.onSurfaceVariant, fontSize: 12, flexShrink: 1 }}>{metric.label}</Text>
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.onSurface, fontSize: 19, fontWeight: "800" }}>{money(metric.amount)}</Text>
      </Pressable>)}
    </View>
  </View>;
}

/** Two clipped native arcs keep the ring smooth without a new native dependency. */
export function ProgressRing({ percent }: { percent: number }) {
  const enabled = useMotionEnabled();
  const theme = useTheme<ExtendedMD3Theme>();
  const { colors: c } = theme;
  const progress = useSharedValue(0);
  React.useEffect(() => {
    progress.value = withTiming(Math.max(0, Math.min(1, percent / 100)), {
      duration: enabled ? 320 : 0,
      reduceMotion: ReduceMotion.System,
    });
  }, [percent, progress, enabled]);
  const right = useAnimatedStyle(() => ({
    opacity: progress.value > 0 ? 1 : 0,
    transform: [{ rotate: `${Math.min(progress.value, 0.5) * 360 - 135}deg` }],
  }));
  const left = useAnimatedStyle(() => ({
    opacity: progress.value > 0.5 ? 1 : 0,
    transform: [
      { rotate: `${Math.max(progress.value - 0.5, 0) * 360 + 45}deg` },
    ],
  }));
  const ring = {
    position: "absolute" as const,
    top: 0,
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 14,
    borderColor: "transparent",
    borderTopColor: theme.semantic.expense,
    borderRightColor: theme.semantic.expense,
  };
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: 0, left: 0, width: 128, height: 128 }}
    >
      <View
        style={{
          position: "absolute",
          width: 128,
          height: 128,
          borderRadius: 64,
          borderWidth: 14,
          borderColor: c.secondaryContainer,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 64,
          width: 64,
          height: 128,
          overflow: "hidden",
        }}
      >
        <Animated.View style={[ring, { left: -64 }, right]} />
      </View>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 64,
          height: 128,
          overflow: "hidden",
        }}
      >
        <Animated.View style={[ring, { left: 0 }, left]} />
      </View>
      <View
        style={{
          position: "absolute",
          left: 14,
          top: 14,
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: c.primaryContainer,
        }}
      />
    </View>
  );
}
