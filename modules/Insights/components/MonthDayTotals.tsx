import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useTheme } from "react-native-paper";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { DesignText as Text } from "@/components/DesignText";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { typography } from "@/theme/typography";
import { type calculateInsights } from "../calculations";

type Day = ReturnType<typeof calculateInsights>["days"][number];
type DayType = "income" | "expense";

export function MonthDayTotals({ days, type, progress, money, height, onDay }: {
  days: Day[];
  type: DayType;
  progress: SharedValue<number>;
  money: (amount: number) => string;
  height: number;
  onDay: (day: Day) => void;
}) {
  return <View style={{ width: "100%", height, position: "relative" }}>
    {(["expense", "income"] as const).map(direction => <DayList key={direction} days={days}
      type={direction} selectedType={type} progress={progress} money={money} height={height}
      onDay={onDay} />)}
  </View>;
}

function DayList({ days, type, selectedType, progress, money, height, onDay }: {
  days: Day[];
  type: DayType;
  selectedType: DayType;
  progress: SharedValue<number>;
  money: (amount: number) => string;
  height: number;
  onDay: (day: Day) => void;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const scroll = React.useRef<ScrollView>(null);
  const activeDays = days.filter(day => day[type] > 0).slice().reverse();
  React.useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [selectedType]);
  const listStyle = useListOpacity(progress, type, 0, Math.max(1, activeDays.length));

  return <Animated.View pointerEvents={selectedType === type ? "auto" : "none"} style={[
    { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }, listStyle,
  ]}>
    <ScrollView ref={scroll} nestedScrollEnabled style={{ width: "100%", height }}
      contentContainerStyle={{ paddingHorizontal: 5, paddingVertical: 2 }}
      scrollEnabled={activeDays.length > 4} bounces={false} overScrollMode="never"
      showsVerticalScrollIndicator={activeDays.length > 4}>
      {activeDays.length ? activeDays.map((day, index) => {
        const date = new Date(`${day.date}T00:00:00`);
        const weekday = date.toLocaleDateString(undefined, { weekday: "short" });
        const number = date.getDate();
        const entries = day.transactions.filter(row => row.type === type).length;
        return <StaggeredDayRow key={`${type}-${day.date}`} index={index} count={activeDays.length}
          progress={progress} type={type} day={day} weekday={weekday} number={number}
          entries={entries} amount={money(day[type])} onPress={() => onDay(day)} />;
      }) : <Animated.View style={[{ height, alignItems: "center", justifyContent: "center" }, listStyle]}>
        <Text style={{ ...typography.bodyMedium, fontSize: 13, color: theme.colors.onSurfaceVariant }}>
          {type === "expense" ? "No spending recorded" : "No income recorded"}
        </Text>
      </Animated.View>}
    </ScrollView>
  </Animated.View>;
}

function useListOpacity(progress: SharedValue<number>, type: DayType, index: number, count: number) {
  return useAnimatedStyle(() => {
    const delay = count > 1 ? index / (count - 1) * 0.34 : 0;
    const localProgress = Math.max(0, Math.min(1, (progress.value - delay) / 0.66));
    return { opacity: type === "income" ? localProgress : 1 - localProgress };
  }, [count, index, type]);
}

function StaggeredDayRow({ index, count, progress, type, ...props }: React.ComponentProps<typeof TextRow> & {
  index: number;
  count: number;
  progress: SharedValue<number>;
}) {
  const style = useListOpacity(progress, type, index, count);
  return <Animated.View style={style}>
    <TextRow {...props} type={type} />
  </Animated.View>;
}

function TextRow({ day, type, weekday, number, entries, amount, onPress }: {
  day: Day;
  type: DayType;
  weekday: string;
  number: number;
  entries: number;
  amount: string;
  onPress: () => void;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const ordinal = number % 100 >= 11 && number % 100 <= 13 ? "th"
    : number % 10 === 1 ? "st" : number % 10 === 2 ? "nd" : number % 10 === 3 ? "rd" : "th";
  const dateLabel = `${weekday} ${number}${ordinal}`;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${dateLabel}, ${amount}, ${entries} ${entries === 1 ? "entry" : "entries"}`}
    onPress={onPress} style={({ pressed }) => ({ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10,
      borderBottomWidth: 0.5, borderBottomColor: theme.colors.outlineVariant, paddingHorizontal: 5, opacity: pressed ? 0.65 : 1 })}>
    <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "baseline", gap: 8 }}>
      <Text style={{ ...typography.bodyMedium, fontSize: 14, color: theme.colors.onSurface }}>{dateLabel}</Text>
      <Text style={{ ...typography.body, fontSize: 11, color: theme.colors.onSurfaceVariant }}>
        {entries} {entries === 1 ? "entry" : "entries"}
      </Text>
    </View>
    <Text numberOfLines={1} style={{ ...typography.bodyStrong, fontSize: 14, color: theme.semantic[type], fontVariant: ["tabular-nums"] }}>
      {amount}
    </Text>
  </Pressable>;
}
