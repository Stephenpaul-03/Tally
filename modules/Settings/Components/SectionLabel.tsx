import React from "react";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { ManagementEntranceItem } from "@/components/animations/ManagementEntranceItem";
import { SettingsCardEntranceContext } from "@/components/animations/SettingsCardEntrance";

export function SectionLabel({ label, entranceIndex }: { label: string; entranceIndex?: number }) {
  const { colors } = useTheme();
  const scope = React.useContext(SettingsCardEntranceContext);
  const id = React.useId();
  const heading = <Text accessibilityRole="header" style={{ paddingHorizontal: 24,
    paddingTop: 8, paddingBottom: 10, fontSize: 14, fontWeight: "700", color: colors.onSurfaceVariant }}>{label}</Text>;
  return scope ? (
    <ManagementEntranceItem progress={scope.progress} duration={scope.duration}
      index={entranceIndex ?? scope.indexFor(id, 1)} animateLayout={false}>
      {heading}
    </ManagementEntranceItem>
  ) : heading;
}
