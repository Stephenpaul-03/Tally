import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Chip, useTheme } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootParamList } from "@/navigation/types";
import { DesignText as Text } from "@/components/DesignText";
import { MainEntrance } from "@/components/animations/MainEntrance";
import { useTabBarHeight } from "@/components/tabbar/TabBarContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppDispatch, useAppSelector } from "@/hooks/Redux";
import { openViewModal } from "@/modules/Core/Slices/TransactionSlice";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { useInsights } from "@/modules/Insights/hooks/useInsights";
import { monthLabel } from "@/modules/Insights/calculations";
import { WorkspaceSummaryCard } from "@/modules/Summary/WorkspaceSummaryCard";
import { workspaceSnapshot } from "@/modules/Summary/snapshot";
import { TabletCard, TabletMetrics } from "./TabletDashboard";
import { MonthPickerSheet } from "./MonthPickerSheet";
import { ledgerMoney } from "./presentation";
import { DetailsSheet, type Detail } from "@/modules/Insights/sheets/DetailsSheet";
import { useAppShell } from "@/components/AppShellContext";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";

export function OverviewScreen({active}: { active: boolean }) {
  const workspace = useAppSelector(selectActiveWorkspace);
  if (!workspace) return null;
  return <WorkspaceOverview key={workspace.id} currency={workspace.currencyCode} active={active} />;
}
function WorkspaceOverview({currency, active}: { currency: string; active: boolean }) {
  const theme = useTheme<ExtendedMD3Theme>(), c = theme.colors;
  const a = useInsights(currency);
  const { bottom } = useSafeAreaInsets();
  const bar = useTabBarHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const shell = useAppShell();
  const dispatch = useAppDispatch();
  const [picker, setPicker] = React.useState(false);
  const [detail, setDetail] = React.useState<Detail | null>(null);
  const money = (n: number) => (n < 0 ? "−" : "") + ledgerMoney(n, a.currency);
  const absoluteMoney = (n: number) => ledgerMoney(n, a.currency);
  const snapshot = workspaceSnapshot(a.transactions, a.currency, currency);
  const accounts = [...new Set(a.transactions.filter(row => !row.deleted && (row.currencyCode || currency) === a.currency).map(row => row.account))].filter(Boolean);
  return <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: bar + bottom + 24 }}>
      <MainEntrance style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text accessibilityRole="header" style={{ fontSize: 36, fontWeight: "800", color: c.onSurface }}>Overview</Text>
        <Chip icon="calendar-month-outline" onPress={() => setPicker(true)}>{monthLabel(a.month)}</Chip>
      </MainEntrance>
      {a.currencies.length > 1 && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{a.currencies.map(code => <Chip key={code} selected={code === a.currency} onPress={() => a.setCurrency(code)}>{code}</Chip>)}</View>}
      <TabletCard title="Available balance" action="Explore" onAction={() => navigation.navigate("DatabaseSummary", {currency: a.currency})}>
        <Text style={{ fontSize: 39, fontWeight: "800", color: snapshot.balance < 0 ? c.error : c.primary }} numberOfLines={1} adjustsFontSizeToFit>{money(snapshot.balance)}</Text>
        <Text style={{ color: c.onSurfaceVariant, fontSize: 12 }}>Recorded net income · All time</Text>
        <WorkspaceSummaryCard snapshot={snapshot} money={absoluteMoney} minimal contained />
      </TabletCard>
      <TabletCard title={monthLabel(a.month)}>
        <TabletMetrics compact income={a.data.income} spent={a.data.expense} balance={a.data.remaining} money={absoluteMoney}
          onIncome={() => setDetail({ title: "Income", description: monthLabel(a.month), transactions: a.data.current.filter(row => row.type === "income") })}
          onSpent={() => setDetail({ title: "Expenses", description: monthLabel(a.month), transactions: a.data.current.filter(row => row.type === "expense") })} />
        <Text style={{ color: c.onSurfaceVariant, fontSize: 12 }}>Balance for this period is income minus expenses.</Text>
      </TabletCard>
      {a.canCompareBudget && <TabletCard title="Remaining budget" action="Manage" onAction={() => { shell.setPlanningPage("budgets"); shell.requestTab("planning"); }}>
        <Text style={{ fontSize: 30, fontWeight: "800", color: a.overallBudget - a.data.expense < 0 ? c.error : c.primary }}>
          {a.overallBudget > 0 ? money(a.overallBudget - a.data.expense) : "Not set"}
        </Text>
        {a.overallBudget > 0 && <Text style={{ color: c.onSurfaceVariant }}>Of {money(a.overallBudget)} monthly budget</Text>}
      </TabletCard>}
      {!!accounts.length && <TabletCard title="Accounts · All time">
        {accounts.map(account => {
          const model = workspaceSnapshot(a.transactions.filter(row => row.account === account), a.currency, currency);
          return <View key={account} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 16, backgroundColor: tonalButtonSurface(theme) }}>
            <Icon name="wallet-outline" size={20} color={c.primary}/><Text numberOfLines={1} style={{ flex: 1, color: c.onSurface }}>{account}</Text>
            <Text style={{ fontWeight: "700", color: c.onSurface }}>{money(model.balance)}</Text>
          </View>;
        })}
      </TabletCard>}
      <Pressable onPress={() => shell.requestTab("insights")} accessibilityRole="button" style={{ alignItems: "center", padding: 12 }}><Text style={{ fontWeight: "700", color: c.primary }}>Explore Insights →</Text></Pressable>
    </ScrollView>
    <MonthPickerSheet visible={picker && active} month={a.month} onChange={a.setMonth} onDismiss={() => setPicker(false)} />
    <DetailsSheet detail={active ? detail : null} onClose={() => setDetail(null)} money={absoluteMoney} onTransaction={id=>dispatch(openViewModal(id))} />
  </View>;
}
