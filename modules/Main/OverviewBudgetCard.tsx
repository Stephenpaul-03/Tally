import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { CategoryIconBadge } from "@/components/CategoryIconBadge";
import { DesignText as Text } from "@/components/DesignText";
import { OverflowMenu } from "@/components/OverflowMenu";
import { useMotionEnabled } from "@/components/animations/Motion";
import { useWorkspaceDefaults } from "@/hooks/use-workspace-defaults";
import { useBudgetManagement } from "@/modules/Management/Budget/Hooks";
import { BUDGET_STATUS_GROUPS, budgetStatus, type BudgetStatusGroupId } from "@/modules/Management/Budget/status";
import { useOverviewCardSurface } from "./ConsistencyCard";
import { ledgerMoney } from "./presentation";

const FUNDED_GROUPS = BUDGET_STATUS_GROUPS.filter(group => group.id !== "unbudgeted");
const DEFAULT_GROUP_ORDER: BudgetStatusGroupId[] = ["overbudget", "empty", "nearlyEmpty", "safe"];
const TILE_SIZE = 116;
const TILE_GAP = 8;
const RING_SIZE = 54;
const HALF_RING = RING_SIZE / 2;

export function OverviewBudgetCard({ month, workspaceId, currency, active, pagePan, onOpen, showEntries }: {
  month: string;
  workspaceId: string;
  currency: string;
  active: boolean;
  pagePan: ReturnType<typeof Gesture.Pan>;
  onOpen: () => void;
  showEntries: boolean;
}) {
  const { colors } = useTheme();
  const motion = useMotionEnabled();
  const surface = useOverviewCardSurface();
  const { categoryEntries } = useBudgetManagement(month);
  const { getWorkspaceDefaults } = useWorkspaceDefaults();
  const nearlyEmptyFromPercent = getWorkspaceDefaults(workspaceId).budgetNearlyEmptyFromPercent;
  const [filter, setFilter] = React.useState<BudgetStatusGroupId | null>(null);
  const [viewportWidth, setViewportWidth] = React.useState(0);
  const funded = categoryEntries.filter(entry => entry.budget > 0).map(entry => ({
    ...entry, status: budgetStatus(entry.budget, entry.spent, nearlyEmptyFromPercent),
  }));
  const group = filter ?? DEFAULT_GROUP_ORDER.find(id => funded.some(entry => entry.status === id)) ?? "safe";
  const selectedGroup = FUNDED_GROUPS.find(item => item.id === group);
  const visible = funded.filter(entry => entry.status === group);
  const canScroll = viewportWidth > 0 && visible.length * (TILE_SIZE + TILE_GAP) - TILE_GAP > viewportWidth;
  const carouselGesture = Gesture.Native().enabled(active && canScroll).blocksExternalGesture(pagePan);
  const filterLabel = selectedGroup?.title ?? "Safe";

  return (
    <View>
      <View pointerEvents="none" style={[surface, styles.backCard, {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
      }]} />
      <View style={[surface, styles.content]}>
        {funded.length === 0 ? <View style={styles.empty}>
          <CategoryIconBadge icon="wallet-outline" color={colors.primary} />
          <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>No budgets set</Text>
          <Text style={[styles.note, { color: colors.onSurfaceVariant }]}>Pick a category to track how much you have left.</Text>
        </View> : visible.length === 0 ? <View style={styles.empty}>
          <CategoryIconBadge
            icon={(selectedGroup?.icon ?? "wallet-outline") as React.ComponentProps<typeof Icon>["name"]}
            color={selectedGroup?.color ?? colors.primary}
          />
          <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>No budgets in this group</Text>
          <Text style={[styles.note, { color: colors.onSurfaceVariant }]}>Choose another budget status to see its categories.</Text>
        </View> : <View style={styles.carouselFrame} onLayout={event => setViewportWidth(event.nativeEvent.layout.width)}>
          {showEntries && <GestureDetector gesture={carouselGesture}>
            <ScrollView key={group} horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false}
              scrollEnabled={canScroll} snapToInterval={TILE_SIZE + TILE_GAP} decelerationRate="fast"
              contentContainerStyle={styles.carousel}>
              {visible.map((entry, index) => {
                const remaining = entry.budget - entry.spent;
                const amount = `${ledgerMoney(remaining, currency)} ${remaining < 0 ? "over" : "left"}`;
                const progress = Math.max(0, Math.min(1, entry.spent / entry.budget));
                const ringColor = remaining < 0 ? colors.error : colors.primary;
                return (
                  <Animated.View key={entry.name} needsOffscreenAlphaCompositing
                    entering={motion && active ? FadeIn.duration(390).delay(Math.min(index, 6) * 85) : undefined}
                    accessible accessibilityLabel={`${entry.name}, ${amount}, ${Math.round(entry.spent / entry.budget * 100)} percent used`}
                    style={[styles.tile, { borderColor: colors.outlineVariant, backgroundColor: colors.background }]}>
                    <BudgetRing progress={progress} color={ringColor} trackColor={colors.outlineVariant}
                      icon={entry.icon as React.ComponentProps<typeof Icon>["name"]} iconColor={entry.color} />
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.category, { color: colors.onSurface }]}>{entry.name}</Text>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.amount, { color: remaining < 0 ? colors.error : colors.onSurfaceVariant }]}>{amount}</Text>
                  </Animated.View>
                );
              })}
            </ScrollView>
          </GestureDetector>}
        </View>}
      </View>
      {funded.length > 0 ? <OverflowMenu active={active} label="Filter budgets" blockOutsidePress
        dismissLabel="Dismiss budget status menu"
        actions={FUNDED_GROUPS.map(item => ({ key: item.id, label: item.title,
          icon: group === item.id ? "check" : item.icon, selected: group === item.id,
          onPress: () => setFilter(item.id) }))}
        renderTrigger={({ expanded, onPress, ref }) => (
          <BudgetWatchTrigger label={filterLabel} expanded={expanded} onPress={onPress} triggerRef={ref} />
        )} /> : <BudgetWatchTrigger label="Set a budget" onPress={onOpen} />}
    </View>
  );
}

