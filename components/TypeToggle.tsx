import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { categoryTone } from "@/theme/sage";
import { typography } from "@/theme/typography";
import { withOpacity } from "@/utils/color-helpers";
import type { TransactionType } from "@/utils/Types";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, interpolateColor, runOnJS, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { Text, useTheme } from "react-native-paper";
import { useBinaryToggleMotion, useTypeToggleMotion, useTypeTogglePan, type TypeToggleMotion } from "./useTypeToggleMotion";
import { useMotionEnabled } from "./animations/Motion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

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

export function MiniChoiceToggle<T extends string>({ value, onChange, options, labels, icons, motion }: {
  value: T;
  onChange: (value: T) => void;
  options: readonly [T, T];
  labels: readonly [string, string];
  icons?: readonly [React.ComponentProps<typeof MaterialCommunityIcons>["name"], React.ComponentProps<typeof MaterialCommunityIcons>["name"]];
  motion?: Omit<TypeToggleMotion, "select"> & { select: (value: T) => void };
}) {
  const { colors } = useTheme();
  const [first, second] = options;
  const keys = React.useMemo(() => [first, second] as const, [first, second]);
  const localMotion = useBinaryToggleMotion(value, onChange, keys);
  return <ToggleTrack mini radius={20} value={value} motion={motion ?? localMotion}
    options={[{ key: first, label: labels[0], icon: icons?.[0] }, { key: second, label: labels[1], icon: icons?.[1] }]}
    trackBackgroundColor={colors.elevation.level1}
    fills={[colors.primaryContainer, colors.primaryContainer]}
    inks={[colors.onPrimaryContainer, colors.onPrimaryContainer]}
    borders={[colors.outlineVariant, colors.outlineVariant]} />;
}

export type MultiChoiceMotion<T extends string> = {
  progress: SharedValue<number>;
  selected: SharedValue<number>;
  duration: number;
  apply: (index: number) => void;
  select: (value: T) => void;
};

export function useMultiChoiceMotion<T extends string>(value: T, options: readonly T[], onChange: (value: T) => void, settleDuration = 300): MultiChoiceMotion<T> {
  const motionEnabled = useMotionEnabled();
  const valueIndex = Math.max(0, options.indexOf(value));
  const progress = useSharedValue(valueIndex);
  const selected = useSharedValue(valueIndex);
  const changeRef = React.useRef(onChange);
  React.useLayoutEffect(() => { changeRef.current = onChange; }, [onChange]);
  const duration = motionEnabled ? settleDuration : 0;
  const apply = React.useCallback((index: number) => {
    const next = options[index];
    if (next !== undefined) changeRef.current(next);
  }, [options]);
  const select = React.useCallback((next: T) => {
    const index = options.indexOf(next);
    if (index < 0 || index === selected.value) return;
    selected.value = index;
    progress.value = withTiming(index, { duration, easing: Easing.out(Easing.quad) });
    apply(index);
  }, [apply, duration, options, progress, selected]);
  React.useEffect(() => {
    if (selected.value === valueIndex) return;
    selected.value = valueIndex;
    progress.value = withTiming(valueIndex, { duration, easing: Easing.out(Easing.quad) });
  }, [duration, progress, selected, valueIndex]);
  return React.useMemo(() => ({ progress, selected, duration, apply, select }), [apply, duration, progress, select, selected]);
}

