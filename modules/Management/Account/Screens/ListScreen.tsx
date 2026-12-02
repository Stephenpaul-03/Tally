import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import { SettingsDetailContext } from "@/modules/Settings/Layouts/SettingsDetailContext";
import { ManagementEntranceItem, useManagementEntranceProgress } from "@/components/animations/ManagementEntranceItem";

import { SectionLabel } from "@/components/SectionLabel";
import { SortOptionSheet } from "@/components/SortOptionSheet";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { useAccountManagement } from "@/hooks/use-account-manangement";
import { useWorkspaceDefaults } from "@/hooks/use-workspace-defaults";
import { useAppDispatch, useAppSelector } from "@/hooks/Redux";
import { SQLiteFinanceRepository } from "@/modules/Core/Repository/SQLiteRepo";
import { deleteAccountsAsync } from "@/modules/Core/Slices/TransactionSlice";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { CategoryTile } from "@/modules/Management/Category/Components/CategoryTile";
import { ManagementBulkDeleteModal } from "@/modules/Management/Components/ManagementBulkDeleteModal";
import { ManagementSelectionFooter } from "@/modules/Management/Components/ManagementSelectionFooter";
import { SettingsHeader } from "@/modules/Settings/Components/SettingsHeader";
import { typography } from "@/theme/typography";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Keyboard, Pressable, useWindowDimensions, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import type { MD3Theme } from "react-native-paper";
import { Text, TouchableRipple } from "react-native-paper";
import { AccountModalHeader } from "../Components/ModalHeader";
import { PROTECTED_ACCOUNTS } from "../Constants";

interface AccountListContentProps {
  management: ReturnType<typeof useAccountManagement>;
  selectedAccount?: string;
  selectedAccounts?: string[];
  onSelectAccount?: (account: string) => void;
  showBack?: boolean;
  hideCloseButton?: boolean;
  listHeight: number;
  onBack: () => void;
  onClose: () => void;
  theme: MD3Theme;
  useSettingsHeader: boolean;
}

type AccountSortField = "name" | "usage";
type AccountSortDirection = "asc" | "desc";

const ACCOUNT_SORT_OPTIONS: {
  id: AccountSortField;
  label: string;
  description: string;
  icon: string;
}[] = [
  {
    id: "name",
    label: "Name",
    description: "Sort account names",
    icon: "sort-alphabetical-ascending",
  },
  {
    id: "usage",
    label: "Usage",
    description: "Sort by transaction count",
    icon: "chart-bar",
  },
];

const loadAccountUsage = (workspaceId: string) => new SQLiteFinanceRepository(workspaceId).getAccountUsage();

