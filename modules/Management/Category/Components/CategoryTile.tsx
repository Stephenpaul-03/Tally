import { settingsShape } from "@/theme/settingsShape";
import { CategoryIconBadge } from "@/components/CategoryIconBadge";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Pressable, View } from "react-native";
import type { MD3Theme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { typography } from "@/theme/typography";
import { SettingsDetailContext } from "@/modules/Settings/Layouts/SettingsDetailContext";

export function formatActivityLabel(transactionCount: number) {
  if (transactionCount === 0) return "No activity yet";
  if (transactionCount === 1) return "Used once";
  return `Used ${transactionCount} times`;
}

export function CategoryTile({
  name,
  icon,
  color,
  transactionCount = 0,
  showTransactionLabel = transactionCount > 0,
  isSelected = false,
  pickerMode = false,
  multiSelect = false,
  onPress,
  theme,
}: {
  entityKind?: "category" | "account";
  name: string;
  icon: string;
  color: string;
  transactionCount?: number;
  showTransactionLabel?: boolean;
  isSelected?: boolean;
  pickerMode?: boolean;
  multiSelect?: boolean;
  onPress: () => void;
  theme: MD3Theme;
}) {
  const c = theme.colors;
  const embedded = React.useContext(SettingsDetailContext);

  const displayColor = color;
  const transactionLabel = formatActivityLabel(transactionCount);

  return (
    <Pressable
      accessibilityRole={multiSelect ? "checkbox" : "button"}
      accessibilityState={multiSelect ? { checked: isSelected } : undefined}
      onPress={onPress}
      style={({ pressed }) => ({
        borderRadius: settingsShape(theme)?.borderRadius ?? 16,
        paddingHorizontal: embedded ? 12 : 14,
        paddingVertical: embedded ? 13 : 10,
        backgroundColor: c.surface,
        borderWidth: multiSelect ? 2 : 0,
        borderColor: multiSelect && isSelected ? color : "transparent",
        gap: 6,
        minHeight: embedded ? 76 : 58,
        justifyContent: "center",
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          justifyContent: "space-between",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            flex: 1,
          }}
        >
          <CategoryIconBadge
              color={color}
              icon={
                icon as React.ComponentProps<
                  typeof MaterialCommunityIcons
                >["name"]
              }
            />
          <View
            style={{
              flex: 1,
              gap: 1,
              justifyContent: showTransactionLabel ? "flex-start" : "center",
            }}
          >
            <Text
              style={{
                ...typography.bodyBold,
                fontSize: embedded ? 16 : 14,
                color: c.onSurface,
              }}
              numberOfLines={1}
            >
              {name}
            </Text>
            {showTransactionLabel ? (
              <Text
                style={{
                  fontSize: embedded ? 12 : 10,
                  color: c.onSurfaceVariant,
                  opacity: 0.78,
                }}
                numberOfLines={1}
              >
                {transactionLabel}
              </Text>
            ) : null}
          </View>
        </View>
        {multiSelect ? null : pickerMode ? (
          isSelected ? (
            <MaterialCommunityIcons
              name="check-circle"
              size={16}
              color={displayColor}
            />
          ) : (
            <MaterialCommunityIcons
              name="circle-outline"
              size={16}
              color={c.onSurfaceVariant}
              style={{ opacity: 0.3 }}
            />
          )
        ) : (
          <MaterialCommunityIcons
            name="chevron-right"
            size={15}
            color={c.onSurfaceVariant}
            style={{ opacity: 0.4 }}
          />
        )}
      </View>
    </Pressable>
  );
}
