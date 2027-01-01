import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useTheme } from "react-native-paper";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { DesignText as Text } from "@/components/DesignText";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { typography } from "@/theme/typography";
import { type calculateInsights } from "../calculations";

type Day = ReturnType<typeof calculateInsights>["days"][number];

export function MonthDayTotals({ days, type, money, height, onDay }: {
  days: Day[];
  type: "income" | "expense";
  money: (amount: number) => string;
  height: number;
  onDay: (day: Day) => void;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const scroll = React.useRef<ScrollView>(null);
  const activeDays = days.filter(day => day[type] > 0).slice().reverse();
  React.useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [type]);
  return <ScrollView ref={scroll} nestedScrollEnabled style={{ width: "100%", height }}
    contentContainerStyle={{ paddingHorizontal: 5, paddingVertical: 2 }}
    scrollEnabled={activeDays.length > 4} bounces={false} overScrollMode="never"
    showsVerticalScrollIndicator={activeDays.length > 4}>
    {activeDays.length ? activeDays.map((day, index) => {
      const date = new Date(`${day.date}T00:00:00`);
      const weekday = date.toLocaleDateString(undefined, { weekday: "short" });
      const number = date.getDate();
      const entries = day.transactions.filter(row => row.type === type).length;
      return <StaggeredDayRow key={`${type}-${day.date}`} index={index} day={day} type={type} weekday={weekday} number={number}
        entries={entries} amount={money(day[type])} onPress={() => onDay(day)} />;
    }) : <View style={{ height, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ ...typography.bodyMedium, fontSize: 13, color: theme.colors.onSurfaceVariant }}>
        {type === "expense" ? "No spending recorded" : "No income recorded"}
      </Text>
    </View>}
  </ScrollView>;
}

function StaggeredDayRow({ index, ...props }: React.ComponentProps<typeof TextRow> & { index: number }) {
  const opacity = useSharedValue(0);
  React.useEffect(() => {
    opacity.value = withDelay(index * 42, withTiming(1, { duration: 220 }));
  }, [index, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={style}>
    <TextRow {...props} />
  </Animated.View>;
}

function TextRow({ day, type, weekday, number, entries, amount, onPress }: {
  day: Day;
  type: "income" | "expense";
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
