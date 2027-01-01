import React from "react";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import type { Gesture } from "react-native-gesture-handler";
import { useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useDerivedValue, type SharedValue } from "react-native-reanimated";
import { useAppShell } from "@/components/AppShellContext";
import { MainEntrance } from "@/components/animations/MainEntrance";
import { DesignText as Text } from "@/components/DesignText";
import { MonthEmptyState } from "@/components/MonthEmptyState";
import { MultiChoiceToggle, TypeToggle, useMultiChoiceMotion } from "@/components/TypeToggle";
import { useTabBarHeight } from "@/components/tabbar/TabBarContext";
import { useTypeToggleMotion } from "@/components/useTypeToggleMotion";
import { useAppDispatch } from "@/hooks/Redux";
import { openAddModal, openViewModal } from "@/modules/Core/Slices/TransactionSlice";
import { colorTreatment } from "@/theme/colorTreatment";
import { getCategoryColor, getCategoryIconName } from "@/utils/Helpers";
import type { TransactionType } from "@/utils/Types";
import { calculateInsights, type Group } from "../calculations";
import { dailyActivityDetail } from "../dailyActivityDetail";
import { useInsights } from "../hooks/useInsights";
import { DetailsSheet, type Detail } from "../sheets/DetailsSheet";
import { spendingRingSegments } from "../spendingRingModel";
import { formatInsightAmount } from "../Utils";
import { CashFlowRing, type RingSector } from "./CashFlowRing";
import { CategorySection } from "./CategorySection";
import { ActivityHeatmap } from "../charts/Charts";
import { YEAR_ACTIVITY_MODES, YearActivityChart, YearMonthGrid, type YearActivityMode } from "./YearActivity";
import { MonthDayTotals } from "./MonthDayTotals";

type LegendItem = {
  id: string;
  label: string;
  amount: number;
  color: string;
  icon: React.ComponentProps<typeof Icon>["name"];
  groups: Group[];
};

const TYPES = ["expense", "income"] as const;
const VIEW_MODES = ["chart", "month", "activity"] as const;
const MAX_SEGMENTS = 10;
const RESERVED_CATEGORY_ROWS = Math.ceil(MAX_SEGMENTS / 2);

