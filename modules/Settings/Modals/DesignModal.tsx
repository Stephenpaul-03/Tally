import React from "react";
import { ScrollView, View } from "react-native";
import { SegmentedButtons, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { DesignText as Text } from "@/components/DesignText";
import { SettingsEntranceItem } from "@/components/animations/SettingsCardEntrance";
import { CardSizeToggle } from "@/components/TypeToggle";
import { SheetCard } from "@/components/SheetCard";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { homeCards, type HomeCardId } from "@/hooks/home-card-preferences";
import { SettingsSwitch } from "../Components/SettingsSwitch";
import { useMainDesign } from "@/hooks/use-main-design";
import { DesignChoiceCards } from "../Components/DesignChoiceCards";
import { SettingsHeader } from "../Components/SettingsHeader";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { SettingsStyles } from "../Styles";

const homeCardIcons = {
  welcome: "hand-wave-outline",
  date: "calendar-month-outline",
  balance: "wallet-outline",
  goals: "bullseye-arrow",
  recurring: "calendar-refresh-outline",
  recent: "format-list-bulleted",
  accounts: "credit-card-multiple-outline",
  expenses: "chart-donut",
} satisfies Record<HomeCardId, React.ComponentProps<typeof MaterialCommunityIcons>["name"]>;

type DesignSection = "home" | "transactions" | "insights";

export function DesignModal({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const theme = useTheme();
  const { layouts, setLayouts, homePreferences, setHomeCard } = useMainDesign();
  const tablet = useTabletLayout();
  const [section, setSection] = React.useState<DesignSection>("home");
  const availableCards = homeCards.filter(card =>
    tablet ? !("phoneOnly" in card) : !("tabletOnly" in card && card.tabletOnly),
  );
  return (
    <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet"
      contentContainerStyle={{ backgroundColor: theme.colors.background, borderTopLeftRadius: 40,
        borderTopRightRadius: 40, maxHeight: "92%", overflow: "hidden" }}>
      <SettingsSheetHandle />
      <SettingsHeader title="Design" onBack={onDismiss} modal />
      <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
        <SegmentedButtons value={section} onValueChange={value => setSection(value as DesignSection)} density="small"
          buttons={[
            { value: "home", label: "Home" },
            { value: "transactions", label: "Transactions" },
            { value: "insights", label: "Insights" },
          ]} />
      </View>
      <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={SettingsStyles.scrollContent}>
        {section === "home" ? (
          <SheetCard theme={theme} style={{ marginHorizontal: 16 }}>
          {availableCards.map(card => {
            const preference = homePreferences[card.id];
            const shown = !preference?.hidden;
            return <SettingsEntranceItem key={card.id}>
              <View style={{ minHeight: 56, paddingHorizontal: 12, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 8 }}>
                <MaterialCommunityIcons name={homeCardIcons[card.id]} size={19} color={theme.colors.primary} accessible={false} />
                <Text style={{ flex: 1, fontSize: 14, fontWeight: "700", color: theme.colors.onSurface }}>{card.label}</Text>
                {"resizable" in card && shown ? (
                  <View style={{ width: 134 }}>
                    <CardSizeToggle label={card.label} value={preference?.compact ? "compact" : "standard"}
                      onChange={size => setHomeCard(card.id, { compact: size === "compact" })} />
                  </View>
                ) : null}
                <SettingsSwitch accessibilityLabel={"Show " + card.label} value={shown}
                  onValueChange={value => setHomeCard(card.id, { hidden: !value })} />
              </View>
            </SettingsEntranceItem>;
          })}
          </SheetCard>
        ) : null}
        {section === "transactions" ? <DesignChoiceCards value={layouts.transactions} onChange={transactions => setLayouts({ transactions })}
          choices={[
            { value: "ledger", label: "Ledger", description: "Compact ledger and grouped entries", icon: "view-list-outline" },
            { value: "modern", label: "Modern", description: "Overview and transaction cards", icon: "view-dashboard-outline" },
          ]} /> : null}
        {section === "insights" ? <DesignChoiceCards value={layouts.insights} onChange={insights => setLayouts({ insights })}
          choices={[
            { value: "simple", label: "Simple", description: "A card-based overview of your activity", icon: "chart-box-outline" },
            { value: "detailed", label: "Detailed", description: "Breakdowns with charts and totals", icon: "chart-donut" },
          ]} /> : null}
      </ScrollView>
    </AnimatedPaperModal>
  );
}
