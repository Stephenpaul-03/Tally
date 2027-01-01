import React from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useAppShell, type PlanningPage } from "@/components/AppShellContext";
import { SlidingPillToggle } from "@/components/SortOptionSheet";
import { useTabBarHeight } from "@/components/tabbar/TabBarContext";
import { SettingsDetailContext } from "@/modules/Settings/Layouts/SettingsDetailContext";
import { BudgetScreen } from "@/modules/Management/Budget/Index";
import { GoalsScreen } from "@/modules/Goals/GoalsScreen";
import { RecurringScreen } from "@/modules/Recurring/RecurringScreen";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const planningOptions: React.ComponentProps<typeof SlidingPillToggle<PlanningPage>>["options"] = [
  { key: "budgets", label: "Budgets", icon: "wallet-outline", color: "#356EB9" },
  { key: "goals", label: "Goals", icon: "target", color: "#8558C7" },
  { key: "recurring", label: "Recurring", icon: "calendar-refresh-outline", color: "#147C72" },
];

export function PlanningScreen({ pagePan, registerAdd }: {
  pagePan: ReturnType<typeof Gesture.Pan>;
  registerAdd: (callback: (() => void) | null) => void;
}) {
  const { planningPage, setPlanningPage } = useAppShell();
  const height = useTabBarHeight();
  const { bottom } = useSafeAreaInsets();
  const toggleGesture = Gesture.Native().blocksExternalGesture(pagePan);
  return <View style={{ flex: 1, paddingBottom: height + bottom + 8 }}>
    <View style={{ paddingHorizontal: 16 }}>
      <GestureDetector gesture={toggleGesture}>
        <View collapsable={false}>
          <SlidingPillToggle value={planningPage} onChange={setPlanningPage} options={planningOptions} />
        </View>
      </GestureDetector>
    </View>
    <SettingsDetailContext.Provider value={true}>
      {planningPage === "budgets" ? <BudgetScreen planning /> : planningPage === "goals" ? <GoalsScreen planning registerAdd={registerAdd} /> : <RecurringScreen planning pagePan={pagePan} registerAdd={registerAdd} />}
    </SettingsDetailContext.Provider>
  </View>;
}
