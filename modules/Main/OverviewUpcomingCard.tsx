import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Button, useTheme } from "react-native-paper";
import Animated, {
  cancelAnimation, Easing, FadeIn, interpolate, runOnJS, runOnUI, useAnimatedStyle, useSharedValue, withTiming, type SharedValue,
} from "react-native-reanimated";
import { CategoryIconBadge } from "@/components/CategoryIconBadge";
import { DesignText as Text } from "@/components/DesignText";
import { useMotionEnabled } from "@/components/animations/Motion";
import { daysInMonth } from "@/modules/Insights/calculations";
import { frequencyLabel, localDate, nextOccurrence, shiftDays, validDate, type RecurringTemplate } from "@/modules/Recurring/model";
import { useRecurring } from "@/modules/Recurring/useRecurring";
import { useOverviewCardSurface } from "./ConsistencyCard";
import { ledgerMoney } from "./presentation";

const DAY_HEIGHT = 42;
const DAY_MS = 86_400_000;
const SLOT_OFFSETS = [-2, -1, 0, 1, 2];
const WHEEL_SETTLE = { duration: 190, easing: Easing.out(Easing.cubic) };
const ENTRY_GAP = 8;
const ENTRY_PEEK = 28;
const ENTRY_MIN_HEIGHT = 140;

type ScheduledEntry = { date: string; template: RecurringTemplate; recorded: boolean };