export function InsightsView({ workspaceCurrency, month, onMonthChange, initialMonth, pagePan }: {
  workspaceCurrency: string;
  month?: string;
  onMonthChange?: (month: string) => void;
  initialMonth?: string;
  pagePan?: ReturnType<typeof Gesture.Pan>;
}) {
  const insights = useInsights(workspaceCurrency, true, { month, onMonthChange });
  const { data, currency, colors: categoryColors, icons: categoryIcons } = insights;
  const theme = useTheme();
  const { activeTab } = useAppShell();
  const dispatch = useAppDispatch();
  const tabBarHeight = useTabBarHeight();
  const { bottom } = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [{ width, height }, setViewport] = React.useState({ width: 0, height: 0 });
  const [type, setType] = React.useState<TransactionType>("expense");
  const [view, setView] = React.useState<(typeof VIEW_MODES)[number]>("chart");
  const viewMotion = useMultiChoiceMotion(view, VIEW_MODES, setView, 360);
  const [activityMode, setActivityMode] = React.useState<YearActivityMode>("combined");
  const activityModeMotion = useMultiChoiceMotion(activityMode, YEAR_ACTIVITY_MODES, setActivityMode, 320);
  const ringDrawProgress = useDerivedValue(() => Math.max(0, 1 - viewMotion.progress.value * 2));
  const activityDrawProgress = useDerivedValue(() => Math.max(0, Math.min(1, (viewMotion.progress.value - 1.5) * 2)));
  const calendarDrawProgress = useDerivedValue(() => {
    const position = viewMotion.progress.value;
    return position <= 1
      ? Math.max(0, Math.min(1, (position - 0.5) * 2))
      : Math.max(0, Math.min(1, (1.5 - position) * 2));
  });
  const ringSceneStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - viewMotion.progress.value * 2),
    transform: [{ translateY: -viewMotion.progress.value * 18 }],
  }));
  const calendarSceneStyle = useAnimatedStyle(() => {
    const position = viewMotion.progress.value;
    const progress = position <= 1
      ? Math.max(0, Math.min(1, (position - 0.5) * 2))
      : Math.max(0, Math.min(1, (1.5 - position) * 2));
    return { opacity: progress, transform: [{ translateY: (1 - progress) * 18 }] };
  });
  const activitySceneStyle = useAnimatedStyle(() => {
    const progress = Math.max(0, Math.min(1, (viewMotion.progress.value - 1.5) * 2));
    return { opacity: progress, transform: [{ translateY: (1 - progress) * 18 }] };
  });
  const regularToggleStyle = useAnimatedStyle(() => {
    const progress = Math.max(0, Math.min(1, (viewMotion.progress.value - 1.5) * 2));
    return { opacity: 1 - progress, transform: [{ translateY: -progress * 10 }] };
  });
  const activityToggleStyle = useAnimatedStyle(() => {
    const progress = Math.max(0, Math.min(1, (viewMotion.progress.value - 1.5) * 2));
    return { opacity: progress, transform: [{ translateY: (1 - progress) * 10 }] };
  });
  const regularSlotStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - viewMotion.progress.value * 2),
    transform: [{ translateY: viewMotion.progress.value * 8 }],
  }));
  const activitySlotStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, (viewMotion.progress.value - 1.5) * 2)),
  }));
  const legendScroll = React.useRef<ScrollView>(null);
  const [detail, setDetail] = React.useState<Detail | null>(null);
  const [overflow, setOverflow] = React.useState<{ groups: Group[]; direction: TransactionType } | null>(null);
  const toggle = useTypeToggleMotion(type, setType, 440);
  React.useEffect(() => {
    legendScroll.current?.scrollTo({ y: 0, animated: false });
  }, [type]);
  const setMonth = insights.setMonth;
  React.useEffect(() => {
    if (initialMonth) setMonth(initialMonth);
  }, [initialMonth]); // eslint-disable-line react-hooks/exhaustive-deps
  const rowHeight = Math.max(40, Math.ceil(27 * fontScale));
  const palette = (color: string) => colorTreatment(color, theme.dark, false, theme.colors.background).foregroundColor;
  const itemsFor = (direction: TransactionType, groups: Group[]) => {
    const segments = spendingRingSegments(groups);
    const hasOverflow = segments.length > MAX_SEGMENTS;
    const direct = hasOverflow ? MAX_SEGMENTS - 1 : MAX_SEGMENTS;
    const items = segments.slice(0, direct).map(({ label, amount, group }): LegendItem => ({
      id: `category:${label}`, label, amount, groups: [group],
      color: palette(getCategoryColor(label, direction, categoryColors)),
      icon: getCategoryIconName(label, direction, categoryIcons) as LegendItem["icon"],
    }));
    if (hasOverflow) {
      const remaining = segments.slice(direct);
      items.push({
        id: "overflow", label: "Other", icon: "dots-horizontal", color: theme.colors.onSurfaceVariant,
        amount: remaining.reduce((total, item) => total + item.amount, 0),
        groups: remaining.map(item => item.group),
      });
    }
    return items;
  };
  const expense = itemsFor("expense", data.expenseCategories);
  const income = itemsFor("income", data.incomeCategories);
  const activeItems = type === "expense" ? expense : income;
  const rows = Math.ceil(Math.max(expense.length, income.length, 1) / 2);
  const hasYearEntries = data.year.months.some(row => row.incomeCount || row.expenseCount);
  const hasAnyData = data.current.length > 0 || hasYearEntries;
  const showTypeToggle = activeItems.length > 0 || (view === "month" && data.current.length > 0);
  const currencySpace = insights.currencies.length > 1 ? 44 : 0;
  const legendHeight = RESERVED_CATEGORY_ROWS * rowHeight;
  const diameter = Math.max(1, Math.min(300, width * 0.6, height * 0.6, height - 150 - currencySpace - legendHeight));
  const money = (amount: number) => formatInsightAmount(amount, currency);
  const openCategory = (category: Group, direction: TransactionType) => {
    const budget = direction === "expense" && insights.canCompareBudget
      ? insights.categoryBudgets[category.name] ?? 0 : 0;
    const trend = calculateInsights(
      insights.transactions.filter(row => row.category === category.name && row.type === direction),
      insights.month, currency, workspaceCurrency, insights.matchedDays, new Date(), insights.comparisonMonth ?? undefined,
    ).trend;
    setDetail({
      title: category.name,
      categoryIcon: {
        name: getCategoryIconName(category.name, direction, categoryIcons) as LegendItem["icon"],
        color: palette(getCategoryColor(category.name, direction, categoryColors)),
      },
      description: data.periodLabel,
      transactions: category.transactions,
      categoryType: direction,
      summary: { label: direction === "expense" ? "Spending recorded" : "Income recorded", value: money(category.amount) },
      budget: budget > 0 && Number.isFinite(budget) ? { amount: budget, spent: category.amount } : undefined,
      trend,
    });
  };
  const openItem = (item: LegendItem, direction: TransactionType) => {
    if (item.id === "overflow") setOverflow({ groups: item.groups, direction });
    else openCategory(item.groups[0], direction);
  };

  return <View style={[styles.viewport, { marginBottom: tabBarHeight + bottom }]}
    onLayout={({ nativeEvent: { layout } }) => setViewport(previous =>
      previous.height === layout.height && previous.width === layout.width ? previous : { height: layout.height, width: layout.width })}>
    {height > 0 && <MainEntrance ready={activeTab === "insights"} duration={480} distance={12} needsOffscreenAlphaCompositing>
      <View style={[styles.flow, { height }]}>
        {insights.currencies.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.currencyPicker}
            contentContainerStyle={styles.currencyOptions}>
            {insights.currencies.map(code => (
              <Pressable key={code} accessibilityRole="button" accessibilityState={{ selected: currency === code }}
                onPress={() => insights.setCurrency(code)} style={[styles.currency,
                  { backgroundColor: currency === code ? theme.colors.primaryContainer : theme.colors.surface }]}>
                <Text style={{ color: currency === code ? theme.colors.onPrimaryContainer : theme.colors.onSurface }}>{code}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        {hasAnyData && <View style={styles.viewToggle}>
          <MultiChoiceToggle value={view} options={VIEW_MODES}
            labels={["Chart", "Month", "Activity"]}
            icons={["chart-donut", "calendar-month-outline", "chart-bar"]} motion={viewMotion} />
        </View>}
        {!hasAnyData ? (
          <View style={styles.chart}>
            <MonthEmptyState insights active={activeTab === "insights"}
              onAdd={() => dispatch(openAddModal({ type, date: null }))} />
          </View>
        ) : <>
          <View style={styles.chart}>
            <Animated.View pointerEvents={view === "chart" ? "auto" : "none"}
              style={[StyleSheet.absoluteFillObject, styles.chartScene, ringSceneStyle]}>
              {activeItems.length && data.current.length > 0 ? (
                <View style={[styles.ring, { width: diameter, height: diameter }]}>
                  <CashFlowRing expense={sectors(expense)} income={sectors(income)} progress={toggle.progress}
                    drawProgress={ringDrawProgress} size={diameter} isIncome={type === "income"} onSelect={index => {
                      const item = activeItems[index];
                      if (item) openItem(item, type);
                    }} />
                  <RingTotal type={type} expense={money(data.expense)} income={money(data.income)}
                    size={diameter} progress={toggle.progress} />
                </View>
              ) : (
                <MonthEmptyState insights active={activeTab === "insights"}
                  onAdd={() => dispatch(openAddModal({ type, date: null }))} />
              )}
            </Animated.View>
            <Animated.View pointerEvents={view === "month" ? "auto" : "none"}
              style={[StyleSheet.absoluteFillObject, styles.chartScene, calendarSceneStyle]}>
              {data.current.length > 0 ? <View style={styles.calendarContent}>
                <ActivityHeatmap days={data.days} type={type} money={money} dragProgress={toggle.progress}
                  staggerProgress={calendarDrawProgress}
                  onDay={day => setDetail(dailyActivityDetail(day, type, money))} />
              </View> : <MonthEmptyState insights active={activeTab === "insights"}
                onAdd={() => dispatch(openAddModal({ type, date: null }))} />}
            </Animated.View>
            <Animated.View pointerEvents={view === "activity" ? "auto" : "none"}
              style={[StyleSheet.absoluteFillObject, styles.chartScene, activitySceneStyle]}>
              <View style={styles.yearContent}>
                <YearActivityChart year={data.year} selectedMonth={insights.month} mode={activityMode} money={money} />
              </View>
            </Animated.View>
          </View>
          {(showTypeToggle || hasYearEntries) && <View style={styles.toggleSlot}>
            {showTypeToggle && <Animated.View pointerEvents={view === "activity" ? "none" : "auto"}
              style={[styles.toggle, styles.toggleOverlay, regularToggleStyle]}>
              <TypeToggle value={type} motion={toggle} pagePan={pagePan} radius={24} />
            </Animated.View>}
            {hasYearEntries && <Animated.View pointerEvents={view === "activity" ? "auto" : "none"}
              style={[styles.toggle, styles.toggleOverlay, activityToggleStyle]}>
              <MultiChoiceToggle value={activityMode} options={YEAR_ACTIVITY_MODES}
                labels={["Expense", "Income", "Combined"]}
                icons={["trending-down", "trending-up", "scale-balance"]}
                motion={activityModeMotion} revealLastProgress={activityDrawProgress} />
            </Animated.View>}
          </View>}
          <View style={[styles.legend, { height: legendHeight }]}>
            {activeItems.length > 0 && <Animated.View pointerEvents={view === "activity" ? "none" : "auto"}
              style={[StyleSheet.absoluteFillObject, regularSlotStyle]}>
              <ScrollView ref={legendScroll} nestedScrollEnabled style={StyleSheet.absoluteFill}
                scrollEnabled={rows * rowHeight > legendHeight} bounces={false} overScrollMode="never">
                <View style={{ height: legendHeight }}>
                  {TYPES.map(direction => (
                    <Legend key={direction} direction={direction} active={direction === type}
                      items={direction === "expense" ? expense : income} rowHeight={rowHeight} money={money}
                      progress={toggle.progress} onSelect={item => openItem(item, direction)} />
                  ))}
                </View>
              </ScrollView>
            </Animated.View>}
            <Animated.View pointerEvents={view === "month" ? "auto" : "none"}
              style={[StyleSheet.absoluteFillObject, calendarSceneStyle]}>
              <MonthDayTotals days={data.days} type={type} money={money} height={legendHeight}
                onDay={day => setDetail(dailyActivityDetail(day, type, money))} />
            </Animated.View>
            {hasYearEntries && <Animated.View pointerEvents={view === "activity" ? "auto" : "none"}
              style={[StyleSheet.absoluteFillObject, activitySlotStyle]}>
              <YearMonthGrid year={data.year} mode={activityMode} money={money} height={legendHeight}
                onMonth={key => { insights.setMonth(key); viewMotion.select("month"); }} />
            </Animated.View>}
          </View>
        </>}
      </View>
    </MainEntrance>}
    <DetailsSheet detail={detail} panel={overflow ? {
      title: "Other categories",
      description: data.periodLabel,
      content: <CategorySection showAll type={overflow.direction} groups={overflow.groups} money={money}
        icons={categoryIcons} colors={categoryColors} onSelect={group => openCategory(group, overflow.direction)} />,
    } : null}
      onBack={() => setDetail(null)} onClose={() => { setDetail(null); setOverflow(null); }} money={money}
      onTransaction={id => dispatch(openViewModal(id))} />
  </View>;
}

function sectors(items: LegendItem[]): RingSector[] {
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  let start = 0;
  return items.map(({ amount, color }) => {
    const sweep = total > 0 ? amount / total * 360 : 0;
    const slice = { start, sweep, color };
    start += sweep;
    return slice;
  });
}

function RingTotal({ type, expense, income, size, progress }: {
  type: TransactionType;
  expense: string;
  income: string;
  size: number;
  progress: SharedValue<number>;
}) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const expenseGlyphs = Array.from(expense);
  const incomeGlyphs = Array.from(income);
  const count = Math.max(expenseGlyphs.length, incomeGlyphs.length);
  const expensePadding = count - expenseGlyphs.length;
  const incomePadding = count - incomeGlyphs.length;
  const scale = Math.max(1, fontScale);
  const fontSize = Math.min(50, size * 0.17, size * 0.67 / (count * 0.65 * scale));
  const lineHeight = Math.ceil(fontSize * scale * 1.22);
  const spending = type === "expense";
  const [eyebrow, setEyebrow] = React.useState("Spent");
  useAnimatedReaction(
    () => {
      const amount = progress.value;
      return amount < 0.5
        ? "Spent".slice(0, Math.round((1 - amount * 2) * 5))
        : "Earned".slice(0, Math.round((amount * 2 - 1) * 6));
    },
    (label, previous) => {
      if (label !== previous) runOnJS(setEyebrow)(label);
    },
  );
  return <View pointerEvents="none" accessible style={styles.total}
    accessibilityLabel={`${spending ? "Total spent" : "Total income"}, ${spending ? expense : income}`}>
    <Text style={[styles.totalLabel, { color: colors.onSurfaceVariant }]}>{eyebrow || "\u00a0"}</Text>
    <View style={{ width: count * fontSize * scale * 0.65, height: lineHeight }}>
      {Array.from({ length: count }, (_, index) => <RollingDigit key={index}
        from={expenseGlyphs[index - expensePadding] ?? ""} to={incomeGlyphs[index - incomePadding] ?? ""}
        fromColumn={index - expensePadding / 2} toColumn={index - incomePadding / 2}
        progress={progress} delay={Math.min(count - index - 1, 7) * 0.045}
        width={fontSize * scale * 0.65} height={lineHeight} fontSize={fontSize} color={colors.onSurface} />)}
    </View>
  </View>;
}

function RollingDigit({ from, to, fromColumn, toColumn, progress, delay, width, height, fontSize, color }: {
  from: string;
  to: string;
  fromColumn: number;
  toColumn: number;
  progress: SharedValue<number>;
  delay: number;
  width: number;
  height: number;
  fontSize: number;
  color: string;
}) {
  const roll = useAnimatedStyle(() => {
    const phase = Math.max(0, Math.min(1, (progress.value - delay) / 0.68));
    return { transform: [{ translateY: from === to ? 0 : -phase * height }] };
  });
  const position = useAnimatedStyle(() => ({
    transform: [{ translateX: (fromColumn + (toColumn - fromColumn) * progress.value) * width }],
  }));
  return <Animated.View style={[{ position: "absolute", left: 0, top: 0, width, height, overflow: "hidden" }, position]}>
    <Animated.View style={roll}>
      {[from, to].map((glyph, index) => (
        <View key={index} style={{ height, justifyContent: "center" }}>
          <Text numberOfLines={1} adjustsFontSizeToFit
            style={{ fontSize, color, fontWeight: "800", fontVariant: ["tabular-nums"], textAlign: "center" }}>{glyph}</Text>
        </View>
      ))}
    </Animated.View>
  </Animated.View>;
}

function Legend({ direction, items, active, rowHeight, money, progress, onSelect }: {
  direction: TransactionType;
  items: LegendItem[];
  active: boolean;
  rowHeight: number;
  money: (amount: number) => string;
  progress: SharedValue<number>;
  onSelect: (item: LegendItem) => void;
}) {
  const { colors } = useTheme();
  return <View style={[StyleSheet.absoluteFill, !items.length && styles.emptyLegend]}
    pointerEvents={active ? "auto" : "none"} accessibilityElementsHidden={!active}
    importantForAccessibility={active ? "auto" : "no-hide-descendants"}>
    {items.length === 0 ? (
      <LegendFlip income={direction === "income"} index={0} progress={progress}>
        <Text style={[styles.emptyText, { color: colors.onSurfaceVariant }]}>
          {direction === "expense" ? "No spending recorded" : "No income recorded"}
        </Text>
      </LegendFlip>
    ) : (
      <View style={styles.legendGrid}>
        {items.map((item, index) => (
          <View key={item.id} style={{ width: "50%", height: rowHeight, paddingHorizontal: 5 }}>
            <LegendFlip income={direction === "income"} index={index} progress={progress}>
              <Pressable accessibilityRole="button" accessibilityLabel={`${item.label}, ${money(item.amount)}`}
                onPress={() => onSelect(item)} style={({ pressed }) => [styles.legendRow, { minHeight: rowHeight, opacity: pressed ? 0.6 : 1 }]}>
                <Icon name={item.icon} size={16} color={item.color} accessible={false} />
                <Text numberOfLines={1} style={[styles.legendName, { color: colors.onSurfaceVariant }]}>{item.label}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}
                  style={[styles.legendAmount, { color: colors.onSurface }]}>{money(item.amount)}</Text>
              </Pressable>
            </LegendFlip>
          </View>
        ))}
      </View>
    )}
  </View>;
}

