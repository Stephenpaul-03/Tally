import AsyncStorage from "@react-native-async-storage/async-storage";
import { ONBOARDING_DRAFT_KEY } from "@/modules/Onboarding/storage";
import { ActionRow } from "@/components/ActionRow";
import { AlertModal } from "@/components/alert/AlertModal";
import { SheetCard } from "@/components/SheetCard";
import { toast } from "@/components/toast/ToastProvider";
import { useAppDispatch } from "@/hooks/Redux";
import { useBiomettricLock } from "@/hooks/use-biometric-lock";
import { useWorkspaceDefaults } from "@/hooks/use-workspace-defaults";
import {
  clearAllTransactionsAsync,
  resetWorkspaceDataAsync,
} from "@/modules/Core/Slices/TransactionSlice";
import { fetchWorkspaces } from "@/modules/Core/Slices/WorkspaceSlice";
import { CommonActions, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SettingsSearchHighlight } from "../Components/SettingsSearchHighlight";
import { useTheme } from "react-native-paper";
import { SettingsPage } from "../Components/SettingsPage";
import { SectionLabel } from "../Components/SectionLabel";
import { SettingsSearchHeader } from "../Components/SettingsSearchHeader";
import { BackupExportModal } from "../Modals/ExportModal";
import { BackupImportModal } from "../Modals/ImportModal";
import type { SettingsStackParamList } from "../Navigation";
import { SettingsStyles } from "../Styles";

