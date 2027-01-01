import React from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { monthKey, monthLabel } from "@/modules/Insights/calculations";

const DARK_PLACEHOLDER_TINTS = ["#59623D", "#685887"];
const LIGHT_PLACEHOLDER_TINTS = ["#CBD9A4", "#DAD0EF"];
const DAYS_PER_WEEK = 7;

export function useOverviewCardSurface(): ViewStyle {
  const { colors } = useTheme();
  return { borderRadius: 26, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outline };
}

export function ConsistencyCard({ active, month, workspaceName, onWorkspace, onChooseMonth }: {
  active: boolean;
  month: string;
  workspaceName: string;
  onWorkspace: () => void;
  onChooseMonth: () => void;
}) {
  const { colors, dark } = useTheme();
  const surface = useOverviewCardSurface();
  const placeholderTints = dark ? DARK_PLACEHOLDER_TINTS : LIGHT_PLACEHOLDER_TINTS;
  const [today, setToday] = React.useState(() => new Date());
  React.useEffect(() => {
    if (!active) return;
    const refreshDate = () => {
      const now = new Date();
      setToday(previous => previous.toDateString() === now.toDateString() ? previous : now);
    };
    refreshDate();
    const timer = setInterval(refreshDate, 60_000);
    return () => clearInterval(timer);
  }, [active]);

  const current = month === monthKey(today);
  const first = new Date(`${month}-01T12:00:00`);
  const day = current ? today.getDate() : null;
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const firstWeekday = first.getDay();
  // Match the Monday-first week in the Insights activity calendar.
  const leadingSlots = (firstWeekday + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const heading = current ? day : first.toLocaleDateString(undefined, { month: "short" });
  const subheading = current ? today.toLocaleDateString(undefined, { weekday: "long" }) : first.getFullYear();
  const period = monthLabel(month);
  const weekStarts = Array.from({ length: Math.ceil((leadingSlots + daysInMonth) / DAYS_PER_WEEK) },
    (_, week) => week * DAYS_PER_WEEK - leadingSlots + 1);

  return (
    <View style={[surface, styles.card]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Choose month, ${period}`}
        onPress={onChooseMonth} style={({ pressed }) => [styles.calendar, pressed && styles.pressed]}>
        <View style={styles.calendarWidth}>
          <Text numberOfLines={1} adjustsFontSizeToFit
            style={[styles.date, !current && styles.month, { color: colors.onSurface }]}>{heading}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.weekday, { color: colors.onSurface }]}>{subheading}</Text>
        </View>
        <View style={[styles.calendarWidth, styles.dots]}>
          {weekStarts.map(firstDay => (
            <View key={firstDay} style={styles.dotRow}>
              {Array.from({ length: DAYS_PER_WEEK }, (_, column) => {
                const date = firstDay + column;
                const isInMonth = date >= 1 && date <= daysInMonth;
                const fill = date === day ? colors.primary : colors.outline;
                return <View key={date} style={[styles.dotSlot, isInMonth && { backgroundColor: fill }]} />;
              })}
            </View>
          ))}
        </View>
      </Pressable>
      <View style={styles.workspace}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Switch workspace, ${workspaceName}`} onPress={onWorkspace}
          style={({ pressed }) => [styles.workspaceRow, pressed && styles.pressed]}>
          <View style={[styles.badge, styles.workspaceBadge, { backgroundColor: dark ? "#663819" : "#F5DAC7" }]}>
            <Icon name="briefcase-outline" size={14} color={dark ? "#FFC8A3" : "#794120"} />
          </View>
          <Text numberOfLines={1} style={[styles.workspaceName, { color: colors.onSurfaceVariant }]}>{workspaceName}</Text>
          <Icon name="chevron-down" size={14} color={colors.onSurfaceVariant} />
        </Pressable>
        {placeholderTints.map(tint => (
          <View key={tint} style={[styles.placeholder, { borderTopColor: colors.outlineVariant }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={[styles.badge, { backgroundColor: tint }]} />
            <View style={[styles.placeholderLabel, { backgroundColor: colors.outlineVariant }]} />
            <View style={[styles.placeholderValue, { backgroundColor: colors.outlineVariant }]} />
          </View>
        ))}
      </View>
    </View>
  );
}

export function OverviewActionsCard({ onReport }: { onReport: () => void }) {
  const { colors, dark } = useTheme();
  const surface = useOverviewCardSurface();
  const tints = dark ? DARK_PLACEHOLDER_TINTS : LIGHT_PLACEHOLDER_TINTS;
  return (
    <View style={[surface, styles.actionCard]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Export report" onPress={onReport} hitSlop={6}
        style={({ pressed }) => [styles.actionPlaceholder, styles.actionButton, { backgroundColor: colors.primary }, pressed && styles.pressed]}>
        <Icon name="file-chart-outline" size={18} color={colors.onPrimary} />
      </Pressable>
      {tints.map(tint => (
        <View key={tint} style={[styles.actionPlaceholder, { backgroundColor: tint }]}
          accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 140,
    flexDirection: "row",
    padding: 14,
    gap: 2,
  },
  actionCard: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 12, gap: 8 },
  actionPlaceholder: { width: 32, height: 32, borderRadius: 16 },
  actionButton: { alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.72 },
  calendar: { flex: 0.725, minWidth: 0, alignItems: "flex-start", gap: 6 },
  calendarWidth: { width: 64, maxWidth: "100%" },
  workspaceName: { flex: 1, minWidth: 0, fontSize: 12, fontWeight: "700" },
  date: { fontSize: 48, lineHeight: 50, letterSpacing: -2, fontWeight: "800", includeFontPadding: false, textAlign: "center" },
  month: { fontSize: 30, letterSpacing: -0.8 },
  weekday: { fontSize: 12, fontWeight: "700", includeFontPadding: false, textAlign: "center" },
  dots: { gap: 4, marginTop: 4 },
  dotRow: { flexDirection: "row", justifyContent: "space-between" },
  dotSlot: { width: 4, height: 4, borderRadius: 2 },
  workspace: { flex: 1.275, minWidth: 0 },
  workspaceRow: { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 38, paddingBottom: 6 },
  badge: { width: 22, height: 22, borderRadius: 11 },
  workspaceBadge: { alignItems: "center", justifyContent: "center" },
  placeholder: { flex: 1, minHeight: 30, flexDirection: "row", alignItems: "center", gap: 7, borderTopWidth: StyleSheet.hairlineWidth },
  placeholderLabel: { flex: 1, maxWidth: 42, height: 4, borderRadius: 2 },
  placeholderValue: { width: 12, height: 4, marginLeft: "auto", borderRadius: 2 },
});
