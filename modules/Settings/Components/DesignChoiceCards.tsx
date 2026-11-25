import React from "react";
import { Pressable, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";

type Choice<T extends string> = {
  value: T;
  label: string;
  description: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
};

export function DesignChoiceCards<T extends string>({ value, choices, onChange }: {
  value: T;
  choices: readonly Choice<T>[];
  onChange: (choice: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 8, marginHorizontal: 16, marginBottom: 12 }}>
      {choices.map(choice => {
        const selected = value === choice.value;
        return (
          <Pressable key={choice.value} accessibilityRole="radio"
            accessibilityLabel={choice.label} accessibilityHint={choice.description}
            accessibilityState={{ checked: selected }} onPress={() => onChange(choice.value)}
            style={({ pressed }) => ({
              flex: 1, gap: 8, padding: 14, borderRadius: 24,
              backgroundColor: colors.surface, borderWidth: 2,
              borderColor: selected ? colors.primary : colors.outlineVariant,
              opacity: pressed ? 0.75 : 1,
            })}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 4 }}>
              <MaterialCommunityIcons name={choice.icon} size={24} color={colors.primary} />
              {selected ? <MaterialCommunityIcons name="check-circle" size={20} color={colors.primary} /> : null}
            </View>
            <Text style={{ fontSize: 16, fontWeight: "800", color: colors.onSurface }}>{choice.label}</Text>
            <Text style={{ color: colors.onSurfaceVariant }}>{choice.description}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
