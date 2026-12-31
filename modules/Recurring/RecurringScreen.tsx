import { TypeToggle } from "@/components/TypeToggle";
import { useTypeToggleMotion, useTypeTogglePan } from "@/components/useTypeToggleMotion";
import { DesignText as Text } from "@/components/DesignText";
import { toast } from "@/components/toast/ToastProvider";
import { useAppSelector } from "@/hooks/Redux";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { TransactionModal } from "@/modules/Management/Transaction/Components/TransactionModal/Index";
import { SettingsAddFab } from "@/modules/Settings/Components/SettingsAddFab";
import { SettingsHeader } from "@/modules/Settings/Components/SettingsHeader";
import { SettingsPage } from "@/modules/Settings/Components/SettingsPage";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import type { TransactionType } from "@/utils/Types";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React from "react";
import { FlatList, useWindowDimensions, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { ActivityIndicator, Button, SegmentedButtons, useTheme } from "react-native-paper";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import type { RecurringOccurrence } from "./model";
import { RecurringActions, type RecurringSelection } from "./RecurringActions";
import { RecurringCard } from "./RecurringCard";
import { skipRecurring } from "./repository";
import { useRecurring } from "./useRecurring";

const types = ["expense", "income"] as const;

export function RecurringScreen({ planning = false, registerAdd }: { planning?: boolean; registerAdd?: (callback:(()=>void)|null)=>void } = {}) {
  const { colors } = useTheme<ExtendedMD3Theme>();
  const navigation = useNavigation();
  const workspace = useAppSelector(selectActiveWorkspace);
  const data = useRecurring(workspace?.id || "");
  const [type, setType] = React.useState<TransactionType>("expense");
  const [selection, setSelection] = React.useState<RecurringSelection | null>(null);
  const [creating, setCreating] = React.useState(false);
  React.useEffect(()=>{if(!registerAdd)return;registerAdd(()=>setCreating(true));return ()=>registerAdd(null);},[registerAdd]);
  const [skipping, setSkipping] = React.useState<string | null>(null);
  const { width } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = React.useState(0);
  const pageWidth = measuredWidth || width;
  const distance = useSharedValue(pageWidth);
  React.useLayoutEffect(() => { distance.value = pageWidth; }, [distance, pageWidth]);
  const motion = useTypeToggleMotion(type, setType);
  const swipe = useTypeTogglePan(motion, distance, !planning);
  const { progress } = motion;
  const pager = useAnimatedStyle(() => ({
    transform: [{ translateX: -distance.value * progress.value }],
  }));
  const pages = React.useMemo(() => {
    const sorted = [...data.templates].sort((a, b) => Number(a.paused) - Number(b.paused) || a.nextDate.localeCompare(b.nextDate));
    return { expense: sorted.filter(item => item.form.type === "expense"), income: sorted.filter(item => item.form.type === "income") };
  }, [data.templates]);
  const nextOccurrences = new Map<string, RecurringOccurrence>();
  for (const occurrence of data.actionable) {
    const current = nextOccurrences.get(occurrence.templateId);
    if (!current || occurrence.dueDate < current.dueDate) nextOccurrences.set(occurrence.templateId, occurrence);
  }

  return (
    <SettingsPage style={{ backgroundColor: colors.background }}>
      <SettingsHeader title="Recurring" compactTitle={planning} onBack={planning ? undefined : () => navigation.goBack()} rightAccessory={planning ? <SegmentedButtons density="small" value={type} onValueChange={value=>setType(value==="income"?"income":"expense")} buttons={[{value:"expense",label:"Expense"},{value:"income",label:"Income"}]}/> : undefined} />
      <GestureDetector gesture={swipe}>
        <View style={{ flex: 1, overflow: "hidden" }} onLayout={event => setMeasuredWidth(event.nativeEvent.layout.width)}>
          <Animated.View style={[{ flex: 1, flexDirection: "row", width: pageWidth * 2 }, pager]}>
            {types.map(page => {
              const templates = pages[page];
              const hidden = page !== type;
              return (
                <View key={page} style={{ width: pageWidth }} accessibilityElementsHidden={hidden}
                  importantForAccessibility={hidden ? "no-hide-descendants" : "auto"}>
                  <Text accessibilityRole="header" style={{ marginHorizontal: 24, marginBottom: 8, color: colors.onSurfaceVariant, fontWeight: "700", fontSize: 14 }}>
                    {page === "income" ? "Recurring income" : "Recurring expenses"}
                  </Text>
                  <FlatList data={templates} keyExtractor={item => item.id} style={{ flex: 1 }}
                    contentContainerStyle={{ flexGrow: 1, justifyContent: templates.length ? undefined : "center", paddingHorizontal: 20, paddingBottom: planning ? 84 : 8, gap: 12 }}
                    ListHeaderComponent={data.error ? <View style={{ gap: 8 }}>
                      <Text style={{ color: colors.error }}>{data.error}</Text><Button onPress={data.refresh}>Retry</Button>
                    </View> : null}
                    ListEmptyComponent={data.loading ? <ActivityIndicator accessibilityLabel="Loading recurring schedules" /> : !data.error ? (
                      <View style={{ alignItems: "center", gap: 12, padding: 20 }}>
                        <Icon name={page === "income" ? "trending-up" : "calendar-refresh-outline"} size={42} color={colors.primary} />
                        <Text style={{ color: colors.onSurface, fontSize: 20, fontWeight: "800" }}>
                          {page === "income" ? "No recurring income" : "No recurring expenses"}
                        </Text>
                        <Text style={{ color: colors.onSurfaceVariant, textAlign: "center" }}>Set a schedule and record each payment when it happens.</Text>
                      </View>
                    ) : null}
                    renderItem={({ item, index }) => {
                      const occurrence = nextOccurrences.get(item.id);
                      return (
                        <View style={{ gap: 10 }}>
                          {item.paused && !templates[index - 1]?.paused ? <Text style={{ color: colors.onSurfaceVariant, fontWeight: "700", fontSize: 13, paddingTop: 8 }}>Paused</Text> : null}
                          <RecurringCard template={item} occurrence={occurrence} busy={skipping === item.id}
                            onPress={() => setSelection({ template: item, occurrence })}
                            onAdd={occurrence ? () => setSelection({ template: item, occurrence, quick: true }) : undefined}
                            onSkip={occurrence ? async () => {
                              setSkipping(item.id);
                              try { await skipRecurring(item.workspaceId, item.id, occurrence.dueDate); toast.success("Occurrence skipped"); }
                              catch (error) { toast.error(error instanceof Error ? error.message : String(error)); }
                              finally { setSkipping(null); }
                            } : undefined} />
                        </View>
                      );
                    }} />
                </View>
              );
            })}
          </Animated.View>
        </View>
      </GestureDetector>
      {!planning && <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
        <TypeToggle value={type} motion={motion} radius={24} trackBackgroundColor={colors.elevation.level1} />
      </View>}
      {!planning && <SettingsAddFab fullWidth label="Add recurring schedule" onPress={() => setCreating(true)} />}
      <TransactionModal isOpen={creating} onClose={() => setCreating(false)} createRecurring defaultType={type} />
      <RecurringActions selection={selection} onClose={() => setSelection(null)} occurrences={data.occurrences} />
    </SettingsPage>
  );
}
