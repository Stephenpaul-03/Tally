import React from "react";
import { Switch, type SwitchProps } from "react-native";
import { useTheme } from "react-native-paper";

export function SettingsSwitch({ value, disabled, ...props }: SwitchProps) {
  const { colors } = useTheme();
  return (
    <Switch
      {...props}
      value={value}
      disabled={disabled}
      trackColor={{ false: colors.outlineVariant, true: disabled ? colors.outlineVariant : colors.primary }}
      thumbColor={value && !disabled ? colors.onPrimary : colors.surface}
    />
  );
}
