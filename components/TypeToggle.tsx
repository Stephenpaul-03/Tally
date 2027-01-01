import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { categoryTone } from "@/theme/sage";
import { typography } from "@/theme/typography";
import { withOpacity } from "@/utils/color-helpers";
import type { TransactionType } from "@/utils/Types";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, type Gesture } from "react-native-gesture-handler";
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { Text, useTheme } from "react-native-paper";
import { useBinaryToggleMotion, useTypeToggleMotion, useTypeTogglePan, type TypeToggleMotion } from "./useTypeToggleMotion";

type TrackAppearance = {
  mini?: boolean;
  radius?: number;
  height?: number;
  trackBackgroundColor?: string;
  borderWidth?: number;
  pagePan?: ReturnType<typeof Gesture.Pan>;
};
type TrackProps = TrackAppearance & { value: TransactionType };

const tabs = [
  { key: "expense", label: "Expenses", icon: "trending-down" },
  { key: "income", label: "Income", icon: "trending-up" },
] as const;

type LocalProps = TrackProps & { onChange: (type: TransactionType) => void; motion?: never };
type ControlledProps = TrackProps & { motion: TypeToggleMotion; onChange?: never };

export function TypeToggle(props: LocalProps | ControlledProps) {
  return props.motion ? <TypeToggleTrack {...props} /> : <LocalTypeToggle {...props} />;
}

function LocalTypeToggle(props: LocalProps) {
  const motion = useTypeToggleMotion(props.value, props.onChange, 200);
  return <TypeToggleTrack {...props} motion={motion} />;
}

function TypeToggleTrack({
  value, motion, ...appearance
}: TrackProps & { motion: TypeToggleMotion }) {
  const theme = useTheme<ExtendedMD3Theme>();
  const { semantic } = theme;
  const [expenseFill, expenseInk] = categoryTone("", theme.dark, semantic.expense);
  const [incomeFill, incomeInk] = categoryTone("", theme.dark, semantic.income);
  return <ToggleTrack {...appearance} value={value} motion={motion} options={tabs}
    fills={[expenseFill, incomeFill]} inks={[expenseInk, incomeInk]}
    borders={[withOpacity(semantic.expense, 0.35), withOpacity(semantic.income, 0.35)]} />;
}

const sizeOptions = ["compact", "standard"] as const;
type CardSize = (typeof sizeOptions)[number];

export function CardSizeToggle({ value, onChange, label }: {
  value: CardSize;
  onChange: (value: CardSize) => void;
  label: string;
}) {
  const { colors } = useTheme();
  const motion = useBinaryToggleMotion(value, onChange, sizeOptions);
  return <ToggleTrack mini radius={16} value={value} motion={motion}
    trackBackgroundColor={colors.elevation.level2}
    options={[
      { key: "compact", label: "Compact", accessibilityLabel: label + " compact" },
      { key: "standard", label: "Standard", accessibilityLabel: label + " standard" },
    ]}
    fills={[colors.primaryContainer, colors.primaryContainer]}
    inks={[colors.onPrimaryContainer, colors.onPrimaryContainer]}
    borders={[colors.outlineVariant, colors.outlineVariant]} />;
}

export function MiniChoiceToggle<T extends string>({ value, onChange, options, labels, icons }: {
  value: T;
  onChange: (value: T) => void;
  options: readonly [T, T];
  labels: readonly [string, string];
  icons?: readonly [React.ComponentProps<typeof MaterialCommunityIcons>["name"], React.ComponentProps<typeof MaterialCommunityIcons>["name"]];
}) {
  const { colors } = useTheme();
  const [first, second] = options;
  const keys = React.useMemo(() => [first, second] as const, [first, second]);
  const motion = useBinaryToggleMotion(value, onChange, keys);
  return <ToggleTrack mini radius={20} value={value} motion={motion}
    options={[{ key: first, label: labels[0], icon: icons?.[0] }, { key: second, label: labels[1], icon: icons?.[1] }]}
    trackBackgroundColor={colors.elevation.level1}
    fills={[colors.primaryContainer, colors.primaryContainer]}
    inks={[colors.onPrimaryContainer, colors.onPrimaryContainer]}
    borders={[colors.outlineVariant, colors.outlineVariant]} />;
}

function ToggleTrack<T extends string>({
  value, motion, options, fills, inks, borders,
  mini = false, radius, height, trackBackgroundColor, borderWidth = 0, pagePan,
}: TrackAppearance & {
  value: T;
  motion: Omit<TypeToggleMotion, "select"> & { select: (value: T) => void };
  options: readonly { key: T; label: string; icon?: React.ComponentProps<typeof MaterialCommunityIcons>["name"]; accessibilityLabel?: string }[];
  fills: [string, string];
  inks: [string, string];
  borders: [string, string];
}) {
  const { colors } = useTheme();
  const tabWidth = useSharedValue(0);
  const pan = useTypeTogglePan(motion, tabWidth, false, true, pagePan);
  const padding = mini ? 3 : 4;
  const { progress } = motion;
  const thumb = useAnimatedStyle(() => ({
    width: tabWidth.value,
    opacity: tabWidth.value > 0 ? 1 : 0,
    backgroundColor: interpolateColor(progress.value, [0, 1], fills),
    borderColor: interpolateColor(progress.value, [0, 1], borders),
    transform: [{ translateX: progress.value * tabWidth.value }],
  }));

  return (
      <GestureDetector gesture={pan}>
        <View
          collapsable={false}
          accessibilityRole="tablist"
          style={[styles.track, {
            backgroundColor: trackBackgroundColor ?? colors.surface,
            borderRadius: radius ?? (mini ? 12 : 14),
            borderWidth,
            minHeight: height,
            padding,
          }]}
          onLayout={event => { tabWidth.value = Math.max(0, (event.nativeEvent.layout.width - padding * 2 - borderWidth * 2) / 2); }}
        >
          <Animated.View pointerEvents="none" style={[styles.slider, thumb, {
            top: padding, bottom: padding, left: padding,
            borderRadius: radius === undefined ? (mini ? 9 : 10) : Math.max(0, radius - padding),
            borderWidth,
          }]} />
          {options.map(({ key, label, icon, accessibilityLabel }, index) => {
            const active = value === key;
            const ink = inks[index];
            return (
              <Pressable key={key} accessibilityRole="tab" accessibilityLabel={accessibilityLabel ?? label}
                accessibilityState={{ selected: active }} onPress={() => motion.select(key)}
                style={[styles.tab, mini && styles.tabMini, !icon && styles.tabWithoutIcon]}>
                {icon ? <MaterialCommunityIcons name={icon} size={mini ? 13 : 14} color={active ? ink : colors.onSurfaceVariant} /> : null}
                <Text numberOfLines={1}
                  style={[styles.label, mini && styles.labelMini, { color: active ? icon ? colors.onSurface : ink : colors.onSurfaceVariant }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GestureDetector>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    alignSelf: "stretch",
    width: "100%",
    borderRadius: 14,
    borderWidth: 0.5,
    padding: 4,
    position: "relative",
  },
  slider: {
    position: "absolute",
  },
  tab: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minHeight: 38,
    zIndex: 1,
  },
  tabMini: {
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 10,
    minHeight: 32,
  },
  tabWithoutIcon: { paddingHorizontal: 4 },
  label: {
    ...typography.editorial.sectionLabel,
    fontSize: 15,
    lineHeight: 15,
    letterSpacing: 2,
  },
  labelMini: {
    fontSize: 11,
    lineHeight: 13,
    letterSpacing: 0.8,
  },
});
