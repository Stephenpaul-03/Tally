import { SettingsEntranceItem } from "@/components/animations/SettingsCardEntrance";
import { TypeToggle } from "@/components/TypeToggle";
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
import { FlatList, View } from "react-native";
import type { Gesture } from "react-native-gesture-handler";
import { ActivityIndicator, Button, useTheme } from "react-native-paper";
import type { RecurringOccurrence } from "./model";
import { RecurringActions, type RecurringSelection } from "./RecurringActions";
import { RecurringCard } from "./RecurringCard";
import { skipRecurring } from "./repository";
import { useRecurring } from "./useRecurring";

export function RecurringScreen({ planning = false, pagePan, registerAdd }: {
  planning?: boolean;
  pagePan?: ReturnType<typeof Gesture.Pan>;
  registerAdd?: (callback: (() => void) | null) => void;
} = {}) {
  const { colors } = useTheme<ExtendedMD3Theme>();
  const navigation = useNavigation();
  const workspace = useAppSelector(selectActiveWorkspace);
  const data = useRecurring(workspace?.id || "");
  const [type, setType] = React.useState<TransactionType>("expense");
  const [selection, setSelection] = React.useState<RecurringSelection | null>(null);
  const [creating, setCreating] = React.useState(false);
  React.useEffect(()=>{if(!registerAdd)return;registerAdd(()=>setCreating(true));return ()=>registerAdd(null);},[registerAdd]);
  const [skipping, setSkipping] = React.useState<string | null>(null);
  const templates = React.useMemo(() => data.templates
    .filter(item => item.form.type === type)
    .sort((a, b) => Number(a.paused) - Number(b.paused) || a.nextDate.localeCompare(b.nextDate)),
  [data.templates, type]);
  const nextOccurrences = new Map<string, RecurringOccurrence>();
  for (const occurrence of data.actionable) {
    const current = nextOccurrences.get(occurrence.templateId);
    if (!current || occurrence.dueDate < current.dueDate) nextOccurrences.set(occurrence.templateId, occurrence);
  }

  return (
    <SettingsPage planning={planning} style={{ backgroundColor: colors.background }}>
      <SettingsEntranceItem index={0}>
      <SettingsHeader title="Recurring" compactTitle={planning}
        onBack={planning ? undefined : () => navigation.goBack()}
        rightAccessory={<View style={{ width: 176 }}>
          <TypeToggle value={type} onChange={setType} mini radius={20} pagePan={pagePan}
            trackBackgroundColor={colors.elevation.level1} />
        </View>} />
      </SettingsEntranceItem>
      <FlatList key={type} data={templates} keyExtractor={item => item.id} style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: templates.length ? undefined : "center", paddingHorizontal: 20, paddingBottom: planning ? 84 : 8, gap: 12 }}
        ListHeaderComponent={data.error ? <View style={{ gap: 8 }}>
          <Text style={{ color: colors.error }}>{data.error}</Text><Button onPress={data.refresh}>Retry</Button>
        </View> : null}
        ListEmptyComponent={data.loading ? <ActivityIndicator accessibilityLabel="Loading recurring schedules" /> : !data.error ? (
          <SettingsEntranceItem index={1} style={{ alignItems: "center", gap: 12, padding: 20 }}>
            <Icon name={type === "income" ? "trending-up" : "calendar-refresh-outline"} size={42} color={colors.primary} />
            <Text style={{ color: colors.onSurface, fontSize: 20, fontWeight: "800" }}>
              {type === "income" ? "No recurring income" : "No recurring expenses"}
            </Text>
            <Text style={{ color: colors.onSurfaceVariant, textAlign: "center" }}>Set a schedule and Tally will add entries when they are due.</Text>
          </SettingsEntranceItem>
        ) : null}
        renderItem={({ item, index }) => {
          const occurrence = nextOccurrences.get(item.id);
          return (
            <SettingsEntranceItem index={index + 1} style={{ gap: 10 }}>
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
            </SettingsEntranceItem>
          );
        }} />
      {!planning && <SettingsAddFab fullWidth label="Add recurring schedule" onPress={() => setCreating(true)} />}
      <TransactionModal isOpen={creating} onClose={() => setCreating(false)} createRecurring defaultType={type} />
      <RecurringActions selection={selection} onClose={() => setSelection(null)} occurrences={data.occurrences} />
    </SettingsPage>
  );
}
