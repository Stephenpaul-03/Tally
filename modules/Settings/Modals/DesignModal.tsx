import React from "react";
import { ScrollView } from "react-native";
import { useTheme } from "react-native-paper";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { useMainDesign } from "@/hooks/use-main-design";
import { DesignChoiceCards } from "../Components/DesignChoiceCards";
import { SettingsHeader } from "../Components/SettingsHeader";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
export function TransactionStyleModal({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const theme = useTheme();
  const { layouts, setLayouts } = useMainDesign();
  return <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet"
    contentContainerStyle={{ backgroundColor: theme.colors.background, borderTopLeftRadius: 40, borderTopRightRadius: 40, maxHeight: "92%", overflow: "hidden" }}>
    <SettingsSheetHandle />
    <SettingsHeader title="Transaction style" onBack={onDismiss} modal />
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <DesignChoiceCards value={layouts.transactions} onChange={transactions => { setLayouts({ transactions }); onDismiss(); }} choices={[
        { value: "ledger", label: "Ledger", description: "Compact ledger and grouped entries", icon: "view-list-outline" },
        { value: "modern", label: "Modern", description: "Overview and transaction cards", icon: "view-dashboard-outline" },
      ]} />
    </ScrollView>
  </AnimatedPaperModal>;
}
