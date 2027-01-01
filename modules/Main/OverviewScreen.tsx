import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Chip, useTheme } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootParamList } from "@/navigation/types";
import { DesignText as Text } from "@/components/DesignText";
import { MainEntrance } from "@/components/animations/MainEntrance";
import { useMotionEnabled } from "@/components/animations/Motion";
import { useTabBarHeight } from "@/components/tabbar/TabBarContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppDispatch, useAppSelector } from "@/hooks/Redux";
import { openAddModal, openViewModal } from "@/modules/Core/Slices/TransactionSlice";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { useInsights } from "@/modules/Insights/hooks/useInsights";
import { monthLabel } from "@/modules/Insights/calculations";
import { workspaceSnapshot } from "@/modules/Summary/snapshot";
import { TabletCard, TabletMetrics } from "./TabletDashboard";
import { ConsistencyCard, OverviewActionsCard } from "./ConsistencyCard";
import { OverviewBalanceCard } from "./OverviewBalanceCard";
import { OverviewUpcomingCard } from "./OverviewUpcomingCard";
import { OverviewBudgetCard } from "./OverviewBudgetCard";
import { ledgerMoney } from "./presentation";
import { DetailsSheet, type Detail } from "@/modules/Insights/sheets/DetailsSheet";
import { InsightsReportSheet } from "@/modules/Insights/sheets/InsightsReportSheet";
import { useAppShell, type PlanningPage } from "@/components/AppShellContext";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import { WorkspaceModal } from "@/modules/Settings/Modals/WorkspaceModal";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";

const SHOW_OVERVIEW_CARDS = false;
const CARD_ENTRANCE_DURATION = 440;
const CARD_ENTRANCE_INTERVAL = 95;

type OverviewProps = { active: boolean; month: string; onChooseMonth: () => void; pagePan: ReturnType<typeof Gesture.Pan> };

