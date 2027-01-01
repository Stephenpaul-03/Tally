import { MiniChoiceToggle } from "@/components/TypeToggle";
import { useMainDesign } from "@/hooks/use-main-design";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { DesignText as Text } from "@/components/DesignText";
import { ActionRow } from "@/components/ActionRow";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { SheetCard } from "@/components/SheetCard";
import { useTabBarModePreference } from "@/components/tabbar/TabBarModePreference";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import React from "react";
import { ScrollView, View } from "react-native";
import { SegmentedButtons, useTheme } from "react-native-paper";
import { SettingsHeader } from "../Components/SettingsHeader";
import { SettingsLayoutView } from "../Components/SettingsLayoutView";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { SettingsSearchHighlight } from "../Components/SettingsSearchHighlight";
import { SettingsSwitch } from "../Components/SettingsSwitch";
import { SettingsDetailContext } from "../Layouts/SettingsDetailContext";
import { SettingsStyles } from "../Styles";
import { useSettings } from "../hooks";

export function InterfaceModal({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const theme = useTheme();
  const tablet = useTabletLayout();
  const embedded = React.useContext(SettingsDetailContext);
  const scrollRef = React.useRef<ScrollView>(null);
  const { layouts, setLayouts } = useMainDesign();
  const { fabSide, setFabSide, hideLabels, setHideLabels, tabletNavigationSide, setTabletNavigationSide } = useTabBarModePreference();
  const { interactionHintsEnabled, handleInteractionHintsToggle } = useSettings();
  return (
    <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet"
      contentContainerStyle={{ backgroundColor: theme.colors.background, borderTopLeftRadius: 40,
        borderTopRightRadius: 40, maxHeight: "92%", overflow: "hidden" }} includeBottomInset={false}>
      <SettingsSheetHandle />
      <SettingsHeader title="Interface" onBack={onDismiss} modal />
      <ScrollView ref={scrollRef} style={embedded ? { flex: 1, minHeight: 0 } : { flexGrow: 0 }}
        contentContainerStyle={SettingsStyles.scrollContent} showsVerticalScrollIndicator={false}>
        <SettingsLayoutView>
          <SheetCard theme={theme}>
            <InterfaceChoice icon="view-dashboard-outline" iconColor="#548ACD" label="Transaction style" compact>
              <MiniChoiceToggle options={["modern", "ledger"]} labels={["Modern", "Ledger"]}
                icons={["view-dashboard-outline", "format-list-bulleted"]}
                value={layouts.transactions} onChange={transactions => setLayouts({ transactions })} />
            </InterfaceChoice>
            <InterfaceChoice icon="gesture-tap" iconColor="#AD73CF" label="Add button side" compact>
              <MiniChoiceToggle options={["left", "right"]} labels={["Left", "Right"]}
                icons={["arrow-left", "arrow-right"]}
                value={fabSide} onChange={setFabSide} />
            </InterfaceChoice>
            {tablet ? <InterfaceChoice icon="dock-left" label="Tablet navigation">
              <SegmentedButtons value={tabletNavigationSide}
                onValueChange={value => setTabletNavigationSide(value === "right" ? "right" : "left")}
                density="small" buttons={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} />
            </InterfaceChoice> : null}
            <SettingsSearchHighlight target="Interaction hints" scrollRef={scrollRef}>
              <ActionRow icon="gesture-swipe-horizontal" iconColor="#B97120" label="Interaction hints"
                description="Show one-time gestures that explain swipeable controls."
                theme={theme} showChevron={false} onPress={() => handleInteractionHintsToggle(!interactionHintsEnabled)}
                rightElement={<SettingsSwitch accessibilityLabel="Interaction hints" value={interactionHintsEnabled}
                  onValueChange={handleInteractionHintsToggle} />} />
            </SettingsSearchHighlight>
            <SettingsSearchHighlight target="Hide labels" scrollRef={scrollRef}>
              <ActionRow icon="format-text" iconColor="#147C72" label="Hide labels"
                description="Use icons for bottom navigation and the Add button."
                theme={theme} showChevron={false} onPress={() => setHideLabels(!hideLabels)}
                rightElement={<SettingsSwitch accessibilityLabel="Hide labels" value={hideLabels} onValueChange={setHideLabels} />} />
            </SettingsSearchHighlight>
          </SheetCard>
        </SettingsLayoutView>
      </ScrollView>
    </AnimatedPaperModal>
  );
}

function InterfaceChoice({ icon, iconColor, label, compact = false, children }: {
  icon: React.ComponentProps<typeof Icon>["name"];
  iconColor?: string;
  label: string;
  compact?: boolean;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return <View style={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10,
    ...(compact && { flexDirection: "row", alignItems: "center" }) }}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, ...(compact && { flex: 1 }) }}>
      <Icon name={icon} size={21} color={iconColor ?? colors.primary} />
      <Text accessibilityRole="header" style={{ flex: 1, color: colors.onSurface, fontWeight: "700" }}>{label}</Text>
    </View>
    {compact ? <View style={{ width: 176, maxWidth: "60%" }}>{children}</View> : children}
  </View>;
}