function dayOffset(start: string, end: string) {
  return (Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / DAY_MS;
}

export function OverviewUpcomingCard({ month, workspaceId, currency, active, onOpen, pagePan, overviewScroll, showEntries }: {
  month: string;
  workspaceId: string;
  currency: string;
  active: boolean;
  onOpen: () => void;
  pagePan: ReturnType<typeof Gesture.Pan>;
  overviewScroll: ReturnType<typeof Gesture.Native>;
  showEntries: boolean;
}) {
  const { colors } = useTheme();
  const surface = useOverviewCardSurface();
  const { templates, occurrences, loading, error, refresh } = useRecurring(workspaceId, active);
  const today = localDate();
  const firstDate = `${month}-01`;
  const lastDate = `${month}-${daysInMonth(month)}`;
  const activeTemplates = new Map(templates.filter(item => !item.paused && !item.deleted).map(item => [item.id, item]));
  const schedule = new Map<string, ScheduledEntry>();
  const add = (date: string, template: RecurringTemplate, recorded = false) => {
    if (date >= firstDate && date <= lastDate && validDate(date)) {
      schedule.set(template.id + ":" + date, { date, template, recorded });
    }
  };
  const forecastStart = firstDate > today ? firstDate : today;
  if (forecastStart <= lastDate) {
    for (const template of activeTemplates.values()) {
      let date = template.nextDate < forecastStart
        ? nextOccurrence(template.startDate, template.frequency, shiftDays(forecastStart, -1))
        : template.nextDate;
      while (date <= lastDate && validDate(date)) {
        add(date, template);
        if (date === lastDate) break;
        date = nextOccurrence(template.startDate, template.frequency, date);
      }
    }
  }
  for (const occurrence of occurrences) {
    const template = activeTemplates.get(occurrence.templateId);
    if (!template) continue;
    if (occurrence.status === "pending" || occurrence.status === "confirmed") {
      add(occurrence.dueDate, template, occurrence.status === "confirmed");
    } else {
      schedule.delete(template.id + ":" + occurrence.dueDate);
    }
  }
  const scheduled = Array.from(schedule.values()).sort((a, b) => a.date.localeCompare(b.date));
  const scheduledDates = new Set(scheduled.map(entry => entry.date));
  const [chosenDate, setChosenDate] = React.useState<string | null>(null);
  const [previewWidth, setPreviewWidth] = React.useState(0);
  const defaultDate = today >= firstDate && today <= lastDate ? today : firstDate;
  const selectedDate = chosenDate && chosenDate >= firstDate && chosenDate <= lastDate
    ? chosenDate : scheduled.find(entry => entry.date >= defaultDate)?.date ?? defaultDate;
  const entries = scheduled.filter(entry => entry.date === selectedDate);
  const emptyTitle = scheduled.length ? "Nothing due this day" : "Nothing scheduled";
  const emptyAction = scheduled.length ? "View recurring" : "Set up recurring";
  const showingEntries = showEntries && !loading && !error && entries.length > 0 && previewWidth > 0;
  const previouslyShowingEntries = React.useRef(false);
  const staggerEntries = showingEntries && !previouslyShowingEntries.current;
  React.useLayoutEffect(() => {
    previouslyShowingEntries.current = showingEntries;
  }, [showingEntries]);

  return (
    <View style={styles.row}>
      <DateWheel firstDate={firstDate} lastDate={lastDate} selectedDate={selectedDate} scheduledDates={scheduledDates}
        active={active} pagePan={pagePan} overviewScroll={overviewScroll} onSelect={setChosenDate} />
      <View style={styles.preview} onLayout={event => setPreviewWidth(event.nativeEvent.layout.width)}>
        {!loading && !error && entries.length > 0 ? (
          showingEntries && (
            <EntryCarousel key={`${selectedDate}:${previewWidth}:${entries.length}`}
              width={previewWidth} entries={entries} currency={currency} active={active}
              pagePan={pagePan} overviewScroll={overviewScroll} today={today} staggerEntries={staggerEntries} />
          )
        ) : (
          <View style={[surface, styles.entryCard, styles.emptyCard]}>
            <CategoryIconBadge icon="calendar-blank-outline" color={colors.primary} />
            <Text style={[styles.entryName, styles.emptyTitle, { color: colors.onSurface }]}>
              {loading ? "Loading schedules…" : error ? "Couldn’t load schedules" : emptyTitle}
            </Text>
            {!loading && (
              <Button compact style={styles.emptyAction} onPress={error ? refresh : onOpen}>
                {error ? "Retry" : emptyAction}
              </Button>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

function DateWheel({ firstDate, lastDate, selectedDate, scheduledDates, active, pagePan, overviewScroll, onSelect }: {
  firstDate: string;
  lastDate: string;
  selectedDate: string;
  scheduledDates: ReadonlySet<string>;
  active: boolean;
  pagePan: ReturnType<typeof Gesture.Pan>;
  overviewScroll: ReturnType<typeof Gesture.Native>;
  onSelect: (date: string) => void;
}) {
  const motion = useMotionEnabled();
  const selected = dayOffset(firstDate, selectedDate);
  const last = dayOffset(firstDate, lastDate);
  const position = useSharedValue(selected);
  const start = useSharedValue(0);
  React.useLayoutEffect(() => { position.value = selected; }, [firstDate, position, selected]);
  const commit = (index: number) => onSelect(shiftDays(firstDate, index));
  const choose = (index: number) => {
    position.value = withTiming(index, { ...WHEEL_SETTLE, duration: motion ? WHEEL_SETTLE.duration : 0 }, finished => {
      if (finished) runOnJS(commit)(index);
    });
  };
  const pan = Gesture.Pan().enabled(active)
    .activeOffsetY([-7, 7]).failOffsetX([-12, 12])
    .blocksExternalGesture(pagePan, overviewScroll)
    .onStart(() => {
      cancelAnimation(position);
      start.value = position.value;
    })
    .onUpdate(event => {
      const drag = Math.max(-1, Math.min(1, -event.translationY / DAY_HEIGHT));
      position.value = Math.max(0, Math.min(last, start.value + drag));
    })
    .onEnd((event, success) => {
      if (!success) return;
      const delta = -event.translationY / DAY_HEIGHT;
      const step = Math.sign(delta) * Math.min(1, Math.round(Math.abs(delta)));
      const target = Math.max(0, Math.min(last, Math.round(start.value) + step));
      position.value = withTiming(target, { ...WHEEL_SETTLE, duration: motion ? WHEEL_SETTLE.duration : 0 }, finished => {
        if (finished) runOnJS(commit)(target);
      });
    })
    .onFinalize((_event, success) => {
      if (!success) position.value = withTiming(selected, { duration: motion ? WHEEL_SETTLE.duration : 0 });
    });

  return <GestureDetector gesture={pan}>
    <View collapsable={false} style={styles.wheel}>
      {SLOT_OFFSETS.map(offset => {
        const index = selected + offset;
        const date = shiftDays(firstDate, index);
        const selectable = index >= 0 && index <= last;
        return <WheelDate key={date} date={date} index={index} position={position} selected={offset === 0}
          visible={Math.abs(offset) <= 1} selectable={selectable}
          scheduled={scheduledDates.has(date)} onPress={() => choose(index)} />;
      })}
    </View>
  </GestureDetector>;
}

function WheelDate({ date, index, position, selected, visible, selectable, scheduled, onPress }: {
  date: string;
  index: number;
  position: SharedValue<number>;
  selected: boolean;
  visible: boolean;
  selectable: boolean;
  scheduled: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const time = new Date(date + "T12:00:00");
  const arc = useAnimatedStyle(() => {
    const offset = index - position.value;
    const distance = Math.min(1, Math.abs(offset));
    return {
      opacity: interpolate(distance, [0, 1], [1, 0.75]),
      transform: [{ translateY: offset * DAY_HEIGHT }, { translateX: -distance * 6 }, { scale: 1 - distance * 0.16 }],
    };
  });
  return <Animated.View style={[styles.wheelSlot, arc]} accessibilityElementsHidden={!visible}
    importantForAccessibility={visible ? "auto" : "no-hide-descendants"}>
    <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled: !selectable }}
      accessibilityLabel={time.toLocaleDateString(undefined, { dateStyle: "full" }) + (scheduled ? ", recurring entries" : "")}
      disabled={!selectable || !visible} onPress={onPress} style={[styles.day, {
        backgroundColor: selected ? colors.primary : colors.surface,
        borderColor: selected ? colors.primary : colors.outlineVariant,
      }]}>
      <Text numberOfLines={1} style={[styles.dayText, { color: selected ? colors.onPrimary : colors.onSurface }]}>
        {time.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
      </Text>
      {scheduled ? <View style={[styles.marker, { backgroundColor: selected ? colors.onPrimary : colors.primary }]} /> : null}
    </Pressable>
  </Animated.View>;
}

function EntryCarousel({ entries, currency, active, pagePan, overviewScroll, today, width, staggerEntries }: {
  entries: ScheduledEntry[];
  currency: string;
  active: boolean;
  pagePan: ReturnType<typeof Gesture.Pan>;
  overviewScroll: ReturnType<typeof Gesture.Native>;
  today: string;
  width: number;
  staggerEntries: boolean;
}) {
  const motion = useMotionEnabled();
  const [page, setPage] = React.useState(0);
  const last = entries.length - 1;
  const pageable = last > 0;
  const peek = pageable ? Math.min(ENTRY_PEEK, width * 0.12) : 0;
  const gap = pageable ? ENTRY_GAP : 0;
  const cardWidth = width - peek - gap;
  const stride = cardWidth + gap;
  const maxOffset = Math.max(0, last * stride - peek - gap);
  const offset = useSharedValue(0);
  const start = useSharedValue(0);
  const settled = useSharedValue(0);
  const positionForPage = (index: number) => {
    "worklet";
    return Math.min(index * stride, maxOffset);
  };
  const settle = (index: number) => {
    "worklet";
    settled.value = index;
    offset.value = withTiming(positionForPage(index), { ...WHEEL_SETTLE, duration: motion ? WHEEL_SETTLE.duration : 0 });
    runOnJS(setPage)(index);
  };

  const pan = Gesture.Pan().enabled(active && pageable)
    .activeOffsetX([-8, 8]).failOffsetY([-10, 10])
    .blocksExternalGesture(pagePan, overviewScroll)
    .onStart(() => {
      cancelAnimation(offset);
      start.value = offset.value;
    })
    .onUpdate(event => {
      offset.value = Math.max(0, Math.min(maxOffset, start.value - event.translationX));
    })
    .onEnd((_event, success) => {
      if (!success) return;
      const nearest = Math.min(last - 1, Math.round(offset.value / stride));
      const target = offset.value >= (positionForPage(nearest) + maxOffset) / 2 ? last : nearest;
      settle(target);
    })
    .onFinalize((_event, success) => {
      if (!success) offset.value = withTiming(positionForPage(settled.value), {
        ...WHEEL_SETTLE, duration: motion ? WHEEL_SETTLE.duration : 0,
      });
    });

  const track = useAnimatedStyle(() => ({ transform: [{ translateX: -offset.value }] }));

  return <GestureDetector gesture={pan}>
    <Animated.View style={styles.entryGestureArea}>
      <Animated.View style={[styles.entryTrack, { gap }, track]}>
        {entries.map((entry, index) => (
          <ScheduleEntryCard key={entry.template.id} entry={entry} currency={currency} today={today}
            width={cardWidth} snapOffset={positionForPage(index)} scaleInterval={stride - peek - gap} offset={offset}
            current={index === page} entranceDelay={motion && active && staggerEntries ? Math.min(index, 6) * 85 : undefined}
            onPrevious={index > 0 ? () => runOnUI(settle)(index - 1) : undefined}
            onNext={index < last ? () => runOnUI(settle)(index + 1) : undefined} />
        ))}
      </Animated.View>
    </Animated.View>
  </GestureDetector>;
}

function ScheduleEntryCard({ entry, currency, today, width, snapOffset, scaleInterval, offset, current, entranceDelay, onPrevious, onNext }: {
  entry: ScheduledEntry;
  currency: string;
  today: string;
  width: number;
  snapOffset: number;
  scaleInterval: number;
  offset: SharedValue<number>;
  current: boolean;
  entranceDelay?: number;
  onPrevious?: () => void;
  onNext?: () => void;
}) {
  const { colors } = useTheme();
  const surface = useOverviewCardSurface();
  const { form, icon, color, frequency } = entry.template;
  const status = entry.recorded ? "Transaction added" : entry.date < today ? "Not added" : entry.date === today ? "Due today" : "Upcoming";
  const amount = (form.type === "income" ? "+" : "−") + ledgerMoney(form.amount, form.currencyCode || currency);
  const previewScale = useAnimatedStyle(() => {
    const distance = Math.min(1, Math.abs(offset.value - snapOffset) / Math.max(1, scaleInterval));
    return { transform: [{ scaleY: interpolate(distance, [0, 1], [1, 0.88]) }] };
  });

  return (
    <Animated.View needsOffscreenAlphaCompositing
      entering={entranceDelay === undefined ? undefined : FadeIn.duration(390).delay(entranceDelay)}
      accessible={current} accessibilityElementsHidden={!current}
      importantForAccessibility={current ? "auto" : "no-hide-descendants"}
      accessibilityLabel={`${form.title}, ${form.category}, ${amount}, ${form.account}, ${frequencyLabel(frequency)}, ${status}`}
      accessibilityActions={[
        ...(onPrevious ? [{ name: "decrement", label: "Previous transaction" }] : []),
        ...(onNext ? [{ name: "increment", label: "Next transaction" }] : []),
      ]}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => {
        if (actionName === "decrement") onPrevious?.();
        if (actionName === "increment") onNext?.();
      }}
      style={[styles.entryCard, { width }, previewScale]}>
      <View pointerEvents="none" style={[surface, styles.backCard, {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
      }]} />
      <View style={styles.accentHeader}>
        <View style={styles.entryMeta}>
          <Icon name="repeat" size={15} color={colors.onPrimary} accessible={false} />
          <Text style={[styles.entryDetail, { color: colors.onPrimary }]}>{frequencyLabel(frequency)}</Text>
        </View>
        <View style={[styles.entryMeta, styles.status]}>
          <Icon name={entry.recorded ? "check-circle-outline" : "clock-outline"} size={15} color={colors.onPrimary} accessible={false} />
          <Text style={[styles.entryDetail, { color: colors.onPrimary }]}>{status}</Text>
        </View>
      </View>
      <View style={[surface, styles.entryFace]}>
        <View style={styles.entryHeader}>
          <CategoryIconBadge icon={icon as React.ComponentProps<typeof Icon>["name"]} color={color}
            style={[styles.categoryBadge, { backgroundColor: colors.surfaceVariant }]} />
          <View style={styles.entryLabels}>
            <Text numberOfLines={1} style={[styles.entryName, { color: colors.onSurface }]}>{form.title}</Text>
            <Text numberOfLines={1} style={[styles.entryDetail, { color: colors.onSurfaceVariant }]}>{form.category}</Text>
          </View>
        </View>
        <View style={styles.amountRow}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}
            style={[styles.amount, { color: colors.onSurface }]}>{amount}</Text>
          <View style={[styles.entryMeta, styles.account]}>
            <Icon name="wallet-outline" size={16} color={colors.onSurfaceVariant} accessible={false} />
            <Text numberOfLines={1} style={[styles.entryDetail, { color: colors.onSurfaceVariant }]}>{form.account}</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  preview: { flex: 1, minWidth: 0, minHeight: ENTRY_MIN_HEIGHT, overflow: "hidden" },
  entryGestureArea: { minWidth: 0 },
  entryTrack: { flexDirection: "row" },
  entryCard: { minHeight: ENTRY_MIN_HEIGHT },
  backCard: {
    ...StyleSheet.absoluteFillObject, bottom: "50%",
    borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
  },
  entryFace: {
    flex: 1, justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 10, gap: 6,
  },
  entryHeader: { flexDirection: "row", alignItems: "center", gap: 9 },
  categoryBadge: { width: 34, height: 34, borderRadius: 11 },
  entryLabels: { flex: 1, minWidth: 0, gap: 2 },
  entryDetail: { fontSize: 12, fontWeight: "600", flexShrink: 1 },
  amountRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  entryMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  accentHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 32, paddingHorizontal: 16, paddingVertical: 5 },
  account: { maxWidth: "48%" },
  status: { maxWidth: "58%" },
  emptyCard: { alignItems: "center", justifyContent: "center", paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  emptyTitle: { textAlign: "center" },
  emptyAction: { maxWidth: "100%" },
  wheel: { width: 84, height: DAY_HEIGHT * 3, overflow: "hidden" },
  wheelSlot: { position: "absolute", top: DAY_HEIGHT, left: 6, right: 0, height: DAY_HEIGHT, justifyContent: "center" },
  day: { minHeight: 36, borderWidth: 1, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingHorizontal: 5, gap: 4 },
  dayText: { fontSize: 13, fontWeight: "800", flexShrink: 1 },
  marker: { width: 4, height: 4, borderRadius: 2 },
  entryName: { fontSize: 15, fontWeight: "800" },
  amount: { flex: 1, minWidth: 0, fontSize: 24, fontWeight: "800" },
});