export function MultiChoiceToggle<T extends string>({ value, options, labels, icons, motion, revealLastProgress }: {
  value: T;
  options: readonly [T, T, ...T[]];
  labels: readonly string[];
  icons?: readonly React.ComponentProps<typeof MaterialCommunityIcons>["name"][];
  motion: MultiChoiceMotion<T>;
  revealLastProgress?: SharedValue<number>;
}) {
  const { colors } = useTheme();
  const segmentWidth = useSharedValue(0);
  const origin = useSharedValue(0);
  const dragging = useSharedValue(false);
  const thumb = useAnimatedStyle(() => {
    const reveal = revealLastProgress?.value ?? 1;
    const regularWidth = segmentWidth.value * (1.5 - reveal * 0.5);
    const lastWidth = segmentWidth.value * reveal;
    const index = motion.progress.value;
    return {
    width: index >= options.length - 1 ? lastWidth : regularWidth,
    opacity: segmentWidth.value > 0 ? 1 : 0,
    backgroundColor: colors.primaryContainer,
    transform: [{ translateX: index < 1 ? index * regularWidth : regularWidth + (index - 1) * regularWidth }],
  }; });
  const pan = React.useMemo(() => Gesture.Pan()
    .activeOffsetX([-3, 3])
    .failOffsetY([-12, 12])
    .onStart(() => {
      cancelAnimation(motion.progress);
      origin.value = motion.progress.value;
      dragging.value = true;
    })
    .onUpdate(({ translationX }) => {
      motion.progress.value = Math.max(0, Math.min(options.length - 1,
        origin.value + translationX / Math.max(1, segmentWidth.value)));
    })
    .onEnd(({ velocityX }, success) => {
      if (!success) return;
      dragging.value = false;
      const projected = motion.progress.value + velocityX * 0.1 / Math.max(1, segmentWidth.value);
      const next = Math.max(0, Math.min(options.length - 1, Math.round(projected)));
      motion.progress.value = withTiming(next, { duration: motion.duration, easing: Easing.out(Easing.quad) }, finished => {
        if (!finished || next === motion.selected.value) return;
        motion.selected.value = next;
        runOnJS(motion.apply)(next);
      });
    })
    .onFinalize(() => {
      if (!dragging.value) return;
      dragging.value = false;
      motion.progress.value = withTiming(motion.selected.value, { duration: motion.duration, easing: Easing.out(Easing.quad) });
    }), [dragging, motion, options.length, origin, segmentWidth]);

  return <GestureDetector gesture={pan}>
    <View collapsable={false} accessibilityRole="tablist"
      style={[styles.track, { backgroundColor: colors.elevation.level1, borderRadius: 20, padding: 3 }]}
      onLayout={event => { segmentWidth.value = Math.max(0, (event.nativeEvent.layout.width - 6) / options.length); }}>
      <Animated.View pointerEvents="none" style={[styles.slider, thumb, {
        top: 3, bottom: 3, left: 3, borderRadius: 17,
      }]} />
      {options.map((option, index) => <MultiChoiceTab key={option} option={option} index={index} value={value}
        label={labels[index] ?? option} icon={icons?.[index]} optionsLength={options.length}
        motion={motion} segmentWidth={segmentWidth} revealLastProgress={revealLastProgress} />)}
    </View>
  </GestureDetector>;
}

function MultiChoiceTab<T extends string>({ option, index, value, label, icon, optionsLength, motion, segmentWidth, revealLastProgress }: {
  option: T;
  index: number;
  value: T;
  label: string;
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  optionsLength: number;
  motion: MultiChoiceMotion<T>;
  segmentWidth: SharedValue<number>;
  revealLastProgress?: SharedValue<number>;
}) {
  const { colors } = useTheme();
  const active = value === option;
  const optionStyle = useAnimatedStyle(() => {
    if (revealLastProgress === undefined) return { width: segmentWidth.value };
    const regularWidth = segmentWidth.value * (1.5 - revealLastProgress.value * 0.5);
    return { width: index === optionsLength - 1 ? segmentWidth.value * revealLastProgress.value : regularWidth };
  });
  return <AnimatedPressable accessibilityRole="tab" accessibilityLabel={label}
    accessibilityState={{ selected: active }} onPress={() => motion.select(option)}
    style={[styles.tabMini, { flex: 0, minWidth: 0, zIndex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 3 }, optionStyle]}>
    {icon ? <MaterialCommunityIcons name={icon} size={13} color={active ? colors.onPrimaryContainer : colors.onSurfaceVariant} /> : null}
    <Text numberOfLines={1} style={[styles.labelMini, { color: active ? colors.onPrimaryContainer : colors.onSurfaceVariant, letterSpacing: 0.4 }]}>{label}</Text>
  </AnimatedPressable>;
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