export function OverviewScreen(props: OverviewProps) {
  const workspace = useAppSelector(selectActiveWorkspace);
  if (!workspace) return null;
  return <WorkspaceOverview key={workspace.id} workspaceId={workspace.id}
    currency={workspace.currencyCode} workspaceName={workspace.name} {...props} />;
}
function WorkspaceOverview({ currency, workspaceId, workspaceName, active, month, onChooseMonth, pagePan }: OverviewProps & {
  currency: string; workspaceId: string; workspaceName: string;
}) {
  const theme = useTheme<ExtendedMD3Theme>(), c = theme.colors;
  const a = useInsights(currency, true, { month });
  const { bottom } = useSafeAreaInsets();
  const bar = useTabBarHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const shell = useAppShell();
  const dispatch = useAppDispatch();
  const motion = useMotionEnabled();
  const [entranceComplete, setEntranceComplete] = React.useState(false);
  const finishEntrance = React.useCallback(() => setEntranceComplete(true), []);
  const showCardContent = !motion || entranceComplete;
  const overviewScroll = React.useMemo(() => Gesture.Native(), []);
  const openPlanning = (page: PlanningPage) => { shell.setPlanningPage(page); shell.requestTab("planning"); };
  const [detail, setDetail] = React.useState<Detail | null>(null);
  const [workspaceOpen, setWorkspaceOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const money = (n: number) => (n < 0 ? "−" : "") + ledgerMoney(n, a.currency);
  const absoluteMoney = (n: number) => ledgerMoney(n, a.currency);
  const snapshot = workspaceSnapshot(a.transactions, a.currency, currency, month);
  const accounts = [...new Set(a.transactions.filter(row => !row.deleted && (row.currencyCode || currency) === a.currency).map(row => row.account))].filter(Boolean);
  return <View style={{ flex: 1 }}>
    <GestureDetector gesture={overviewScroll}>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, gap: 16, paddingBottom: bar + bottom + 24 }}>
      {a.currencies.length > 1 && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{a.currencies.map(code => <Chip key={code} selected={code === a.currency} onPress={() => a.setCurrency(code)}>{code}</Chip>)}</View>}
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <MainEntrance ready={active} delay={0} duration={CARD_ENTRANCE_DURATION} style={{ width: "75%" }}>
          <ConsistencyCard active={active} month={month} onChooseMonth={onChooseMonth}
            workspaceName={workspaceName} onWorkspace={() => setWorkspaceOpen(true)} />
        </MainEntrance>
        <MainEntrance ready={active} delay={CARD_ENTRANCE_INTERVAL} duration={CARD_ENTRANCE_DURATION} style={{ width: "20%" }}>
          <OverviewActionsCard onReport={() => setReportOpen(true)} />
        </MainEntrance>
      </View>
      <MainEntrance ready={active} delay={2 * CARD_ENTRANCE_INTERVAL} duration={CARD_ENTRANCE_DURATION} needsOffscreenAlphaCompositing>
        <OverviewBalanceCard currency={a.currency} balance={snapshot.balance}
          income={snapshot.income} spent={snapshot.spent} dailyAverage={a.data.dailyAverageSpend}
          onAdd={() => dispatch(openAddModal({ type: "expense", date: null }))} />
      </MainEntrance>
      <MainEntrance ready={active} delay={3 * CARD_ENTRANCE_INTERVAL} duration={CARD_ENTRANCE_DURATION} needsOffscreenAlphaCompositing>
        <OverviewUpcomingCard month={month} workspaceId={workspaceId} currency={currency} active={active} pagePan={pagePan}
          overviewScroll={overviewScroll} onOpen={() => openPlanning("recurring")} showEntries={showCardContent} />
      </MainEntrance>
      <MainEntrance ready={active} delay={4 * CARD_ENTRANCE_INTERVAL} duration={CARD_ENTRANCE_DURATION}
        onEntered={finishEntrance} needsOffscreenAlphaCompositing>
        <OverviewBudgetCard month={month} workspaceId={workspaceId} currency={currency} active={active} pagePan={pagePan}
          onOpen={() => openPlanning("budgets")} showEntries={showCardContent} />
      </MainEntrance>
      {SHOW_OVERVIEW_CARDS && <>
      <Pressable accessibilityRole="button" accessibilityLabel="Explore all recorded balances" onPress={()=>navigation.navigate("DatabaseSummary",{currency:a.currency})} style={{backgroundColor:c.primaryContainer,borderRadius:32,padding:20,gap:8}}>
        <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}><Text style={{fontWeight:"700",color:c.onPrimaryContainer}}>Total recorded balance</Text><Icon name="arrow-top-right" size={22} color={c.onPrimaryContainer}/></View>
        <Text style={{fontSize:44,fontWeight:"800",letterSpacing:-2,color:c.onPrimaryContainer}} numberOfLines={1} adjustsFontSizeToFit>{money(snapshot.balance)}</Text>
        <Text style={{fontSize:12,color:c.onPrimaryContainer}}>All time · {a.currency}</Text>
      </Pressable>
      <TabletCard title="Cash flow">
        <TabletMetrics compact income={a.data.income} spent={a.data.expense} balance={a.data.remaining} money={absoluteMoney}
          onIncome={() => setDetail({ title: "Income", description: monthLabel(a.month), transactions: a.data.current.filter(row => row.type === "income") })}
          onSpent={() => setDetail({ title: "Expenses", description: monthLabel(a.month), transactions: a.data.current.filter(row => row.type === "expense") })} />
        <View style={{height:12,borderRadius:8,overflow:"hidden",flexDirection:"row",backgroundColor:c.surfaceVariant}}>
          {a.data.income+a.data.expense>0 && <><View style={{flex:a.data.income,backgroundColor:theme.semantic.income}}/><View style={{flex:a.data.expense,backgroundColor:theme.semantic.expense}}/></>}
        </View>
      </TabletCard>
      {a.canCompareBudget && <TabletCard title="Remaining budget" action="Manage" onAction={() => openPlanning("budgets")}>
        <Text style={{ fontSize: 30, fontWeight: "800", color: a.overallBudget - a.data.expense < 0 ? c.error : c.primary }}>
          {a.overallBudget > 0 ? money(a.overallBudget - a.data.expense) : "Not set"}
        </Text>
        {a.overallBudget > 0 && <><Text style={{ color: c.onSurfaceVariant }}>Of {money(a.overallBudget)} monthly budget</Text><View style={{height:8,borderRadius:8,backgroundColor:c.surfaceVariant,overflow:"hidden"}}><View style={{height:8,width:`${Math.min(100,100*a.data.expense/a.overallBudget)}%`,backgroundColor:a.data.expense>a.overallBudget?c.error:c.primary}}/></View></>}
      </TabletCard>}
      {!!accounts.length && <TabletCard title="Account balances · All time">
        {accounts.map(account => {
          const model = workspaceSnapshot(a.transactions.filter(row => row.account === account), a.currency, currency);
          return <View key={account} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 16, backgroundColor: tonalButtonSurface(theme) }}>
            <Icon name="wallet-outline" size={20} color={c.primary}/><Text numberOfLines={1} style={{ flex: 1, color: c.onSurface }}>{account}</Text>
            <Text style={{ fontWeight: "700", color: c.onSurface }}>{money(model.balance)}</Text>
          </View>;
        })}
      </TabletCard>}
      </>}
    </ScrollView>
    </GestureDetector>
    <WorkspaceModal visible={active && workspaceOpen} onDismiss={() => setWorkspaceOpen(false)} />
    <InsightsReportSheet insights={a} visible={active && reportOpen} onClose={() => setReportOpen(false)} />
    <DetailsSheet detail={active ? detail : null} onClose={() => setDetail(null)} money={absoluteMoney} onTransaction={id=>dispatch(openViewModal(id))} />
  </View>;
}
