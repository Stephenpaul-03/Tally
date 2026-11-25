import { useTheme } from "react-native-paper";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { colorTreatment } from "@/theme/colorTreatment";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

// Shared colored icons for transaction rows, Insights, and management screens.
export function CategoryIconBadge({
  icon,
  color,
  style,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  color: string;
  style?: StyleProp<ViewStyle>;
  categoryName?: string;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  return (
    <View
      collapsable={false}
      style={[
        styles.badge,
        {
          borderWidth: 0,
        },

        style,
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={20}
        color={
          colorTreatment(color, theme.dark, false, theme.colors.surface).foregroundColor
        }
        style={styles.icon}
        accessible={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
  },
  icon: { flexShrink: 0, width: 22, textAlign: "center" },
});