function BudgetWatchTrigger({ label, expanded, onPress, triggerRef }: {
  label: string;
  expanded?: boolean;
  onPress: () => void;
  triggerRef?: React.Ref<View>;
}) {
  const { colors } = useTheme();
  return (
    <Pressable ref={triggerRef} accessibilityRole="button" accessibilityLabel={`Budget watch, ${label}`}
      accessibilityState={{ expanded }} onPress={onPress}
      style={({ pressed }) => [styles.filterButton, pressed && styles.filterPressed]}>
      <View style={styles.filterHeading}>
        <Icon name="wallet-outline" size={16} color={colors.onPrimary} />
        <Text style={[styles.filterTitle, { color: colors.onPrimary }]}>Budget watch</Text>
      </View>
      <View style={styles.filterValue}>
        <Text style={[styles.filterText, { color: colors.onPrimary }]}>{label}</Text>
        <Icon name={expanded === undefined ? "plus" : expanded ? "chevron-up" : "chevron-down"} size={19} color={colors.onPrimary} />
      </View>
    </Pressable>
  );
}

function BudgetRing({ progress, color, trackColor, icon, iconColor }: {
  progress: number;
  color: string;
  trackColor: string;
  icon: React.ComponentProps<typeof Icon>["name"];
  iconColor: string;
}) {
  const paint = { borderTopColor: color, borderRightColor: color };
  const rightRotation = -135 + Math.min(progress, 0.5) * 360;
  const leftRotation = 45 + Math.max(0, progress - 0.5) * 360;
  return <View style={styles.ring}>
    <View style={[styles.track, { borderColor: trackColor }]} />
    {progress > 0 && <View style={[styles.clip, styles.clipRight]}>
      <View style={[styles.arc, paint, { right: 0, transform: [{ rotate: `${rightRotation}deg` }] }]} />
    </View>}
    {progress > 0.5 && <View style={[styles.clip, styles.clipLeft]}>
      <View style={[styles.arc, paint, { left: 0, transform: [{ rotate: `${leftRotation}deg` }] }]} />
    </View>}
    <CategoryIconBadge icon={icon} color={iconColor} />
  </View>;
}

const styles = StyleSheet.create({
  backCard: {
    ...StyleSheet.absoluteFillObject, top: "50%",
    borderTopLeftRadius: 0, borderTopRightRadius: 0,
  },
  content: { padding: 14 },
  filterButton: { minHeight: 48, paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  filterPressed: { opacity: 0.75 },
  filterHeading: { flexDirection: "row", alignItems: "center", flexShrink: 1, gap: 6 },
  filterTitle: { fontSize: 14, fontWeight: "800", flexShrink: 1 },
  filterValue: { flexDirection: "row", alignItems: "center", flexShrink: 1, gap: 6 },
  filterText: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  carousel: { gap: TILE_GAP },
  carouselFrame: { minHeight: TILE_SIZE },
  tile: { width: TILE_SIZE, height: TILE_SIZE, borderWidth: 1, borderRadius: 20, justifyContent: "center", alignItems: "center", gap: 4, padding: 7 },
  ring: { width: RING_SIZE, height: RING_SIZE, alignItems: "center", justifyContent: "center", marginBottom: 2 },
  track: { ...StyleSheet.absoluteFillObject, borderRadius: HALF_RING, borderWidth: 3 },
  clip: { position: "absolute", top: 0, bottom: 0, width: HALF_RING, overflow: "hidden" },
  clipLeft: { left: 0 },
  clipRight: { right: 0 },
  arc: { position: "absolute", top: 0, width: RING_SIZE, height: RING_SIZE, borderRadius: HALF_RING, borderWidth: 3, borderColor: "transparent" },
  category: { maxWidth: "100%", fontSize: 13, fontWeight: "800", textAlign: "center" },
  amount: { maxWidth: "100%", fontSize: 12, fontWeight: "700", textAlign: "center" },
  empty: { alignItems: "center", gap: 4, paddingVertical: 8 },
  emptyTitle: { fontSize: 14, fontWeight: "800" },
  note: { fontSize: 12, textAlign: "center" },
});
