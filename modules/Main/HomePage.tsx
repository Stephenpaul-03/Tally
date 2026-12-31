import { TabHeaderTitle, TabHeaderAction } from "./TabHeaderMotion";
import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Pressable, ScrollView, View } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Button, Checkbox, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootParamList } from "@/navigation/types";
import { useAppSelector } from "@/hooks/Redux";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { selectTransactions } from "@/modules/Core/Slices/TransactionSlice";
import { useAppShell, type PlanningPage } from "@/components/AppShellContext";
import { MainEntrance } from "@/components/animations/MainEntrance";
import { SpotlightTarget } from "@/modules/Onboarding/SpotlightTour";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { SettingsHeader } from "@/modules/Settings/Components/SettingsHeader";
import { WorkspaceModal } from "@/modules/Settings/Modals/WorkspaceModal";
import { useBudgetManagement } from "@/modules/Management/Budget/Hooks";
import { useGoals } from "@/modules/Goals/store";
import { GoalOverviewCard } from "@/modules/Goals/GoalOverviewCard";
import { useRecurring } from "@/modules/Recurring/useRecurring";
import { RecurringCard } from "@/modules/Recurring/RecurringCard";
import { RecurringActions, type RecurringSelection } from "@/modules/Recurring/RecurringActions";
import { useTabletLandscape } from "@/hooks/use-tablet-landscape";
import { useTabBarHeight } from "@/components/tabbar/TabBarContext";
import { HomeWelcome } from "./HomeWelcome";
import { TransactionRow } from "@/modules/Management/Transaction/Components/TransactionRow";
import { HomeDraftAction } from "./HomeDraftAction";
import { HomeText as Text } from "./HomeText";
import { TabletCard } from "./TabletDashboard";
import { ledgerMoney } from "./presentation";
import { homeOverview } from "./homeOverview";
import { monthKey, monthLabel } from "@/modules/Insights/calculations";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import type { Transaction } from "@/utils/Types";

