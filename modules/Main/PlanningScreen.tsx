import { TabHeaderTitle } from "./TabHeaderMotion";
import React from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useTheme } from "react-native-paper";
import { useAppShell, type PlanningPage } from "@/components/AppShellContext";
import { SlidingPillToggle } from "@/components/SortOptionSheet";
import { useTabBarHeight } from "@/components/tabbar/TabBarContext";
import { SettingsDetailContext } from "@/modules/Settings/Layouts/SettingsDetailContext";
import { BudgetScreen } from "@/modules/Management/Budget/Index";
import { GoalsScreen } from "@/modules/Goals/GoalsScreen";
import { RecurringScreen } from "@/modules/Recurring/RecurringScreen";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function PlanningScreen({ pagePan, registerAdd }: { pagePan: ReturnType<typeof Gesture.Pan>; registerAdd: (callback: (()=>void) | null)=>void }) {
  const { colors } = useTheme();
  const { planningPage, setPlanningPage } = useAppShell();
  const height = useTabBarHeight();
  const { bottom } = useSafeAreaInsets();
  const options: React.ComponentProps<typeof SlidingPillToggle<PlanningPage>>["options"] = [
    { key: "budgets", label: "Budgets", icon: "wallet-outline", color: colors.primary },
    { key: "goals", label: "Goals", icon: "target", color: colors.primary },
    { key: "recurring", label: "Recurring", icon: "calendar-refresh-outline", color: colors.primary },
  ];
  const toggleGesture = Gesture.Native().blocksExternalGesture(pagePan);
  return <View style={{ flex: 1, paddingBottom: height + bottom + 8 }}>
    <View style={{ paddingHorizontal: 16, paddingTop: 12, gap:12 }}>
      <TabHeaderTitle tab="planning" title="Planning" accessibilityRole="header" style={{fontSize:36,fontWeight:"800",color:colors.onSurface}}/>
      <GestureDetector gesture={toggleGesture}>
        <View collapsable={false}>
          <SlidingPillToggle value={planningPage} onChange={setPlanningPage} options={options} />
        </View>
      </GestureDetector>
    </View>
    <SettingsDetailContext.Provider value={true}>
      {planningPage === "budgets" ? <BudgetScreen planning /> : planningPage === "goals" ? <GoalsScreen planning registerAdd={registerAdd} /> : <RecurringScreen planning registerAdd={registerAdd} />}
    </SettingsDetailContext.Provider>
  </View>;
}
