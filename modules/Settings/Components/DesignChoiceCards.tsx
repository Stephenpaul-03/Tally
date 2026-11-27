import { SettingsEntranceItem } from "@/components/animations/SettingsCardEntrance";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";

type Choice<T extends string> = {
  value: T;
  label: string;
  description: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
};

export function DesignCard({ label, icon, selected, description, accessory, children, onPress }: {
  label: string;
  icon: Choice<string>["icon"];
  selected: boolean;
  description?: string;
  accessory?: React.ReactNode;
  children?: React.ReactNode;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const surface = { backgroundColor: colors.surface, borderColor: selected ? colors.primary : colors.outlineVariant };
  const content = <>
    <View style={styles.cardHeader}>
      <MaterialCommunityIcons name={icon} size={24} color={colors.primary} accessible={false} />
      {accessory ?? (selected ? <MaterialCommunityIcons name="check-circle" size={20} color={colors.primary} accessible={false} /> : null)}
    </View>
    <Text style={{ fontSize: 16, fontWeight: "800", color: colors.onSurface }}>{label}</Text>
    {description ? <Text style={{ color: colors.onSurfaceVariant }}>{description}</Text> : null}
    {children}
  </>;
  return onPress ? (
    <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityHint={description}
      accessibilityState={{ checked: selected }} onPress={onPress}
      style={({ pressed }) => [styles.card, surface, { opacity: pressed ? 0.75 : 1 }]}>
      {content}
    </Pressable>
  ) : <View style={[styles.card, surface]}>{content}</View>;
}

export function DesignChoiceCards<T extends string>({ value, choices, onChange }: {
  value: T;
  choices: readonly Choice<T>[];
  onChange: (choice: T) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 8, marginHorizontal: 16, marginBottom: 12 }}>
      {choices.map(choice => (
          <SettingsEntranceItem key={choice.value} style={{ flex: 1, minWidth: 0 }}>
            <DesignCard label={choice.label} description={choice.description} icon={choice.icon}
              selected={value === choice.value} onPress={() => onChange(choice.value)} />
          </SettingsEntranceItem>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: 8, padding: 14, borderRadius: 24, borderWidth: 2 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4 },
});
