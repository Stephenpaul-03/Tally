import { useTransactionUiPrefs } from "@/hooks/use-transaction-ui-prefs";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { useAddonPrefs } from "@/hooks/use-addon-prefs";
import { ActionRow } from "@/components/ActionRow";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { SheetCard } from "@/components/SheetCard";
import { useTabBarModePreference } from "@/components/tabbar/TabBarModePreference";
import React from "react";
import { ScrollView, Switch } from "react-native";
import { SegmentedButtons, useTheme } from "react-native-paper";
import { SettingsHeader } from "../Components/SettingsHeader";
import { useSettings } from "../hooks";
import { SettingsStyles } from "../Styles";
import { SettingsDetailContext } from "../Layouts/SettingsDetailContext";
import { SettingsLayoutView } from "../Components/SettingsLayoutView";

type SheetProps = {
  visible: boolean;
  onDismiss: () => void;
};

function SheetShell({
  children,
  onDismiss,
  visible,
}: SheetProps & { children: React.ReactNode }) {
  const theme = useTheme();

  return (
    <AnimatedPaperModal
      visible={visible}
      onDismiss={onDismiss}
      presentation="sheet"
      contentContainerStyle={{
        backgroundColor: theme.colors.background,
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        maxHeight: "92%",
        overflow: "hidden",
      }}
      includeBottomInset={false}
    >
      <SettingsSheetHandle />
      {children}
    </AnimatedPaperModal>
  );
}

function InterfaceContent({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const embedded = React.useContext(SettingsDetailContext);
  const { insightsGroupingEnabled, setInsightsGroupingEnabled } = useAddonPrefs();
  const { datePickerCalendarMode, setDatePickerCalendarMode } = useTransactionUiPrefs();
  const { tabBarEnabled, setTabBarEnabled, hideLabels, setHideLabels,
    tabletNavigationSide, setTabletNavigationSide } =
    useTabBarModePreference();
  const {
    interactionHintsEnabled,
    handleInteractionHintsToggle,
  } = useSettings();

  return (
    <>
      <SettingsHeader title="Interface" onBack={onBack} modal />
      <ScrollView
        style={embedded ? { flex: 1, minHeight: 0 } : { flexGrow: 0 }}
        contentContainerStyle={SettingsStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <SettingsLayoutView>
        <SheetCard theme={theme}>
          <ActionRow icon="dock-left" label="Tablet navigation"
            description="Choose the sidebar side in tablet landscape"
            theme={theme} showChevron={false}
            onPress={() => setTabletNavigationSide(tabletNavigationSide === "left" ? "right" : "left")}
            rightElement={<SegmentedButtons value={tabletNavigationSide}
              onValueChange={(value) => setTabletNavigationSide(value === "right" ? "right" : "left")}
              density="small" style={{ width: 176 }}
              buttons={[{ value: "left", label: "Left", accessibilityLabel: "Navigation on the left" },
                { value: "right", label: "Right", accessibilityLabel: "Navigation on the right" }]} />}
          />
          <ActionRow icon="calendar-outline" label="Calendar date picker"
            description="Start with a calendar when choosing a transaction date"
            theme={theme} showChevron={false}
            onPress={() => setDatePickerCalendarMode(!datePickerCalendarMode)}
            rightElement={<Switch accessibilityLabel="Calendar date picker" value={datePickerCalendarMode}
              onValueChange={setDatePickerCalendarMode} />}
          />
          <ActionRow icon="layers-triple-outline" label="Group similar entries in Insights"
            description="Combine matching titles, categories and accounts into expandable groups. Only affects Insights."
            theme={theme} showChevron={false} onPress={() => setInsightsGroupingEnabled(!insightsGroupingEnabled)}
            rightElement={<Switch value={insightsGroupingEnabled} onValueChange={setInsightsGroupingEnabled}
              accessibilityLabel="Group similar entries in Insights" />} />
          <ActionRow
            icon="gesture-swipe-horizontal"
            label="Interaction hints"
            description="Show one-time gestures that explain swipeable controls"
            onPress={() =>
              handleInteractionHintsToggle(!interactionHintsEnabled)
            }
            theme={theme}
            showChevron={false}
            rightElement={
              <Switch
                value={interactionHintsEnabled}
                onValueChange={handleInteractionHintsToggle}
                trackColor={{
                  false: theme.colors.outlineVariant,
                  true: theme.colors.primary,
                }}
                thumbColor={
                  interactionHintsEnabled
                    ? theme.colors.onPrimary
                    : theme.colors.surface
                }
              />
            }
          />
              <ActionRow
                icon="format-text"
                label="Hide labels"
                description="Use icons for bottom navigation and the Add button"
                onPress={() => setHideLabels(!hideLabels)}
                theme={theme}
                showChevron={false}
                rightElement={
                  <Switch
                    value={hideLabels}
                    onValueChange={setHideLabels}
                    accessibilityLabel="Hide labels"
                    trackColor={{
                      false: theme.colors.outlineVariant,
                      true: theme.colors.primary,
                    }}
                    thumbColor={
                      hideLabels ? theme.colors.onPrimary : theme.colors.surface
                    }
                  />
                }
              />
              <ActionRow
                icon="dock-bottom"
                label="Phone bottom bar"
                description="Show bottom navigation on phones"
                onPress={() => setTabBarEnabled(!tabBarEnabled)}
                theme={theme}
                showChevron={false}
                rightElement={
                  <Switch
                    value={tabBarEnabled}
                    onValueChange={setTabBarEnabled}
                    trackColor={{
                      false: theme.colors.outlineVariant,
                      true: theme.colors.primary,
                    }}
                    thumbColor={
                      tabBarEnabled
                        ? theme.colors.onPrimary
                        : theme.colors.surface
                    }
                  />
                }
              />
        </SheetCard>
        </SettingsLayoutView>
      </ScrollView>
    </>
  );
}

export function InterfaceModal({ visible, onDismiss }: SheetProps) {
  return (
    <SheetShell visible={visible} onDismiss={onDismiss}>
      <InterfaceContent onBack={onDismiss} />
    </SheetShell>
  );
}
