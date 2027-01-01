import React from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "react-native-paper";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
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
const MONTH_HIGHLIGHT = "#F4D95A";
const FILL_END = CHART_HEIGHT - 42;

export function YearActivityChart({ year, selectedMonth, type, progress, money, onMonth }: {
  year: YearData;
  selectedMonth: string;
  type: TransactionType;
  progress: SharedValue<number>;
  money: (amount: number) => string;
  onMonth: (month: string) => void;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const incomeColor = theme.semantic.income;
  const expenseColor = theme.semantic.expense;
  const months = year.months;
  const max = Math.max(1, ...months.flatMap(row => [row.income, row.expense]));
  const width = Math.max(1, months.length - 1);
  const [plotWidth, setPlotWidth] = React.useState(0);

  return <View style={{ width: "100%", flex: 1, justifyContent: "center", gap: 12 }}>
    <RollingYearTotal expense={money(year.expense)} income={money(year.income)} progress={progress}
      textColor={theme.colors.onSurface} eyebrowColor={theme.colors.onSurfaceVariant} />
    <View onLayout={event => setPlotWidth(event.nativeEvent.layout.width)}
      style={{ height: CHART_HEIGHT, width: "100%", position: "relative" }}>
      {(["expense", "income"] as const).map(series => {
        const color = series === "income" ? incomeColor : expenseColor;
        const points = months.map((row, index) => ({
          x: PLOT_SIDE_INSET + (index / width) * Math.max(0, plotWidth - PLOT_SIDE_INSET * 2),
          y: CHART_INSET + PLOT_HEIGHT - (row[series] / max) * PLOT_HEIGHT,
        }));
        const smoothPoints = smoothSeries(points, 8);
        return <ActivitySeries key={series} points={smoothPoints} series={series} progress={progress}
          width={plotWidth} color={color} surfaceColor={theme.colors.surface} />;
      })}
      {months.map((row, index) => {
        const color = type === "income" ? incomeColor : expenseColor;
        const expenseY = CHART_INSET + PLOT_HEIGHT - (row.expense / max) * PLOT_HEIGHT;
        const incomeY = CHART_INSET + PLOT_HEIGHT - (row.income / max) * PLOT_HEIGHT;
        const dotY = type === "income" ? incomeY : expenseY;
        const x = PLOT_SIDE_INSET + (index / width) * (plotWidth - PLOT_SIDE_INSET * 2);
        return <React.Fragment key={row.month}>
          {row.month === selectedMonth && <View pointerEvents="none" style={{ position: "absolute",
            left: plotWidth > 0 ? x : 0, top: Math.min(expenseY, incomeY) + 6,
            height: FILL_END - Math.min(expenseY, incomeY) - 4,
            width: 2, backgroundColor: MONTH_HIGHLIGHT, opacity: 0.92 }} />}
          {plotWidth > 0 && <Pressable disabled={row.future} accessibilityRole="button"
            accessibilityLabel={`Select ${new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "long" })}`}
            accessibilityState={{ selected: row.month === selectedMonth, disabled: row.future }}
            onPress={() => onMonth(row.month)} style={{ position: "absolute",
              left: x - 14, top: dotY - 14, width: 28, height: 28,
              alignItems: "center", justifyContent: "center" }}>
            <View pointerEvents="none" style={{ width: 10, height: 10, borderRadius: 5,
              backgroundColor: row.month === selectedMonth ? MONTH_HIGHLIGHT : color,
              borderWidth: row.month === selectedMonth ? 2 : 0,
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
          transform: [{ rotate: "-90deg" }] }}>
          {new Date(`${row.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short" })}
        </Text>
      </View>)}
    </View>
  </View>;
}

function ActivitySeries({ points, series, progress, width, color, surfaceColor }: {
  points: { x: number; y: number }[];
  series: "expense" | "income";
  progress: SharedValue<number>;
  width: number;
  color: string;
  surfaceColor: string;
}) {
  const fillStyle = useAnimatedStyle(() => ({ opacity: (series === "income" ? progress.value : 1 - progress.value) * 0.1 }));
  const lineStyle = useAnimatedStyle(() => ({ opacity: INACTIVE_OPACITY + (1 - INACTIVE_OPACITY)
    * (series === "income" ? progress.value : 1 - progress.value) }));
  if (width <= 0) return null;
  return <>
    <Animated.View pointerEvents="none" renderToHardwareTextureAndroid style={[{
      position: "absolute", left: 0, top: 0, width, height: CHART_HEIGHT, overflow: "hidden",
    }, fillStyle]}>
      {points.map((point, index) => {
        const nextX = points[index + 1]?.x ?? width;
        const left = index === 0 ? 0 : point.x;
        const right = index === points.length - 1 ? width : nextX;
        return <View key={`fill-${index}`} style={{ position: "absolute", left, top: point.y,
          width: Math.max(0, right - left + 1), height: Math.max(0, FILL_END - point.y), backgroundColor: color }} />;
      })}
      {Array.from({ length: 28 }, (_, index) => {
        const start = FILL_END - 28 + index;
        const opacity = (index + 1) / 28;
        return <View key={`fade-${index}`} pointerEvents="none" style={{ position: "absolute",
          left: 0, top: start, right: 0, height: 1, backgroundColor: surfaceColor, opacity }} />;
      })}
    </Animated.View>
    {points.slice(1).map((point, index) => {
      const previous = points[index];
      const dx = point.x - previous.x;
      const dy = point.y - previous.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      return <Animated.View key={`line-${index}`} pointerEvents="none" style={[{
        position: "absolute", left: previous.x + dx / 2 - (length + 8) / 2,
        top: previous.y + dy / 2 - 1.5, width: length + 8, height: 3,
        backgroundColor: color, transform: [{ rotate: `${angle}deg` }],
      }, lineStyle]} />;
    })}
  </>;
}

function RollingYearTotal({ expense, income, progress, textColor, eyebrowColor }: {
  expense: string;
  income: string;
  progress: SharedValue<number>;
  textColor: string;
  eyebrowColor: string;
}) {
  const [width, setWidth] = React.useState(0);
  const expenseGlyphs = Array.from(expense);
  const incomeGlyphs = Array.from(income);
  const count = Math.max(expenseGlyphs.length, incomeGlyphs.length);
  const expensePadding = count - expenseGlyphs.length;
  const incomePadding = count - incomeGlyphs.length;
  const fontSize = Math.min(30, width > 0 ? width / (count * 0.68) : 30);
  const glyphWidth = fontSize * 0.68;
  const lineHeight = Math.ceil(fontSize * 1.25);
  const spendingEyebrow = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  const incomeEyebrow = useAnimatedStyle(() => ({ opacity: progress.value }));
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ width: "100%", alignItems: "center", gap: 2 }}>
    <View style={{ height: 18, width: "100%", alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[{ position: "absolute", left: 0, right: 0, alignItems: "center" }, spendingEyebrow]}>
        <Text style={{ ...typography.bodyMedium, color: eyebrowColor, fontSize: 12 }}>Total Spending</Text>
      </Animated.View>
      <Animated.View style={[{ position: "absolute", left: 0, right: 0, alignItems: "center" }, incomeEyebrow]}>
        <Text style={{ ...typography.bodyMedium, color: eyebrowColor, fontSize: 12 }}>Total Earned</Text>
      </Animated.View>
    </View>
    <View style={{ width: count * glyphWidth, height: lineHeight }}>
      {Array.from({ length: count }, (_, index) => <RollingYearDigit key={index}
        from={expenseGlyphs[index - expensePadding] ?? ""}
        to={incomeGlyphs[index - incomePadding] ?? ""}
        fromColumn={index - expensePadding / 2}
        toColumn={index - incomePadding / 2}
        progress={progress} delay={Math.min(count - index - 1, 9) * 0.035} width={glyphWidth}
        height={lineHeight} fontSize={fontSize} color={textColor} />)}
    </View>
  </View>;
}

function RollingYearDigit({ from, to, fromColumn, toColumn, progress, delay, width, height, fontSize, color }: {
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
      {[from, to].map((glyph, index) => <View key={index} style={{ height, justifyContent: "center" }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ ...typography.bodyStrong, fontSize, color,
          fontVariant: ["tabular-nums"], textAlign: "center" }}>{glyph}</Text>
      </View>)}
    </Animated.View>
  </Animated.View>;
}

export function YearMonthGrid({ year, type, progress, money, height, onMonth }: {
  year: YearData;
  type: TransactionType;
  progress: SharedValue<number>;
  money: (amount: number) => string;
  height: number;
  onMonth: (month: string) => void;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const rowHeight = height / 4;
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
          <View style={{ height: 18, width: "100%", alignItems: "center", justifyContent: "center" }}>
            <MonthAmount value={row.future ? "—" : money(row.expense)} progress={progress}
              side="expense" color={theme.semantic.expense} />
            <MonthAmount value={row.future ? "—" : money(row.income)} progress={progress}
              side="income" color={theme.semantic.income} />
          </View>
        </View>
      </Pressable>;
    })}
  </View>;
}

function MonthAmount({ value, progress, side, color }: {
  value: string;
  progress: SharedValue<number>;
  side: TransactionType;
  color: string;
}) {
  const style = useAnimatedStyle(() => ({ opacity: side === "income" ? progress.value : 1 - progress.value }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, alignItems: "center" }, style]}>
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.68}
      style={{ ...typography.bodyStrong, color, fontSize: 13, fontVariant: ["tabular-nums"] }}>{value}</Text>
  </Animated.View>;
}

function smoothSeries(points: { x: number; y: number }[], samplesPerInterval = 4) {
  if (points.length < 2) return points;
  const samples: { x: number; y: number }[] = [];
  for (let index = 0; index < points.length - 1; index++) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    for (let step = 0; step < samplesPerInterval; step++) {
      const t = step / samplesPerInterval;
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
