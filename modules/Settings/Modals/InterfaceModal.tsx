import { useMainDesign } from "@/hooks/use-main-design";
import { ActionRow } from "@/components/ActionRow";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { SheetCard } from "@/components/SheetCard";
import { useTabBarModePreference } from "@/components/tabbar/TabBarModePreference";
import { useAddonPrefs } from "@/hooks/use-addon-prefs";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import React from "react";
import { ScrollView } from "react-native";
import { SegmentedButtons, useTheme } from "react-native-paper";
import { SettingsHeader } from "../Components/SettingsHeader";
import { SettingsLayoutView } from "../Components/SettingsLayoutView";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { SettingsSwitch } from "../Components/SettingsSwitch";
import { SettingsSearchHighlight } from "../Components/SettingsSearchHighlight";
import { SettingsDetailContext } from "../Layouts/SettingsDetailContext";
import { SettingsStyles } from "../Styles";
import { useSettings } from "../hooks";

export function InterfaceModal({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const theme = useTheme();
  const tablet = useTabletLayout();
  const embedded = React.useContext(SettingsDetailContext);
  const scrollRef = React.useRef<ScrollView>(null);
  const { insightsGroupingEnabled, setInsightsGroupingEnabled } = useAddonPrefs();
  const { layouts, setLayouts } = useMainDesign();
  const { fabSide, setFabSide, hideLabels, setHideLabels, tabletNavigationSide, setTabletNavigationSide } = useTabBarModePreference();
  const { interactionHintsEnabled, handleInteractionHintsToggle } = useSettings();
  const switches = [
    { icon: "layers-triple-outline", iconColor: "#8558C7", label: "Group similar entries in Insights",
      description: "Combine matching titles, categories and accounts into expandable groups.",
      value: insightsGroupingEnabled, onChange: setInsightsGroupingEnabled },
    { icon: "gesture-swipe-horizontal", iconColor: "#B97120", label: "Interaction hints",
      description: "Show one-time gestures that explain swipeable controls.",
      value: interactionHintsEnabled, onChange: handleInteractionHintsToggle },
    { icon: "format-text", iconColor: "#147C72", label: "Hide labels",
      description: "Use icons for bottom navigation and the Add button.",
      value: hideLabels, onChange: setHideLabels },
  ];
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
            <ActionRow icon="view-dashboard-outline" label="Transaction style" description="" onPress={()=>setLayouts({transactions:layouts.transactions==="ledger"?"modern":"ledger"})} theme={theme} showChevron={false}
              rightElement={<SegmentedButtons value={layouts.transactions} onValueChange={value=>setLayouts({transactions:value === "ledger" ? "ledger" : "modern"})} density="small" buttons={[{value:"modern",label:"Modern"},{value:"ledger",label:"Ledger"}]} />} />
            <ActionRow icon="gesture-tap" label="Add button side" description="" onPress={()=>setFabSide(fabSide==="left"?"right":"left")} theme={theme} showChevron={false}
              rightElement={<SegmentedButtons value={fabSide} onValueChange={value=>setFabSide(value === "left" ? "left" : "right")} density="small" buttons={[{value:"left",label:"Left"},{value:"right",label:"Right"}]} />} />
            {tablet ? <ActionRow icon="dock-left" iconColor="#356EB9" label="Tablet navigation"
              description="Choose the sidebar side in tablet landscape."
              theme={theme} showChevron={false}
              onPress={() => setTabletNavigationSide(tabletNavigationSide === "left" ? "right" : "left")}
              rightElement={<SegmentedButtons value={tabletNavigationSide}
                onValueChange={value => setTabletNavigationSide(value === "right" ? "right" : "left")}
                density="small" style={{ width: 168 }}
                buttons={[{ value: "left", label: "Left", accessibilityLabel: "Navigation on the left" },
                  { value: "right", label: "Right", accessibilityLabel: "Navigation on the right" }]} />}
            /> : null}
            {switches.map(({ icon, iconColor, label, description, value, onChange }) => (
              <SettingsSearchHighlight key={label} target={label} scrollRef={scrollRef}>
              <ActionRow icon={icon} iconColor={iconColor} label={label} description={description}
                theme={theme} showChevron={false} onPress={() => onChange(!value)}
                rightElement={<SettingsSwitch accessibilityLabel={label} value={value} onValueChange={onChange} />}
              />
              </SettingsSearchHighlight>
            ))}
          </SheetCard>
        </SettingsLayoutView>
      </ScrollView>
    </AnimatedPaperModal>
  );
}