function LegendFlip({ income, index, progress, children }: {
  income: boolean;
  index: number;
  progress: SharedValue<number>;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const start = (income ? 0.49 : 0) + Math.min(index, 6) * 0.045;
    const phase = Math.max(0, Math.min(1, (progress.value - start) / 0.19));
    return {
      opacity: income ? phase : 1 - phase,
      transform: [{ perspective: 300 }, { rotateX: `${income ? 75 * (1 - phase) : -75 * phase}deg` }],
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, minHeight: 0 },
  flow: { width: "100%", maxWidth: 720, alignSelf: "center", alignItems: "center", paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14 },
  viewToggle: { width: "100%", maxWidth: 250, marginTop: 2 },
  toggle: { width: "100%", maxWidth: 250 },
  toggleSlot: { width: "100%", maxWidth: 250, height: 62, alignSelf: "center", justifyContent: "center" },
  toggleOverlay: { position: "absolute", left: 0, right: 0, top: 0 },
  currencyPicker: { flexGrow: 0, maxHeight: 38, marginTop: 6 },
  currencyOptions: { alignItems: "center", gap: 6 },
  currency: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16 },
  chart: { flex: 1, minHeight: 0, width: "100%", justifyContent: "center", marginTop: 8, marginBottom: 12 },
  chartScene: { alignItems: "center", justifyContent: "center" },
  calendarContent: { width: "100%" },
  yearContent: { width: "100%", flex: 1, minHeight: 0 },
  ring: { justifyContent: "center", alignItems: "center" },
  total: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", gap: 2 },
  totalLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
  legend: { width: "100%", maxWidth: 510, flexGrow: 0, minHeight: 0, marginTop: 8 },
  legendGrid: { flexDirection: "row", flexWrap: "wrap" },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendName: { flex: 1, minWidth: 0, fontSize: 12 },
  legendAmount: { maxWidth: "48%", fontSize: 12, fontWeight: "700" },
  emptyLegend: { alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 14, textAlign: "center" },
});