export function DataScreen() {
  const scrollRef = React.useRef<ScrollView>(null);
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const navigation =
    useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();
  const { enabled: biometricEnabled, unlock } = useBiomettricLock();
  const { clearWorkspaceDefaults } = useWorkspaceDefaults();
  const [query, setQuery] = React.useState("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [backupExportOpen, setBackupExportOpen] = React.useState(false);
  const [backupImportOpen, setBackupImportOpen] = React.useState(false);
  const [dangerAction, setDangerAction] = React.useState<string | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const normalizedQuery = query.trim().toLowerCase();
  const openBackupExportModal = React.useCallback(() => {
    setBackupExportOpen(true);
  }, []);
  const openBackupImportModal = React.useCallback(() => {
    setBackupImportOpen(true);
  }, []);

  const runDangerAction = React.useCallback(async () => {
    if (isDeleting) return false;
    if (!dangerAction) return false;

    try {
      setIsDeleting(true);

      if (biometricEnabled) {
        const unlocked = await unlock();
        if (!unlocked) {
          toast.info("Biometric verification was canceled");
          return false;
        }
      }

      if (dangerAction === "clear-all") {
        await dispatch(clearAllTransactionsAsync()).unwrap();
        toast.success("All transactions cleared");
      } else if (dangerAction === "reset-app") {
        await dispatch(resetWorkspaceDataAsync()).unwrap();
        await dispatch(fetchWorkspaces()).unwrap();
        clearWorkspaceDefaults();
        const { updateGoals } = await import("@/modules/Goals/store");
        await updateGoals(() => []);
        await AsyncStorage.removeItem(ONBOARDING_DRAFT_KEY);
        toast.success("Tally reset");
        navigation.getParent()?.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: "OnboardingGate" }],
          }),
        );
      }

      setDangerAction(null);
      return true;
    } catch (e) {
      toast.error("Couldn't complete action");
      console.log("", e);
      return false;
    } finally {
      setIsDeleting(false);
    }
  }, [
    biometricEnabled,
    clearWorkspaceDefaults,
    dangerAction,
    dispatch,
    isDeleting,
    navigation,
    unlock,
  ]);

  const dataRows = React.useMemo(
    () => [
      {
        section: "Backup & Restore",
        icon: "cloud-upload-outline",
        label: "Create Backup",
        description: "Choose what to back up in one or separate files",
        onPress: openBackupExportModal,
        iconColor: theme.colors.primary,
      },
      {
        section: "Backup & Restore",
        icon: "cloud-download-outline",
        label: "Restore Backup",
        description: "Choose backup files and review them before restoring",
        onPress: openBackupImportModal,
        iconColor: theme.colors.secondary,
      },
      {
        section: "Danger Zone",
        icon: "trash-can-outline",
        label: "Delete All Transactions",
        description: "Permanently remove every transaction from this device",
        onPress: () => setDangerAction("clear-all"),
        destructive: true,
      },
      {
        section: "Danger Zone",
        icon: "restart",
        label: "Reset App",
        description:
          "Reset workspace data (including transactions) and return to onboarding",
        onPress: () => setDangerAction("reset-app"),
        destructive: true,
      },
    ],
    [
      openBackupExportModal,
      openBackupImportModal,
      theme,
    ],
  );
  const visibleRows = normalizedQuery
    ? dataRows.filter((row) =>
        [row.section, row.label, row.description]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : dataRows;
  const backupRows = visibleRows.filter(
    (row) => row.section === "Backup & Restore",
  );
  const dangerRows = visibleRows.filter((row) => row.section === "Danger Zone");

  return (
    <SettingsPage
      style={[
        SettingsStyles.safeArea,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <SettingsSearchHeader
        title="Data"
        onBack={() => navigation.goBack()}
        query={query}
        onQueryChange={setQuery}
        searchOpen={searchOpen}
        onSearchOpenChange={setSearchOpen}
      />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={SettingsStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {backupRows.length > 0 ? (
          <>
            <SectionLabel label="Backup & Restore" />
            <SheetCard theme={theme}>
              {backupRows.map((row) => (
                <SettingsSearchHighlight key={row.label} target={row.label} scrollRef={scrollRef}>
                <ActionRow
                  {...row}
                  theme={theme}
                  style={styles.dataRow}
                />
                </SettingsSearchHighlight>
              ))}
            </SheetCard>
          </>
        ) : null}

        {dangerRows.length > 0 ? (
          <>
            <SectionLabel label="Danger Zone" />
            <SheetCard
              theme={theme}
              style={{
                backgroundColor: `${theme.colors.error}12`,
                borderColor: `${theme.colors.error}88`,
              }}
            >
              {dangerRows.map((row, index) => (
                <SettingsSearchHighlight key={row.label} target={row.label} scrollRef={scrollRef}>
                <ActionRow
                  {...row}
                  theme={theme}
                  labelColor={theme.colors.onSurface}
                  descriptionColor={theme.colors.onSurfaceVariant}
                  style={[
                    styles.dataRow,
                    index < dangerRows.length - 1 && {
                      borderBottomColor: `${theme.colors.error}33`,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                    },
                  ]}
                />
                </SettingsSearchHighlight>
              ))}
            </SheetCard>
          </>
        ) : null}

        {normalizedQuery && visibleRows.length === 0 ? (
          <View>
            <SheetCard theme={theme}>
              <ActionRow
                icon="magnify-close"
                label="No data settings found"
                description="Try searching for backup, restore, or delete."
                onPress={() => setQuery("")}
                theme={theme}
                showChevron={false}
              />
            </SheetCard>
          </View>
        ) : null}
      </ScrollView>

      {dangerAction ? (
        <AlertModal
          isOpen={Boolean(dangerAction)}
          title={
            dangerAction === "reset-app"
              ? "Reset Tally?"
              : "Delete all transactions?"
          }
          message={
            dangerAction === "reset-app"
              ? "This resets workspace data and sends you back to onboarding."
              : "This action cannot be undone. Backup before continuing."
          }
          confirmLabel="Slide to delete"
          cancelLabel="Cancel"
          tertiaryLabel="Backup Data"
          onConfirm={runDangerAction}
          onCancel={() => setDangerAction(null)}
          onTertiary={() => {
            setDangerAction(null);
            openBackupExportModal();
          }}
          confirmDisabled={isDeleting}
          confirmMode="slide"
          destructive
          icon="delete-alert-outline"
        />
      ) : null}

      <BackupExportModal
        visible={backupExportOpen}
        onDismiss={() => setBackupExportOpen(false)}
      />

      <BackupImportModal
        visible={backupImportOpen}
        onDismiss={() => setBackupImportOpen(false)}
      />
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  dataRow: {
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
});
