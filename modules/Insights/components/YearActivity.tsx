import React from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { typography } from "@/theme/typography";
import { type calculateInsights } from "../calculations";

export const YEAR_ACTIVITY_MODES = ["expense", "income", "combined"] as const;
export type YearActivityMode = (typeof YEAR_ACTIVITY_MODES)[number];
type YearData = ReturnType<typeof calculateInsights>["year"];

export function YearActivityChart({ year, selectedMonth, mode, money }: {
  year: YearData;
  selectedMonth: string;
  mode: YearActivityMode;
  money: (amount: number) => string;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const values = year.months.map(row => valueFor(row, mode));
  const max = Math.max(1, ...values.map(value => Math.abs(value)));
  const total = mode === "income" ? year.income : mode === "expense" ? year.expense : year.income - year.expense;
  const color = mode === "income" ? theme.semantic.income
    : mode === "expense" ? theme.semantic.expense
      : total < 0 ? theme.semantic.expense : theme.semantic.income;
  const combined = mode === "combined";
  const baseline = combined ? 54 : 104;
  const available = combined ? 48 : 96;
  const label = mode === "combined" ? "Net balance" : mode === "income" ? "Income" : "Expenses";
  return <View style={{ width: "100%", flex: 1, justifyContent: "center", gap: 14 }}>
    <View style={{ alignItems: "center", gap: 2 }}>
      <Text style={{ ...typography.bodyMedium, color: theme.colors.onSurfaceVariant, fontSize: 12 }}>{year.label} · {label}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ ...typography.bodyStrong, fontSize: 30, color }}>{money(total)}</Text>
    </View>
    <View style={{ height: 128, width: "100%", flexDirection: "row", alignItems: "flex-start", gap: 3 }}>
      {year.months.map((row, index) => {
        const value = values[index];
        const barHeight = Math.max(value === 0 ? 2 : 3, Math.abs(value) / max * available);
        const barColor = mode === "combined" && value < 0 ? theme.semantic.expense : color;
        const top = combined ? value >= 0 ? baseline - barHeight : baseline : baseline - barHeight;
        return <View key={row.month} style={{ flex: 1, minWidth: 0, height: 128, alignItems: "center", opacity: row.future ? 0.35 : 1 }}>
          <View style={{ width: "100%", height: 108, position: "relative" }}>
            {combined && <View style={{ position: "absolute", left: 0, right: 0, top: baseline, height: 1, backgroundColor: theme.colors.outlineVariant }} />}
            <View style={{ position: "absolute", top, left: 2, right: 2, height: barHeight,
              borderRadius: 4, backgroundColor: barColor, opacity: row.month === selectedMonth ? 1 : 0.72 }} />
          </View>
          <Text numberOfLines={1} style={{ ...typography.body, color: row.month === selectedMonth ? theme.colors.primary : theme.colors.onSurfaceVariant,
            fontSize: 9, lineHeight: 14, textAlign: "center" }}>
            {new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "narrow" })}
          </Text>
        </View>;
      })}
    </View>
  </View>;
}

export function YearMonthGrid({ year, mode, money, height, onMonth }: {
  year: YearData;
  mode: YearActivityMode;
  money: (amount: number) => string;
  height: number;
  onMonth: (month: string) => void;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const rowHeight = height / 4;
  return <View style={{ height, width: "100%", flexDirection: "row", flexWrap: "wrap" }}>
    {year.months.map(row => {
      const value = valueFor(row, mode);
      const color = mode === "income" ? theme.semantic.income
        : mode === "expense" ? theme.semantic.expense
          : value < 0 ? theme.semantic.expense : theme.semantic.income;
      const month = new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short" });
      return <Pressable key={row.month} disabled={row.future} accessibilityRole="button"
        accessibilityLabel={`${month}, ${row.future ? "upcoming" : money(value)}`}
        accessibilityState={{ disabled: row.future }} onPress={() => onMonth(row.month)}
        style={{ width: "33.333%", height: rowHeight, padding: 3, opacity: row.future ? 0.35 : 1 }}>
        <View style={{ flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", gap: 2,
          borderRadius: 14, backgroundColor: theme.colors.surface, borderWidth: 0.5, borderColor: theme.colors.outlineVariant,
          paddingHorizontal: 4 }}>
          <Text style={{ ...typography.bodyMedium, color: theme.colors.onSurfaceVariant, fontSize: 11 }}>{month}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.68}
            style={{ ...typography.bodyStrong, color, fontSize: 13, fontVariant: ["tabular-nums"] }}>
            {row.future ? "—" : money(value)}
          </Text>
        </View>
      </Pressable>;
    })}
  </View>;
}

function valueFor(row: YearData["months"][number], mode: YearActivityMode) {
  return mode === "income" ? row.income : mode === "expense" ? row.expense : row.income - row.expense;
}
