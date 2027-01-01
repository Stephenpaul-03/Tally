import React from "react";
import { Pressable, View } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { DesignText as Text } from "@/components/DesignText";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { goalProgress, type Goal } from "@/modules/Goals/model";
import { goalTone } from "@/modules/Goals/appearance";
import { mixHex } from "@/theme/expressivePalette";
import { ledgerMoney } from "@/modules/Main/presentation";

/** Shared goal overview for Home, management and progress sheets. */
export function GoalOverviewCard({ goal, onPress, onProgress, onEdit, progressOpen, editing = false, showReason = false, compact = false, square = false }: {
  onEdit?: () => void;
  progressOpen?: boolean;
  goal?: Goal; onPress?: () => void; onProgress?: () => void; editing?: boolean; showReason?: boolean; compact?: boolean; square?: boolean;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const tone = goalTone(goal?.color, theme);
  const state = goal ? goalProgress(goal) : null;
  const money = (amount: number) => goal ? ledgerMoney(amount, goal.currencyCode, goal.currencySymbol) : "";
  const progressColor = tone.iconForeground;
  const inactiveColor = mixHex(tone.background, progressColor, 0.12);
  if (square && goal && state) return <View style={{ aspectRatio: 1, padding: 14, borderRadius: 24,
    overflow: "hidden", backgroundColor: tone.background, borderWidth: 1, borderColor: theme.colors.outlineVariant }}>
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined}
      accessibilityState={editing ? { expanded: progressOpen } : undefined}
      accessibilityLabel={`Update progress for ${goal.name}, ${money(goal.saved)} saved of ${money(goal.target)}`}
      style={({ pressed }) => ({ flex: 1, justifyContent: "space-between", opacity: pressed ? 0.72 : 1 })}>
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <View style={{ width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center",
          backgroundColor: inactiveColor }}>
          <Icon name={goal.icon as React.ComponentProps<typeof Icon>["name"]} size={25} color={progressColor} />
        </View>
      </View>
      <View style={{ gap: 5 }}>
        <Text numberOfLines={2} style={{ color: tone.foreground, fontSize: 15, lineHeight: 19, fontWeight: "800" }}>{goal.name}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: tone.foreground, fontSize: 21, lineHeight: 26, fontWeight: "800", letterSpacing: -0.5 }}>{money(goal.saved)}</Text>
        <Text numberOfLines={1} style={{ color: tone.foreground, opacity: 0.76, fontSize: 11 }}>of {money(goal.target)}</Text>
      </View>
      <View style={{ gap: 7 }}>
        <View style={{ height: 5, borderRadius: 3, overflow: "hidden", backgroundColor: inactiveColor }}>
          <View style={{ width: `${state.fraction * 100}%`, height: "100%", borderRadius: 3, backgroundColor: progressColor }} />
        </View>
        <Text numberOfLines={1} style={{ color: tone.foreground, opacity: 0.8, fontSize: 10 }}>
          {state.complete ? "Goal reached" : `${Math.round(state.fraction * 100)}% · ${money(state.remaining)} left`}{goal.deadline ? ` · ${new Date(`${goal.deadline}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : ""}
        </Text>
      </View>
    </Pressable>
    {onEdit && <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${goal.name}`} onPress={onEdit}
      style={{ position: "absolute", top: 14, right: 14, width: 34, height: 34, borderRadius: 17,
        backgroundColor: inactiveColor, alignItems: "center", justifyContent: "center" }}>
      <Icon name="pencil-outline" size={17} color={tone.foreground} />
    </Pressable>}
  </View>;
  return <View style={{ padding: compact ? 12 : 18, borderRadius: 30, overflow: "hidden",
    ...(editing ? { borderWidth: 1, borderColor: theme.colors.outlineVariant } : { borderTopRightRadius: 12 }),
    backgroundColor: tone.background }}>
    <Pressable onPress={onPress} disabled={!onPress} accessible={Boolean(onPress)} accessibilityRole={onPress ? "button" : undefined}
      accessibilityState={editing ? { expanded: progressOpen } : undefined}
      accessibilityLabel={onPress ? goal ? `${editing ? "Update progress for" : "View"} ${goal.name}, ${money(goal.saved)} saved of ${money(goal.target)}` : "Create your first goal" : undefined}
      style={({ pressed }) => ({ gap: compact ? 8 : 16, opacity: pressed ? 0.72 : 1 })}>
    <View style={{ flexDirection: "row", gap: editing ? 9 : 16, alignItems: "center" }}>
      <View style={{ width: 76, height: 76, alignItems: "center", justifyContent: "center" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {state ? Array.from({ length: 16 }, (_, index) => <View key={index} style={{ position: "absolute", left: 36, top: 34, width: 4, height: 8, borderRadius: 2,
          backgroundColor: state.fraction * 16 >= index + 1 ? progressColor : inactiveColor,
          transform: [{ rotate: `${index * 22.5}deg` }, { translateY: -32 }] }} />) : null}
        <View style={{ width: state ? 46 : 64, height: state ? 46 : 64, borderRadius: 20, backgroundColor: "transparent", alignItems: "center", justifyContent: "center" }}>
          <Icon name={goal ? goal.icon as React.ComponentProps<typeof Icon>["name"] : "flag-outline"} size={26} color={tone.iconForeground} />
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text numberOfLines={1} style={{ color: tone.foreground, fontSize: 16, fontWeight: "700", flex: 1, marginRight: onEdit ? 46 : 0 }}>{goal?.name || "Something to save for?"}</Text>
          {onPress && !editing ? <Icon name="arrow-top-right" size={19} color={tone.foreground} /> : null}
        </View>
        {goal ? <>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: compact ? 23 : 30, lineHeight: compact ? 29 : 36, fontWeight: "800", letterSpacing: -0.8, color: tone.foreground }}>{money(goal.saved)}</Text>
          <Text numberOfLines={1} style={{ color: tone.foreground, opacity: 0.75, fontSize: 12 }}>saved of {money(goal.target)}</Text>
        </> : <Text style={{ color: tone.foreground, opacity: 0.8, fontSize: 13, lineHeight: 20 }}>Pick a target. Make it happen, a little at a time.</Text>}
      </View>
    </View>
    {showReason && !!goal?.reason ? <Text style={{ color: tone.foreground, opacity: 0.8, fontSize: 13, lineHeight: 20 }}>{goal.reason}</Text> : null}
    {goal && state ? <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, paddingTop: 12, borderTopWidth: 0.5, borderTopColor: mixHex(tone.background, tone.foreground, 0.18) }}>
      <Text style={{ color: tone.foreground, fontSize: 12, fontWeight: "700", flexGrow: 1 }}>{state.complete ? "Goal reached" : `${Math.round(state.fraction * 100)}% saved · ${money(state.remaining)} to go`}</Text>
      {goal.deadline ? <Text style={{ color: tone.foreground, opacity: 0.75, fontSize: 12 }}>By {new Date(`${goal.deadline}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</Text> : null}
    </View> : <View style={{ alignSelf: "flex-end", flexDirection: "row", alignItems: "center", gap: 6 }}><Icon name="plus" size={16} color={tone.foreground} /><Text style={{ fontSize: 13, fontWeight: "700", color: tone.foreground }}>Create a goal</Text></View>}
    </Pressable>
    {onEdit ? <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${goal?.name ?? "goal"}`}
      onPress={onEdit} style={{ position: "absolute", top: 12, right: 12, width: 44, height: 44,
        borderRadius: 22, backgroundColor: inactiveColor, alignItems: "center", justifyContent: "center" }}>
      <Icon name="pencil-outline" size={20} color={tone.foreground} />
    </Pressable> : null}
    {onProgress ? <Button style={{ marginTop: compact ? 10 : 16 }} mode="contained" icon="plus-minus" onPress={onProgress} buttonColor={tone.iconForeground} textColor={tone.iconBackground} contentStyle={{ minHeight: 44 }}>Update progress</Button> : null}
  </View>;
}
