import { useTabBarModePreference } from "@/components/tabbar/TabBarModePreference";
import React from "react";
import { Pressable } from "react-native";
import { FAB, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { DesignText as Text } from "@/components/DesignText";
import { typography } from "@/theme/typography";
import { SettingsDetailContext } from "../Layouts/SettingsDetailContext";

export function SettingsAddFab({ label, onPress, fullWidth = false }: { label: string; onPress: () => void; fullWidth?: boolean }) {
  const { colors } = useTheme();
  const { fabSide } = useTabBarModePreference();
  const { bottom } = useSafeAreaInsets();
  const embedded = React.useContext(SettingsDetailContext);
  if (fullWidth) return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
        paddingVertical: 14, paddingHorizontal: 20, marginHorizontal: 20,
        marginTop: 8, marginBottom: embedded ? 16 : 0, borderRadius: embedded ? 28 : 14,
        backgroundColor: colors.primary, opacity: pressed ? 0.75 : 1,
      })}>
      <MaterialCommunityIcons name="plus" size={20} color={colors.onPrimary} accessible={false} />
      <Text style={{ ...typography.editorial.sectionLabel, fontSize: 14, color: colors.onPrimary }}>{label}</Text>
    </Pressable>
  );
  return <FAB icon="plus" accessibilityLabel={label} onPress={onPress} color={colors.onPrimary}
    style={{ position: "absolute", [fabSide]: 18, bottom: Math.max(18, bottom + 8), backgroundColor: colors.primary }} />;
}
