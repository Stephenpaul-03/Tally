import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { useOverviewCardSurface } from "./ConsistencyCard";
import { ledgerMoney } from "./presentation";

const ADD_BUTTON_GUTTER = 8;

export function OverviewBalanceCard({ currency, balance, income, spent, dailyAverage, onAdd }: {
  currency: string;
  balance: number;
  income: number;
  spent: number;
  dailyAverage: number;
  onAdd: () => void;
}) {
  const { colors, dark } = useTheme();
  const surface = useOverviewCardSurface();
  const [totalsWidth, setTotalsWidth] = React.useState(0);
  const labelColors = { color: colors.onSurfaceVariant };
  const textColors = { color: colors.onSurface };
  const formattedBalance = `${balance < 0 ? "−" : ""}${ledgerMoney(balance, currency)}`;
  const formattedAverage = ledgerMoney(dailyAverage, currency);

  return (
    <View style={styles.card}>
      <View style={[surface, styles.frontCard]}>
        <View style={styles.balanceGroup}>
          <Text accessibilityRole="header" style={[styles.label, labelColors]}>Balance</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={[styles.balance, textColors]}>
            {formattedBalance}
          </Text>
        </View>
        <View accessible accessibilityLabel={`Average daily spending for the selected month, ${formattedAverage}`} style={styles.period}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.periodValue, textColors]}>{formattedAverage}</Text>
          <Text style={[styles.periodLabel, labelColors]}>Daily avg. spend</Text>
        </View>
      </View>
      <View style={styles.footer}>
        <View style={styles.totals} onLayout={event => setTotalsWidth(event.nativeEvent.layout.width)}>
          <View pointerEvents="none" style={[surface, styles.totalsFace]} />
          <View style={styles.total}>
            <Text style={[styles.label, labelColors]}>Income</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.totalValue, { color: dark ? "#CFDE92" : "#41651B" }]}>
              {ledgerMoney(income, currency)}
            </Text>
          </View>
          <View style={styles.total}>
            <Text style={[styles.label, labelColors]}>Spent</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.totalValue, { color: dark ? "#F1BFAA" : "#99452E" }]}>
              {ledgerMoney(spent, currency)}
            </Text>
          </View>
        </View>
        {totalsWidth > 1 ? <View pointerEvents="none" style={[styles.recess, {
          start: totalsWidth - 1, backgroundColor: colors.surface,
        }]}>
          <View style={[styles.recessCorner, { backgroundColor: colors.background, borderColor: colors.outline }]} />
        </View> : null}
        <Pressable accessibilityRole="button" onPress={onAdd}
          style={({ pressed }) => [surface, styles.addButton, { backgroundColor: colors.primary, borderColor: colors.primary, opacity: pressed ? 0.7 : 1 }]}>
          <Icon name="plus" color={colors.onPrimary} size={20} />
          <Text style={[styles.addLabel, { color: colors.onPrimary }]}>Add transaction</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: "100%" },
  frontCard: {
    flexDirection: "row", alignItems: "flex-end", gap: 12,
    paddingHorizontal: 16, paddingTop: 20, paddingBottom: 10, borderBottomStartRadius: 0,
  },
  balanceGroup: { flex: 1, minWidth: 0, gap: 2 },
  label: { fontWeight: "700", fontSize: 11 },
  balance: { fontSize: 42, lineHeight: 48, fontWeight: "800", letterSpacing: -1.5, includeFontPadding: false },
  period: { alignItems: "flex-end", maxWidth: "43%", paddingBottom: 4, gap: 2 },
  periodValue: { fontSize: 19, fontWeight: "800" },
  periodLabel: { fontSize: 11 },
  footer: { flexDirection: "row", alignItems: "flex-end", gap: ADD_BUTTON_GUTTER },
  totals: {
    flex: 1, minWidth: 0, alignSelf: "stretch", flexDirection: "row", alignItems: "center",
    gap: 8, paddingHorizontal: 16, paddingVertical: 8,
  },
  totalsFace: {
    ...StyleSheet.absoluteFillObject, top: -2, borderTopWidth: 0,
    borderTopStartRadius: 0, borderTopEndRadius: 0,
  },
  recess: { position: "absolute", top: -2, width: 19, height: 19 },
  recessCorner: {
    position: "absolute", top: 1, start: 0, end: -2, bottom: -2,
    borderTopStartRadius: 19, borderTopWidth: 1, borderStartWidth: 1,
  },
  total: { flex: 1, minWidth: 0, gap: 3 },
  totalValue: { fontSize: 14, fontWeight: "800" },
  addButton: { minHeight: 50, maxWidth: "48%", marginTop: ADD_BUTTON_GUTTER, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 18 },
  addLabel: { flexShrink: 1, fontSize: 12, fontWeight: "800" },
});