function AccountListContent({
  management,
  selectedAccount,
  selectedAccounts,
  onSelectAccount,
  showBack = false,
  hideCloseButton = false,
  listHeight,
  onBack,
  onClose,
  theme,
  useSettingsHeader,
}: AccountListContentProps) {
  const embedded = React.useContext(SettingsDetailContext);
  const { getWorkspaceDefaults } = useWorkspaceDefaults();
  const activeWorkspace = useAppSelector(selectActiveWorkspace);
  const dispatch = useAppDispatch();
  const c = theme.colors;
  const accounts = management.activeAccounts;
  const isPickerMode = Boolean(onSelectAccount);
  const tablet = useTabletLayout();
  const { width } = useWindowDimensions();

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const selecting = selection.length > 0;
  React.useEffect(() => {
    setSelection([]);
    setBulkDeleteOpen(false);
  }, [activeWorkspace?.id]);
  const toggleSelection = (name: string) => {
    setSelection(previous => previous.includes(name) ? previous.filter(item => item !== name) : [...previous, name]);
  };
  const workspaceDefaults = getWorkspaceDefaults(activeWorkspace?.id ?? "personal");
  const [sortField, setSortField] = useState<AccountSortField>(
    workspaceDefaults.accountSortField,
  );
  const [sortDirection, setSortDirection] = useState<AccountSortDirection>(
    workspaceDefaults.accountSortDirection,
  );
  React.useEffect(() => {
    setSortField(workspaceDefaults.accountSortField);
    setSortDirection(workspaceDefaults.accountSortDirection);
  }, [workspaceDefaults.accountSortDirection, workspaceDefaults.accountSortField]);
  const normalizedQuery = query.trim().toLowerCase();
  const visibleAccounts = useMemo(() => {
    const filtered = normalizedQuery
      ? accounts.filter((name) =>
          [
            name,
            management.getAccountIcon(name),
            `${management.accountStats[name]?.count ?? 0} transactions`,
            PROTECTED_ACCOUNTS.has(name) ? "default" : "",
          ]
            .join(" ")
            .toLowerCase()
            .includes(normalizedQuery),
        )
      : accounts;

    return [...filtered].sort((a, b) => {
      const result =
        sortField === "name"
          ? a.localeCompare(b)
          : (management.accountStats[a]?.count ?? 0) -
            (management.accountStats[b]?.count ?? 0);
      return sortDirection === "asc" ? result : -result;
    });
  }, [accounts, management, normalizedQuery, sortDirection, sortField]);

  const entranceProgress = useManagementEntranceProgress();

  const rows = Array.from(
    { length: Math.ceil(visibleAccounts.length / 2) },
    (_, i) => visibleAccounts.slice(i * 2, i * 2 + 2),
  );
  const accountHasActivity = useMemo(
    () =>
      Object.values(management.accountStats).some((stats) => stats.count > 0),
    [management.accountStats],
  );
  const headerSearchWidth = Math.min(240, Math.max(150, width - 190));

  const sortAccessory = !isPickerMode ? (
    <TouchableRipple
      onPress={() => setSortOpen(true)}
      borderless
      style={{
        width: 44,
        height: 44,
        borderRadius: 99,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: tonalButtonSurface(theme),
        borderWidth: 0,
        borderColor: c.outlineVariant,
      }}
      accessibilityLabel="Sort accounts"
    >
      <MaterialCommunityIcons
        name="sort"
        size={21}
        color={c.onSurfaceVariant}
      />
    </TouchableRipple>
  ) : undefined;

  return (
    <View
      style={
        isPickerMode
          ? { height: (tablet ? Math.max(80, rows.length * 72 + 8) : listHeight) + 116, flexShrink: 0 }
          : { flex: 1 }
      }
    >
      {useSettingsHeader ? (
        <SettingsHeader
          title="Accounts"
          onBack={onBack}
          query={query}
          onQueryChange={setQuery}
          searchOpen={searchOpen}
          onSearchOpenChange={setSearchOpen}
          searchPlaceholder="Search accounts"
          rightAccessoryBeforeSearch={sortAccessory}
          modal={isPickerMode}
        />
      ) : (
        <AccountModalHeader
          title="Accounts"
          subtitle={`${management.counts.accounts} available`}
          iconName="wallet-outline"
          showBack={showBack}
          rightAccessory={
            <View style={{ flexDirection: "row", gap: 8 }}>
              <UniversalSearchBar
                bg={c.elevation.level1}
                value={query}
                onChangeText={setQuery}
                placeholder="Search accounts"
                autoFocus={searchOpen}
                containerStyle={{
                  height: 36,
                  borderRadius: 10,
                }}
                animation={{
                  expanded: searchOpen,
                  onExpandedChange: (expanded) => {
                    setSearchOpen(expanded);
                    if (!expanded) setQuery("");
                  },
                  mode: "right",
                  collapsedWidth: 36,
                  expandedWidth: headerSearchWidth,
                  duration: 240,
                  clearOnCollapse: true,
                }}
              />
              {!isPickerMode ? (
                <TouchableRipple
                  onPress={() => setSortOpen(true)}
                  borderless
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: c.elevation.level1,
                    borderWidth: 0.5,
                    borderColor: c.outlineVariant,
                  }}
                  accessibilityLabel="Sort accounts"
                >
                  <MaterialCommunityIcons
                    name="sort"
                    size={18}
                    color={c.onSurfaceVariant}
                  />
                </TouchableRipple>
              ) : null}
            </View>
          }
          onBack={onBack}
          onClose={onClose}
          hideCloseButton={hideCloseButton}
          theme={theme}
        />
      )}

      <SectionLabel label={"Payment Accounts"} />

      <View style={{ flex: 1, marginHorizontal: 20 }}>
        <KeyboardAwareScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
        >
          {rows.length === 0 ? (
            <View
              style={{
                borderRadius: 16,
                padding: 24,
                alignItems: "center",
                gap: 10,
                backgroundColor: c.elevation.level1,
                borderWidth: 0.5,
                borderColor: c.outlineVariant,
              }}
            >
              <MaterialCommunityIcons
                name="magnify-close"
                size={24}
                color={c.onSurfaceVariant}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "500",
                  color: c.onSurfaceVariant,
                }}
              >
                No matching accounts
              </Text>
            </View>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "space-between" }}>
              {visibleAccounts.map((name, index) => {
                const canSelect = !isPickerMode && !PROTECTED_ACCOUNTS.has(name);
                return (
                <ManagementEntranceItem key={name} progress={entranceProgress} index={index}
                  animateLayout={false} style={{ flexBasis: "48.5%", flexGrow: 1, maxWidth: "49%" }}>
                      <CategoryTile entityKind="account"
                        name={name}
                        icon={management.getAccountIcon(name)}
                        color={management.getAccountColor(name)}
                        transactionCount={
                          management.accountStats[name]?.count ?? 0
                        }
                        showTransactionLabel={accountHasActivity}

                        isSelected={isPickerMode ? (selectedAccounts?.includes(name) ?? selectedAccount === name) : selection.includes(name)}
                        multiSelect={Boolean(selectedAccounts) || (selecting && canSelect)}
                        pickerMode={isPickerMode}
                        outlined={!isPickerMode}
                        compactIcon={!isPickerMode}
                        disabled={selecting && !canSelect}
                        onLongPress={canSelect ? () => {
                          Keyboard.dismiss();
                          toggleSelection(name);
                        } : undefined}
                        onPress={() => {
                          if (onSelectAccount) {
                            onSelectAccount(name);
                            if (!selectedAccounts) onClose();
                            return;
                          }
                          if (selecting) toggleSelection(name);
                          else management.handleEditAccount(name);
                        }}
                        theme={theme}
                      />
                </ManagementEntranceItem>
                );
              })}
            </View>
          )}
        </KeyboardAwareScrollView>
      </View>

      {!isPickerMode && (
        <ManagementSelectionFooter count={selection.length} embedded={embedded}
          onCancel={() => setSelection([])} onDelete={() => setBulkDeleteOpen(true)}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add new account"
            onPress={management.handleAddNewAccount}
            disabled={management.iconOptions.length === 0}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              paddingVertical: 14,
              paddingHorizontal: 20,
              borderRadius: embedded ? 28 : 14,
              ...(embedded ? { marginLeft: "auto" } : {}),
              backgroundColor: c.primary,
              opacity: pressed
                ? 0.75
                : management.iconOptions.length === 0
                  ? 0.4
                  : 1,
            })}
          >
            <MaterialCommunityIcons name="plus" size={20} color={c.onPrimary} />
            <Text
              style={{
                ...typography.editorial.sectionLabel,
                fontSize: 14,
                color: c.onPrimary,
              }}
            >
              Add new account
            </Text>
          </Pressable>
        </ManagementSelectionFooter>
      )}
      {!isPickerMode ? <ManagementBulkDeleteModal
        entity="account"
        visible={bulkDeleteOpen}
        selected={selection}
        onDismiss={() => setBulkDeleteOpen(false)}
        onDeleted={() => setSelection([])}
        getIcon={management.getAccountIcon}
        getColor={management.getAccountColor}
        loadUsage={loadAccountUsage}
        deleteSelection={(workspaceId, names, destination) => dispatch(deleteAccountsAsync({ workspaceId, names, destination })).unwrap()}
      /> : null}
      <SortOptionSheet
        visible={sortOpen}
        onDismiss={() => setSortOpen(false)}
        title="Sort accounts"
        subtitle="Choose how the account grid is ordered."
        options={ACCOUNT_SORT_OPTIONS}
        value={sortField}
        direction={sortDirection}
        resetDirection="asc"
        onChange={(value) => setSortField(value as AccountSortField)}
        onDirectionChange={(direction) => setSortDirection(direction)}
      />
    </View>
  );
}

type AccountListScreenProps = Omit<
  AccountListContentProps,
  "useSettingsHeader" | "showBack" | "hideCloseButton"
>;

type AccountListModalProps = Omit<AccountListContentProps, "useSettingsHeader">;

export function AccountListScreen(props: AccountListScreenProps) {
  return <AccountListContent {...props} useSettingsHeader />;
}

export function AccountListModal(props: AccountListModalProps) {
  return (
    <AccountListContent
      {...props}
      useSettingsHeader={Boolean(props.onSelectAccount)}
    />
  );
}
