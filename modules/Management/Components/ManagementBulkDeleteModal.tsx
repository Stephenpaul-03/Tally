import { SettingsStaggerScrollView } from "@/components/animations/SettingsCardEntrance";
import { CategoryIconBadge } from "@/components/CategoryIconBadge";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { toast } from "@/components/toast/ToastProvider";
import { useModalInsets } from "@/hooks/use-modal-insets";
import { getActiveWorkspaceId } from "@/modules/Core/Repository/Index";
import { SettingsHeader } from "@/modules/Settings/Components/SettingsHeader";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Pressable, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";

type Usage = { name: string; count: number; schedules?: number };
type Props = {
  entity: "account" | "category";
  visible: boolean;
  selected: string[];
  onDismiss: () => void;
  onDeleted: () => void;
  getIcon: (name: string) => string;
  getColor: (name: string) => string;
  loadUsage: (workspaceId: string) => Promise<Usage[]>;
  deleteSelection: (workspaceId: string, names: string[], destination?: string) => Promise<unknown>;
};

export function ManagementBulkDeleteModal({
  entity, visible, selected, onDismiss, onDeleted, getIcon, getColor, loadUsage, deleteSelection,
}: Props) {
  const theme = useTheme();
  const insets = useModalInsets();
  const [usage, setUsage] = React.useState<Usage[]>([]);
  const [workspaceId, setWorkspaceId] = React.useState("");
  const [destination, setDestination] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const plural = entity === "account" ? "accounts" : "categories";

  React.useEffect(() => {
    if (!visible) return;
    let active = true;
    const id = getActiveWorkspaceId();
    setWorkspaceId(id);
    setUsage([]);
    setDestination("");
    setError("");
    setLoading(true);
    void loadUsage(id).then(rows => { if (active) setUsage(rows); })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Couldn't load " + plural); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [visible, loadUsage, plural]);

  const entityLabel = selected.length === 1 ? entity : plural;
  const selectionAvailable = selected.every(name => usage.some(row => row.name === name));
  const used = usage.filter(row => selected.includes(row.name));
  const transactions = used.reduce((sum, row) => sum + row.count, 0);
  const schedules = used.reduce((sum, row) => sum + (row.schedules ?? 0), 0);
  const moveSummary = [
    transactions ? transactions + (transactions === 1 ? " transaction" : " transactions") + " (including any in Trash)" : "",
    schedules ? schedules + (schedules === 1 ? " recurring schedule" : " recurring schedules") : "",
  ].filter(Boolean).join(" and ");
  const remaining = usage.filter(row => !selected.includes(row.name));
  const requiresDestination = Boolean(transactions || schedules);
  const canDelete = !loading && !busy && selected.length > 0 && selectionAvailable
    && (entity !== "account" || remaining.length > 0)
    && (!requiresDestination || remaining.some(row => row.name === destination));

  const dismiss = () => { if (!busy) onDismiss(); };
  const confirm = async () => {
    if (!canDelete || getActiveWorkspaceId() !== workspaceId) return;
    setBusy(true);
    setError("");
    try {
      await deleteSelection(workspaceId, selected, requiresDestination ? destination : undefined);
      toast.success(selected.length + " " + entityLabel + " deleted");
      onDeleted();
      onDismiss();
    } catch (reason) {
      setError(typeof reason === "object" && reason && "message" in reason ? String(reason.message) : "Couldn't delete " + plural);
      try { setUsage(await loadUsage(workspaceId)); } catch { /* Keep the deletion error visible. */ }
    } finally {
      setBusy(false);
    }
  };

  const rowContent = (name: string, count?: number) => <>
    <CategoryIconBadge icon={getIcon(name) as React.ComponentProps<typeof CategoryIconBadge>["icon"]} color={getColor(name)} style={{ width: 24 }} />
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={{ fontWeight: "600" }}>{name}</Text>
      {count !== undefined ? <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 12 }}>{count} transaction{count === 1 ? "" : "s"}</Text> : null}
    </View>
  </>;

  return <AnimatedPaperModal visible={visible} onDismiss={dismiss} dismissable={!busy} presentation="sheet" includeBottomInset={false}
    contentContainerStyle={{ backgroundColor: theme.colors.background, maxHeight: "90%", borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: "hidden" }}>
    <SettingsHeader title="Confirm deletion" onBack={dismiss} modal />
    <SettingsStaggerScrollView contentContainerStyle={{ padding: 20, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: theme.colors.onSurfaceVariant }}>
        {selected.length} {entityLabel} will be deleted.
        {!loading && selectionAvailable && requiresDestination ? " " + moveSummary + " will be kept and moved." : ""}
      </Text>
      {error ? <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text> : null}
      {loading ? <Text>Loading {plural}…</Text> : null}
      {selected.map(name => <View key={name} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>{rowContent(name)}</View>)}
      {!loading && !remaining.length && (requiresDestination || entity === "account") ? (
        <Text style={{ color: theme.colors.error }}>Go back and keep a {entity}.</Text>
      ) : null}
      {requiresDestination && remaining.length ? <>
        <Text style={{ fontWeight: "600", marginTop: 12 }}>{schedules ? "Move transactions and schedules to" : "Move transactions to"}</Text>
        {remaining.map(row => <Pressable key={row.name} accessibilityRole="radio" accessibilityState={{ selected: destination === row.name }} onPress={() => setDestination(row.name)} style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 12, backgroundColor: theme.colors.surface, borderRadius: 16 }}>
          {rowContent(row.name)}
          <MaterialCommunityIcons name={destination === row.name ? "radiobox-marked" : "radiobox-blank"} size={22} color={theme.colors.primary} />
        </Pressable>)}
      </> : null}
    </SettingsStaggerScrollView>
    <View style={{ padding: 20, paddingBottom: Math.max(20, insets.bottom) }}>
      <Button mode="contained" buttonColor={theme.colors.error} loading={busy} disabled={!canDelete} onPress={confirm}>
        Delete {selected.length} {entityLabel}
      </Button>
    </View>
  </AnimatedPaperModal>;
}
