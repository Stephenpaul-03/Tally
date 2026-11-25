import React from "react";
import { ScrollView } from "react-native";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { SheetCard } from "@/components/SheetCard";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { useMainDesign } from "@/hooks/use-main-design";
import { DesignChoiceCards } from "../Components/DesignChoiceCards";
import { SectionLabel } from "../Components/SectionLabel";
import { SettingsHeader } from "../Components/SettingsHeader";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { SettingsStyles } from "../Styles";

export function DesignModal({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const theme = useTheme();
  const { layouts, setLayouts } = useMainDesign();
  return (
    <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet"
      contentContainerStyle={{ backgroundColor: theme.colors.background, borderTopLeftRadius: 40,
        borderTopRightRadius: 40, maxHeight: "92%", overflow: "hidden" }}>
      <SettingsSheetHandle />
      <SettingsHeader title="Design" onBack={onDismiss} modal />
      <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={SettingsStyles.scrollContent}>
        <SectionLabel label="Home" />
        <SheetCard theme={theme}>
          <Text style={{ padding: 14, color: theme.colors.onSurface }}>Shared Home layout</Text>
        </SheetCard>
        <SectionLabel label="Transactions" />
        <DesignChoiceCards value={layouts.transactions} onChange={transactions => setLayouts({ transactions })}
          choices={[
            { value: "ledger", label: "Ledger", description: "Compact ledger and grouped entries", icon: "view-list-outline" },
            { value: "modern", label: "Modern", description: "Overview and transaction cards", icon: "view-dashboard-outline" },
          ]} />
        <SectionLabel label="Insights" />
        <DesignChoiceCards value={layouts.insights} onChange={insights => setLayouts({ insights })}
          choices={[
            { value: "simple", label: "Simple", description: "A card-based overview of your activity", icon: "chart-box-outline" },
            { value: "detailed", label: "Detailed", description: "Breakdowns with charts and totals", icon: "chart-donut" },
          ]} />
      </ScrollView>
    </AnimatedPaperModal>
  );
}
