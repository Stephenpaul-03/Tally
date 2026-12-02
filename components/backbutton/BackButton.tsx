import { tonalButtonSurface } from "@/theme/surfaceTreatment";
// @/components/buttons/BackButton.tsx
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet } from "react-native";
import type { MD3Theme } from "react-native-paper";
import { TouchableRipple } from "react-native-paper";

interface BackButtonProps {
  onPress: () => void;
  theme: MD3Theme;
  size?: number;
  backgroundColor?: string;
}

export function BackButton({
  onPress,
  theme,
  size = 34,
  backgroundColor,
}: BackButtonProps) {
  return (
    <TouchableRipple
      onPress={onPress}
      borderless
      style={[
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: backgroundColor ?? (!theme.dark ? tonalButtonSurface(theme) : theme.colors.background),
          borderColor: theme.colors.outlineVariant,
          ...({ borderWidth: 0, minWidth: 44, minHeight: 44 }),
        },
      ]}
      accessibilityLabel="Go back"
    >
      <MaterialCommunityIcons
        name="arrow-left"
        size={21}
        color={theme.colors.onSurface}
      />
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
