import React from "react";
import { Pressable, View } from "react-native";
import { useTheme } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { DesignText as Text } from "@/components/DesignText";
import { categoryTone } from "@/theme/sage";
import { colorTreatment } from "@/theme/colorTreatment";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { ledgerMoney } from "@/modules/Main/presentation";
import { frequencyLabel, localDate, type RecurringTemplate, type RecurringOccurrence } from "./model";

export function recurringDate(date: string) {
  if (date === localDate()) return "Today";
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** Dense schedule card with the amount, schedule, and available actions grouped by task. */
export function RecurringCard({ template, occurrence, compact = false, busy = false, onPress, onAdd, onSkip }: {
  template: RecurringTemplate; occurrence?: RecurringOccurrence; compact?: boolean; busy?: boolean;
  onPress: () => void; onAdd?: () => void; onSkip?: () => void;
}) {
  const theme = useTheme<ExtendedMD3Theme>(), c = theme.colors;
  const [tone, ink] = categoryTone("", theme.dark, template.color);
  const iconColor = colorTreatment(template.color, theme.dark, false, c.surface).foregroundColor;
  const due = occurrence?.dueDate || template.nextDate;
  return <View style={{ padding: compact ? 12 : 14, gap: 10, borderRadius: 24,
    borderBottomLeftRadius: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.outlineVariant }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`View ${template.form.title} recurring schedule`}
      onPress={onPress} style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.72 : 1 })}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center",
          backgroundColor: tone }}>
          <Icon name={template.icon as React.ComponentProps<typeof Icon>["name"]} size={21} color={iconColor} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Text numberOfLines={1} style={{ fontSize: 15, lineHeight: 19, fontWeight: "800", color: c.onSurface }}>{template.form.title}</Text>
          <Text numberOfLines={1} style={{ fontSize: 11, color: c.onSurfaceVariant }}>{template.form.category}</Text>
        </View>
        <View style={{ alignItems: "flex-end", gap: 2 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ maxWidth: compact ? 108 : 132, fontSize: compact ? 19 : 18,
            lineHeight: 23, fontWeight: "800", color: c.onSurface }}>
            {ledgerMoney(template.form.amount, template.form.currencyCode || "INR", template.form.currencySymbol)}
          </Text>
          {!compact && <Icon name="chevron-right" size={16} color={c.onSurfaceVariant} />}
        </View>
      </View>
      <View style={{ minHeight: 30, flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ minHeight: 28, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9,
          borderRadius: 14, backgroundColor: c.surfaceVariant }}>
          <Icon name="calendar-clock-outline" size={14} color={c.onSurfaceVariant} />
          <Text style={{ fontSize: 11, fontWeight: "700", color: c.onSurface }}>{occurrence ? "Due" : "Next"} {recurringDate(due)}</Text>
        </View>
        <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, fontSize: 11, color: c.onSurfaceVariant }}>
          {frequencyLabel(template.frequency)}{template.autoRecord ? " · Auto add" : ""}
        </Text>
        {template.paused && <View style={{ paddingHorizontal: 9, minHeight: 26, borderRadius: 13,
          alignItems: "center", justifyContent: "center", backgroundColor: c.errorContainer }}>
          <Text style={{ fontSize: 10, fontWeight: "700", color: c.error }}>Paused</Text>
        </View>}
      </View>
    </Pressable>
    {onAdd && <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Quick add ${template.form.title}`} disabled={busy} onPress={onAdd}
        style={({ pressed }) => ({ flex: 1, minHeight: 40, borderRadius: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
          backgroundColor: ink, opacity: busy ? 0.4 : pressed ? 0.7 : 1 })}>
        <Icon name="plus" size={18} color={tone} />
        <Text style={{ fontSize: 12, fontWeight: "800", color: tone }}>Quick Add</Text>
      </Pressable>
      {onSkip && <Pressable accessibilityRole="button" accessibilityLabel={`Skip ${template.form.title} due ${due}`} disabled={busy} onPress={onSkip}
        style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, alignItems: "center", justifyContent: "center",
          borderRadius: 20, backgroundColor: c.surfaceVariant, opacity: busy ? 0.4 : pressed ? 0.7 : 1 })}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: c.onSurface }}>Skip</Text>
      </Pressable>}
    </View>}
  </View>;
}
