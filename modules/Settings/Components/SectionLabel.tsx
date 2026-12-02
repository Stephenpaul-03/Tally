import React from "react";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { SettingsEntranceItem } from "@/components/animations/SettingsCardEntrance";

export function SectionLabel({ label, entranceIndex }: { label: string; entranceIndex?: number }) {
  const { colors } = useTheme();
  return (
    <SettingsEntranceItem index={entranceIndex}>
      <Text accessibilityRole="header" style={{ paddingHorizontal: 24,
        paddingTop: 8, paddingBottom: 10, fontSize: 14, fontWeight: "700", color: colors.onSurfaceVariant }}>{label}</Text>
    </SettingsEntranceItem>
  );
}