type Props = { active: boolean; pagePan: ReturnType<typeof Gesture.Pan>; raw: Transaction[]; month: string; currency: string; symbol: string; onMonth: (month: string)=>void; onEdit:(id:string)=>void };
export function HomePage(props: Props) {
  const workspace = useAppSelector(selectActiveWorkspace);
  return workspace ? <HomeContent key={workspace.id} {...props} workspaceId={workspace.id} name={workspace.name}/> : null;
}
function HomeContent({ active, currency, symbol, workspaceId, name, onEdit }: Props & { workspaceId: string; name: string }) {
  const theme = useTheme<ExtendedMD3Theme>(), c = theme.colors;
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const shell = useAppShell();
  const columns = useTabletLandscape();
  const bar = useTabBarHeight();
  const { bottom } = useSafeAreaInsets();
  const rows = useAppSelector(selectTransactions);
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => { if (!active) return; setNow(new Date()); const timer = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(timer); }, [active]);
  const month = monthKey(now);
  const summary = homeOverview(rows, month, currency);
  const { categoryEntries } = useBudgetManagement();
  const { goals } = useGoals(workspaceId);
  const recurring = useRecurring(workspaceId, active);
  const [selection, setSelection] = React.useState<RecurringSelection | null>(null);
  const [workspaceOpen, setWorkspaceOpen] = React.useState(false);
  const [pinsOpen, setPinsOpen] = React.useState(false);
  const [pins, setPins] = React.useState<string[]>([]);
  const [ready, setReady] = React.useState(false);
  const key = "tally.homePins.v1:" + workspaceId;
  React.useEffect(() => {
    let live = true;
    AsyncStorage.getItem(key).then(raw => {
      if (!live) return;
      const saved = JSON.parse(raw || "[]");
      setPins(Array.isArray(saved) ? saved.filter((v): v is string => typeof v === "string").slice(0,3) : []);
    }).catch(() => {}).finally(() => { if (live) setReady(true); });
    return () => { live = false; };
  },[key]);
  const money = (amount: number) => (amount < 0 ? "−" : "") + ledgerMoney(amount, currency, symbol);
  const recent = rows.filter(row=>!row.deleted).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt)).slice(0,3);
  const openPlanning = (page: PlanningPage) => { shell.setPlanningPage(page); shell.requestTab("planning"); };
  const options = [
    ...categoryEntries.filter(b => b.budget > 0).map(b => ({ id: "budget:"+b.name, label: b.name, type: "Budget", node: <TabletCard title={b.name} action="Manage" onAction={() => openPlanning("budgets")}><Text style={{ fontSize: 25, fontWeight: "800", color: b.spent > b.budget ? c.error : c.primary }}>{money(b.budget-b.spent)} left</Text><Text style={{ color: c.onSurfaceVariant }}>{money(b.spent)} of {money(b.budget)} spent</Text></TabletCard> })),
    ...goals.map(g => ({id:"goal:"+g.id,label:g.name,type:"Goal",node:<GoalOverviewCard goal={g} compact onPress={() => openPlanning("goals")} />})),
    ...recurring.templates.map(t => ({ id:"recurring:"+t.id,label:t.form.title,type:"Recurring",node:<RecurringCard compact template={t} occurrence={recurring.actionable.find(o => o.templateId === t.id)} onPress={() => setSelection({template:t,occurrence:recurring.actionable.find(o => o.templateId === t.id)})} />})),
  ];
  const pinned = pins.map(id => options.find(o => o.id === id)).filter(o=>o!==undefined);
  const toggle = (id: string) => {
    const next = pins.includes(id) ? pins.filter(p=>p!==id) : [...pins.filter(p => options.some(o=>o.id===p)),id].slice(0,3);
    setPins(next); void AsyncStorage.setItem(key,JSON.stringify(next)).catch(()=>{});
  };
  const iconButton = (icon: React.ComponentProps<typeof Icon>["name"], label:string, onPress:()=>void) => <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{width:44,height:44,borderRadius:22,alignItems:"center",justifyContent:"center",backgroundColor:tonalButtonSurface(theme)}}><Icon name={icon} size={21} color={c.onSurface}/></Pressable>;
  return <View style={{flex:1}}>
    <ScrollView contentContainerStyle={{padding:16,gap:16,paddingBottom:bar+bottom+24}}>
      <MainEntrance style={{flexDirection:"row",alignItems:"center",gap:8}}>
        <TabHeaderTitle tab="transactions" title="Home" accessibilityRole="header" style={{fontSize:36,fontWeight:"800",color:c.onSurface,flex:1}}/>
        <TabHeaderAction tab="transactions" index={0} count={3}><Pressable onPress={()=>setWorkspaceOpen(true)} accessibilityRole="button" accessibilityLabel={"Switch workspace, "+name} style={{maxWidth:"50%",minHeight:44,borderRadius:22,backgroundColor:tonalButtonSurface(theme),paddingHorizontal:12,flexDirection:"row",alignItems:"center",gap:6}}><Text numberOfLines={1} style={{flexShrink:1,color:c.onSurface,fontWeight:"700"}}>{name}</Text><Icon name="chevron-down" color={c.onSurface} size={18}/></Pressable></TabHeaderAction>
        <TabHeaderAction tab="transactions" index={1} count={3}><HomeDraftAction active={active} currency={currency} symbol={symbol}/></TabHeaderAction>
        {!columns && <TabHeaderAction tab="transactions" index={2} count={3}>{iconButton("cog-outline","Settings",()=>navigation.navigate("Settings"))}</TabHeaderAction> }
      </MainEntrance>
      <MainEntrance delay={85}>
        <View style={{flexDirection:"row",alignItems:"center",gap:12}}>
          <View style={{flex:1}}><HomeWelcome active={active} hour={now.getHours()}/></View>
          <View style={{backgroundColor:c.surfaceVariant,borderRadius:22,paddingHorizontal:16,paddingVertical:10,alignItems:"center"}}>
            <Text style={{fontSize:12,color:c.onSurfaceVariant}}>{now.toLocaleDateString(undefined,{weekday:"short",month:"short"})}</Text>
            <Text style={{fontSize:32,fontWeight:"800",color:c.onSurface}}>{now.getDate()}</Text>
          </View>
        </View>
      </MainEntrance>
      <MainEntrance delay={140}>
        <SpotlightTarget id="overview" enabled={active}>
          <Pressable onPress={()=>shell.requestTab("overview")} accessibilityRole="button" accessibilityLabel="View monthly overview" style={{backgroundColor:c.primaryContainer,borderRadius:32,padding:20,gap:12}}>
            <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}>
              <Text style={{fontSize:13,fontWeight:"700",color:c.onPrimaryContainer}}>{monthLabel(month)} · Net cash flow</Text>
              <Icon name="arrow-top-right" color={c.onPrimaryContainer} size={22}/>
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:44,fontWeight:"800",letterSpacing:-2,color:c.onPrimaryContainer}}>{money(summary.left)}</Text>
            <View style={{flexDirection:"row",gap:10}}>
              {([{label:"Income",icon:"arrow-bottom-left",value:summary.income},{label:"Spent",icon:"arrow-top-right",value:summary.spent}] as const).map(metric=><View key={metric.label} style={{flex:1,minWidth:0,backgroundColor:c.surface,borderRadius:20,padding:12,gap:5}}><Text style={{color:c.onSurfaceVariant,fontSize:12}}><Icon name={metric.icon} size={15}/> {metric.label}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:21,fontWeight:"800",color:metric.label==="Income"?theme.semantic.income:theme.semantic.expense}}>{money(metric.value)}</Text></View>)}
            </View>
          </Pressable>
        </SpotlightTarget>
      </MainEntrance>
      <MainEntrance delay={170} style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
        <Text style={{fontSize:19,fontWeight:"800",color:c.onSurface}}>Pinned</Text>
        <Button disabled={!ready} icon="pin-outline" onPress={()=>setPinsOpen(true)}>{pinned.length ? "Manage" : "Pin items"}</Button>
      </MainEntrance>
      {pinned.length ? pinned.map((p,index)=><MainEntrance key={p.id} delay={200+index*45}>{p.node}</MainEntrance>) : <TabletCard title="Keep the essentials close"><Text style={{color:c.onSurfaceVariant}}>Pin budgets, goals or recurring transactions to see them here.</Text></TabletCard>}
      <MainEntrance delay={240}>
        <TabletCard title="Recent activity" action="Transactions" onAction={()=>shell.requestTab("calendar")}>
          {recent.length ? recent.map((row,index)=><TransactionRow key={row.id} transaction={row} onPressTransaction={onEdit} ledgerDetails compact groupPosition={index===recent.length-1?"last":"middle"}/>) : <Text style={{color:c.onSurfaceVariant,paddingVertical:8}}>Your recent transactions will appear here.</Text>}
        </TabletCard>
      </MainEntrance>
    </ScrollView>
    <WorkspaceModal visible={active && workspaceOpen} onDismiss={()=>setWorkspaceOpen(false)}/>
    <AnimatedPaperModal visible={active && pinsOpen} onDismiss={()=>setPinsOpen(false)} presentation="sheet" contentContainerStyle={{backgroundColor:c.background,borderTopLeftRadius:40,borderTopRightRadius:40,maxHeight:"90%"}}>
      <SettingsHeader title="Pinned items" modal onBack={()=>setPinsOpen(false)}/>
      <ScrollView contentContainerStyle={{padding:16,gap:8}}>
        <Text style={{color:c.onSurfaceVariant}}>Choose up to three items for this workspace.</Text>
        {!options.length && <Text style={{color:c.onSurfaceVariant}}>Create a budget, goal or recurring schedule in Planning first.</Text>}
        {options.map(item=><Checkbox.Item key={item.id} label={item.label+" · "+item.type} status={pins.includes(item.id)?"checked":"unchecked"} disabled={!pins.includes(item.id)&&pinned.length>=3} onPress={()=>toggle(item.id)} />)}
        <Button mode="contained" onPress={()=>setPinsOpen(false)}>Done</Button>
      </ScrollView>
    </AnimatedPaperModal>
    <RecurringActions selection={active ? selection : null} onClose={()=>setSelection(null)} occurrences={recurring.occurrences}/>
  </View>;
}
