import React from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { typography } from "@/theme/typography";
import type { TransactionType } from "@/utils/Types";
import { type calculateInsights } from "../calculations";

type YearData = ReturnType<typeof calculateInsights>["year"];
const CHART_HEIGHT = 156;
const PLOT_HEIGHT = 92;
const CHART_INSET = 5;
const INACTIVE_OPACITY = 0.24;
const PLOT_SIDE_INSET = 18;

export function YearActivityChart({ year, selectedMonth, type, money, onMonth }: {
  year: YearData;
  selectedMonth: string;
  type: TransactionType;
  money: (amount: number) => string;
  onMonth: (month: string) => void;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const incomeColor = theme.semantic.income;
  const expenseColor = theme.semantic.expense;
  const selectedTotal = type === "income" ? year.income : year.expense;
  const activeColor = type === "income" ? incomeColor : expenseColor;
  const months = year.months;
  const max = Math.max(1, ...months.flatMap(row => [row.income, row.expense]));
  const width = Math.max(1, months.length - 1);
  const [plotWidth, setPlotWidth] = React.useState(0);

  return <View style={{ width: "100%", flex: 1, justifyContent: "center", gap: 12 }}>
    <View style={{ alignItems: "center", gap: 2 }}>
      <Text style={{ ...typography.bodyMedium, color: theme.colors.onSurfaceVariant, fontSize: 12 }}>
        Total {type === "income" ? "Income" : "Spending"}
      </Text>
      <Text numberOfLines={1} adjustsFontSizeToFit
        style={{ ...typography.bodyStrong, fontSize: 30, color: activeColor }}>{money(selectedTotal)}</Text>
    </View>
    <View onLayout={event => setPlotWidth(event.nativeEvent.layout.width)}
      style={{ height: CHART_HEIGHT, width: "100%", position: "relative" }}>
      {(["expense", "income"] as const).map(series => {
        const color = series === "income" ? incomeColor : expenseColor;
        const active = series === type;
        const points = months.map((row, index) => ({
          x: PLOT_SIDE_INSET + (index / width) * Math.max(0, plotWidth - PLOT_SIDE_INSET * 2),
          y: CHART_INSET + PLOT_HEIGHT - (row[series] / max) * PLOT_HEIGHT,
        }));
        const smoothPoints = smoothSeries(points);
        return <React.Fragment key={series}>
          {active && plotWidth > 0 && <View pointerEvents="none" renderToHardwareTextureAndroid
            style={{ position: "absolute", left: 0, top: 0, width: plotWidth, height: CHART_HEIGHT,
              opacity: 0.11, overflow: "hidden" }}>
            {smoothPoints.map((point, index) => {
              const nextX = smoothPoints[index + 1]?.x ?? plotWidth;
              const left = index === 0 ? 0 : point.x;
              const right = index === smoothPoints.length - 1 ? plotWidth : nextX;
              return <View key={`fill-${index}`} style={{ position: "absolute", left, top: point.y,
                width: Math.max(0, right - left + 1), height: CHART_HEIGHT - point.y, backgroundColor: color }} />;
            })}
          </View>}
          {plotWidth > 0 && smoothPoints.slice(1).map((point, index) => {
            const previous = smoothPoints[index];
            const dx = point.x - previous.x;
            const dy = point.y - previous.y;
            const length = Math.sqrt(dx * dx + dy * dy);
            const angle = Math.atan2(dy, dx) * (180 / Math.PI);
            const lineStyle = { position: "absolute" as const,
              left: previous.x + dx / 2 - (length + 4) / 2, top: previous.y + dy / 2 - 2,
              width: length + 4, height: 4,
              borderRadius: 4, transform: [{ rotate: `${angle}deg` }] };
            return <View key={index} pointerEvents="none" style={[lineStyle, { backgroundColor: color,
              opacity: active ? 0.96 : INACTIVE_OPACITY }]} />;
          })}
        </React.Fragment>;
      })}
      {months.map((row, index) => {
        const value = row[type];
        const y = CHART_INSET + PLOT_HEIGHT - (value / max) * PLOT_HEIGHT;
        const color = type === "income" ? incomeColor : expenseColor;
        return <React.Fragment key={row.month}>
          {row.month === selectedMonth && <View pointerEvents="none" style={{ position: "absolute",
            left: plotWidth > 0 ? PLOT_SIDE_INSET + (index / width) * (plotWidth - PLOT_SIDE_INSET * 2) : 0,
            top: y + 6, height: CHART_HEIGHT - y - 48,
            width: 1, backgroundColor: theme.colors.outlineVariant, opacity: 0.8 }} />}
          {plotWidth > 0 && <Pressable disabled={row.future} accessibilityRole="button"
            accessibilityLabel={`Select ${new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "long" })}`}
            accessibilityState={{ selected: row.month === selectedMonth, disabled: row.future }}
            onPress={() => onMonth(row.month)} style={{ position: "absolute",
              left: PLOT_SIDE_INSET + (index / width) * (plotWidth - PLOT_SIDE_INSET * 2) - 14,
              top: y - 14, width: 28, height: 28, alignItems: "center", justifyContent: "center" }}>
            <View pointerEvents="none" style={{ width: 10, height: 10, borderRadius: 5,
              backgroundColor: color, borderWidth: row.month === selectedMonth ? 2 : 0,
              borderColor: theme.colors.surface, opacity: row.future ? 0.35 : 1 }} />
          </Pressable>}
        </React.Fragment>;
      })}
      {months.map((row, index) => <View key={row.month} style={{ position: "absolute",
        left: PLOT_SIDE_INSET + (index / width) * (plotWidth - PLOT_SIDE_INSET * 2) - 18,
        bottom: 0, width: 36, height: 42, alignItems: "center", justifyContent: "center" }}>
        <Text numberOfLines={1} style={{ ...typography.body, color: row.month === selectedMonth
          ? theme.colors.primary : theme.colors.onSurfaceVariant, width: 42, height: 14, fontSize: 9,
          lineHeight: 14, textAlign: "center", opacity: row.future ? 0.35 : 1,
          transform: [{ rotate: "90deg" }] }}>
          {new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short" })}
        </Text>
      </View>)}
    </View>
  </View>;
}

export function YearMonthGrid({ year, type, money, height, onMonth }: {
  year: YearData;
  type: TransactionType;
  money: (amount: number) => string;
  height: number;
  onMonth: (month: string) => void;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const rowHeight = height / 4;
  const color = type === "income" ? theme.semantic.income : theme.semantic.expense;
  return <View style={{ height, width: "100%", flexDirection: "row", flexWrap: "wrap" }}>
    {year.months.map(row => {
      const value = row[type];
      const month = new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short" });
      return <Pressable key={row.month} disabled={row.future} accessibilityRole="button"
        accessibilityLabel={`${month}, ${row.future ? "upcoming" : money(value)}`}
        accessibilityState={{ disabled: row.future }} onPress={() => onMonth(row.month)}
        style={{ width: "33.333%", height: rowHeight, padding: 3, opacity: row.future ? 0.35 : 1 }}>
        <View style={{ flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", gap: 2,
          borderRadius: 14, backgroundColor: theme.colors.surface, borderWidth: 0.5,
          borderColor: theme.colors.outlineVariant, paddingHorizontal: 4 }}>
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

function smoothSeries(points: { x: number; y: number }[]) {
  if (points.length < 2) return points;
  const samples: { x: number; y: number }[] = [];
  for (let index = 0; index < points.length - 1; index++) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    for (let step = 0; step < 4; step++) {
      const t = step / 4;
      const t2 = t * t;
      const t3 = t2 * t;
      samples.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  return [...samples, points[points.length - 1]];
}
