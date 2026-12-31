import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Animated from "react-native-reanimated";
import { AlertModal } from "@/components/alert/AlertModal";
import { toast } from "@/components/toast/ToastProvider";
import { clearBudgetsAsync, updateCategoryBudgetAsync, selectCategoryBudgets, selectOverallBudget } from "@/modules/Core/Slices/TransactionSlice";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import { settingsShape } from "@/theme/settingsShape";
import { typography } from "@/theme/typography";
import { SettingsEntranceItem } from "@/components/animations/SettingsCardEntrance";
import { SettingsPage } from "@/modules/Settings/Components/SettingsPage";
import { Disclosure, motionLayout } from "@/components/animations/Motion";
import { CategoryIconBadge } from "@/components/CategoryIconBadge";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";

import { SortOptionSheet } from "@/components/SortOptionSheet";
import { SectionLabel } from "@/modules/Settings/Components/SectionLabel";
import { useAppDispatch, useAppSelector } from "@/hooks/Redux";
import { useWorkspaceDefaults } from "@/hooks/use-workspace-defaults";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { SettingsSearchHeader } from "@/modules/Settings/Components/SettingsSearchHeader";
import type { SettingsStackParamList } from "@/modules/Settings/Navigation";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React from "react";
import { Keyboard, Pressable, TextInput, View } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { BudgetDetailsSheet } from "./Components/BudgetDetailsSheet";
import { formatInr, useBudgetManagement } from "./Hooks";
import { budgetStyles } from "./Styles";

type BudgetSortField = "budget" | "spent" | "remaining" | "name" | "usage";
type BudgetSortDirection = "asc" | "desc";

const BUDGET_SORT_OPTIONS: {
  id: BudgetSortField;
  label: string;
  description: string;
  icon: string;
}[] = [
  {
    id: "budget",
    label: "Budget",
    description: "Sort by budget amount",
    icon: "cash-multiple",
  },
  {
    id: "spent",
    label: "Spent",
    description: "Sort by spending this month",
    icon: "chart-bar",
  },
  {
    id: "remaining",
    label: "Remaining",
    description: "Sort by remaining balance",
    icon: "progress-alert",
  },
  {
    id: "name",
    label: "Name",
    description: "Sort category names",
    icon: "sort-alphabetical-ascending",
  },
  {
    id: "usage",
    label: "Usage",
    description: "Sort by percent used",
    icon: "percent-outline",
  },
];

type BudgetCategoryEntry = ReturnType<
  typeof useBudgetManagement
>["categoryEntries"][number];
type BudgetStatusGroupId =
  | "overbudget"
  | "empty"
  | "nearlyEmpty"
  | "safe"
  | "unbudgeted";

const BUDGET_STATUS_GROUPS: {
  id: BudgetStatusGroupId;
  title: string;
  icon: string;
  color: string;
}[] = [
  {
    id: "safe",
    title: "Safe",
    icon: "shield-check-outline",
    color: "#2E7D32",
  },
  {
    id: "nearlyEmpty",
    title: "Nearly empty",
    icon: "progress-alert",
    color: "#C77700",
  },
  {
    id: "empty",
    title: "Budget used up",
    icon: "playlist-remove",
    color: "#5E6AD2",
  },
  {
    id: "overbudget",
    title: "Over budget",
    icon: "alert-circle-outline",
    color: "#B3261E",
  },
  {
    id: "unbudgeted",
    title: "No Budget set",
    icon: "shape-outline",
    color: "#5E6AD2",
  },
];


export function BudgetScreen({ planning = false }: { planning?: boolean } = {}) {
  const dispatch = useAppDispatch();
  const budgets = useAppSelector(selectCategoryBudgets);
  const overall = useAppSelector(selectOverallBudget);
  const hasBudgets = overall > 0 || Object.values(budgets).some(value => value > 0);
  const [clearOpen, setClearOpen] = React.useState(false);
  const [clearing, setClearing] = React.useState(false);
  const theme = useTheme<ExtendedMD3Theme>();
  const c = theme.colors;
  const navigation =
    useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();
  const activeWorkspace = useAppSelector(selectActiveWorkspace);
  const { getWorkspaceDefaults } = useWorkspaceDefaults();
  const { categoryEntries, saveCategory, clearCategory } =
    useBudgetManagement();

  const [selectedCategoryName, setSelectedCategoryName] = React.useState<
    string | null
  >(null);
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [budgetDraft, setBudgetDraft] = React.useState("");
  const [savingBudget, setSavingBudget] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [sortOpen, setSortOpen] = React.useState(false);
  const [sortField, setSortField] = React.useState<BudgetSortField>("budget");
  const [sortDirection, setSortDirection] =
    React.useState<BudgetSortDirection>("desc");
  const [collapsedSections, setCollapsedSections] = React.useState<
    Partial<Record<BudgetStatusGroupId, boolean>>
  >({});
  const normalizedQuery = query.trim().toLowerCase();

  const currentCategory = React.useMemo(
    () =>
      selectedCategoryName
        ? (categoryEntries.find(
            (category) => category.name === selectedCategoryName,
          ) ?? null)
        : null,
    [categoryEntries, selectedCategoryName],
  );
  const visibleCategoryEntries = normalizedQuery
    ? categoryEntries.filter((category) =>
        [
          category.name,
          category.icon,
          category.budget > 0 ? "budget allocated" : "no budget",
          category.spent > category.budget && category.budget > 0
            ? "over budget"
            : "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : categoryEntries;
  const sortedCategoryEntries = React.useMemo(
    () =>
      [...visibleCategoryEntries].sort((a, b) => {
        let result: number;
        if (sortField === "name") result = a.name.localeCompare(b.name);
        else {
          const aValue =
            sortField === "spent"
              ? a.spent
              : sortField === "remaining"
                ? a.budget > 0
                  ? a.budget - a.spent
                  : Number.MAX_SAFE_INTEGER
                : sortField === "usage"
                  ? a.budget > 0
                    ? a.spent / a.budget
                    : 0
                  : a.budget;
          const bValue =
            sortField === "spent"
              ? b.spent
              : sortField === "remaining"
                ? b.budget > 0
                  ? b.budget - b.spent
                  : Number.MAX_SAFE_INTEGER
                : sortField === "usage"
                  ? b.budget > 0
                    ? b.spent / b.budget
                    : 0
                  : b.budget;
          result = aValue - bValue;
        }
        return sortDirection === "asc" ? result : -result;
      }),
    [sortDirection, sortField, visibleCategoryEntries],
  );
  const workspaceDefaults = getWorkspaceDefaults(
    activeWorkspace?.id ?? "personal",
  );
  React.useEffect(() => {
    setSortField(workspaceDefaults.budgetSortField);
    setSortDirection(workspaceDefaults.budgetSortDirection);
  }, [
    workspaceDefaults.budgetSortDirection,
    workspaceDefaults.budgetSortField,
  ]);
  const safeBelowPercent = Math.max(
    0,
    Math.min(100, Math.round(workspaceDefaults.budgetSafeBelowPercent)),
  );
  const nearlyEmptyFromPercent = Math.max(
    0,
    Math.min(100, Math.round(workspaceDefaults.budgetNearlyEmptyFromPercent)),
  );
  const groupedCategoryEntries = React.useMemo(() => {
    const groups: Record<BudgetStatusGroupId, BudgetCategoryEntry[]> = {
      overbudget: [],
      empty: [],
      nearlyEmpty: [],
      safe: [],
      unbudgeted: [],
    };

    sortedCategoryEntries.forEach((category) => {
      const hasBudget = category.budget > 0;
      const percentUsed = hasBudget
        ? (category.spent / category.budget) * 100
        : 0;

      if (!hasBudget) {
        groups.unbudgeted.push(category);
      } else if (percentUsed > 100) {
        groups.overbudget.push(category);
      } else if (percentUsed >= 100) {
        groups.empty.push(category);
      } else if (percentUsed >= nearlyEmptyFromPercent) {
        groups.nearlyEmpty.push(category);
      } else if (percentUsed < safeBelowPercent) {
        groups.safe.push(category);
      } else {
        groups.safe.push(category);
      }
    });

    return groups;
  }, [nearlyEmptyFromPercent, safeBelowPercent, sortedCategoryEntries]);
  const visibleGroups = React.useMemo(
    () =>
      BUDGET_STATUS_GROUPS.filter(
        (group) => groupedCategoryEntries[group.id].length > 0,
      ),
    [groupedCategoryEntries],
  );
  const handleOpenCategory = (category: (typeof categoryEntries)[number]) => {
    setSelectedCategoryName(category.name);
    setBudgetDraft(String(category.budget || Math.round(category.last30DaysSpent / 500) * 500 || 0));
    setDetailsOpen(!planning);
  };
  const toggleSection = React.useCallback((groupId: BudgetStatusGroupId) => {
    setCollapsedSections((previous) => ({
      ...previous,
      [groupId]: !previous[groupId],
    }));
  }, []);
  const sortAccessory = (
    <Pressable
      onPress={() => setSortOpen(true)}
      style={({ pressed }) => [
        budgetStyles.headerIconButton,
        {
          width: 44,
          height: 44,
          borderRadius: 99,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: tonalButtonSurface(theme),
          borderWidth: 0,
          borderColor: c.outlineVariant,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel="Sort budgets"
    >
      <MaterialCommunityIcons
        name="sort"
        size={21}
        color={c.onSurfaceVariant}
      />
    </Pressable>
  );

  return (
    <SettingsPage
      style={[
        budgetStyles.safeArea,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <SettingsSearchHeader
        title="Budget" compactTitle={planning}
        onBack={planning ? undefined : () => navigation.goBack()}
        query={query}
        onQueryChange={setQuery}
        searchOpen={searchOpen}
        onSearchOpenChange={setSearchOpen}
        rightAccessoryBeforeSearch={<View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Clear all budgets" disabled={!hasBudgets || clearing}
            onPress={() => setClearOpen(true)} style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: tonalButtonSurface(theme), opacity: hasBudgets ? 1 : 0.35 }}>
            <MaterialCommunityIcons name="broom" size={21} color={c.error} />
          </Pressable>{sortAccessory}</View>}
      />
      <KeyboardAwareScrollView bottomOffset={16}
        style={{ flex: 1 }}
        contentContainerStyle={budgetStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {visibleGroups.length > 0 ? (
          visibleGroups.map((group) => (
            <BudgetStatusSection
              key={group.id}
              collapsed={Boolean(collapsedSections[group.id])}
              color={group.color}
              entries={groupedCategoryEntries[group.id]}
              expanded
              selectedName={planning ? selectedCategoryName : null}
              editor={planning && currentCategory ? <InlineBudgetEditor category={currentCategory} amount={budgetDraft} onChange={setBudgetDraft}
                symbol={activeWorkspace?.currencySymbol || "₹"} busy={savingBudget}
                onCancel={()=>{Keyboard.dismiss();setSelectedCategoryName(null);}}
                onSave={async()=>{setSavingBudget(true);try { await dispatch(updateCategoryBudgetAsync({categoryName:currentCategory.name,amount:Number(budgetDraft)})).unwrap(); Keyboard.dismiss();setSelectedCategoryName(null); } catch {toast.error("Could not save budget");} finally {setSavingBudget(false);} }} /> : null}
              icon={group.icon}
              onOpenCategory={handleOpenCategory}
              onToggle={() => toggleSection(group.id)}
              theme={theme}
              title={group.title}
            />
          ))
        ) : (
          <>
            <SectionLabel label="Expense categories" />
            <View
              style={[
                budgetStyles.emptyState,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outlineVariant,
                },
              ]}
            >
              <Text
                style={[
                  budgetStyles.emptyStateText,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                {normalizedQuery
                  ? "No budget categories match your search."
                  : "No category budgets yet."}
              </Text>
            </View>
          </>
        )}
      </KeyboardAwareScrollView>

      <AlertModal isOpen={clearOpen} title="Clear all budgets?" message="Remove every budget in this workspace. Categories and transactions will stay as they are."
        confirmLabel={clearing ? "Clearing…" : "Clear budgets"} destructive confirmDisabled={clearing}
        onCancel={() => { if (!clearing) setClearOpen(false); }} onConfirm={async () => {
          setClearing(true);
          try { await dispatch(clearBudgetsAsync()).unwrap(); setClearOpen(false); toast.success("All budgets cleared"); }
          catch (error) { toast.error(`Could not clear budgets: ${error instanceof Error ? error.message : String(error)}`); return false; }
          finally { setClearing(false); }
        }} />
      {currentCategory && !planning ? (
        <BudgetDetailsSheet
          visible={detailsOpen}
          onDismiss={() => setDetailsOpen(false)}
          name={currentCategory.name}
          icon={currentCategory.icon}
          color={currentCategory.color}
          budget={currentCategory.budget}
          last30DaysSpent={currentCategory.last30DaysSpent}
          onRemoveBudget={async () => {
            await clearCategory(currentCategory.name);
            setDetailsOpen(false);
          }}
          onSaveBudget={async (value) => {
            await saveCategory(currentCategory.name, value);
            setDetailsOpen(false);
          }}
        />
      ) : null}
      <SortOptionSheet
        visible={sortOpen}
        onDismiss={() => setSortOpen(false)}
        title="Sort budgets"
        subtitle="Choose how category budgets are ordered."
        options={BUDGET_SORT_OPTIONS}
        value={sortField}
        direction={sortDirection}
        resetDirection="desc"
        onChange={(value) => setSortField(value as BudgetSortField)}
        onDirectionChange={(direction) => setSortDirection(direction)}
      />
    </SettingsPage>
  );
}

function BudgetStatusSection({
  collapsed,
  color,
  entries,
  expanded,
  icon,
  onOpenCategory,
  onToggle,
  theme,
  title,
  selectedName, editor,
}: {
  selectedName?: string | null; editor?: React.ReactNode;
  collapsed: boolean;
  color: string;
  entries: BudgetCategoryEntry[];
  expanded: boolean;
  icon: string;
  onOpenCategory: (category: BudgetCategoryEntry) => void;
  onToggle: () => void;
  theme: ExtendedMD3Theme;
  title: string;
}) {
  const rows = React.useMemo(() => {
    const result: BudgetCategoryEntry[][] = [];
    let pair: BudgetCategoryEntry[] = [];
    for (const entry of entries) {
      if (entry.name === selectedName) {
        if (pair.length) result.push(pair);
        pair = [];
        result.push([entry]);
      } else {
        pair.push(entry);
        if (pair.length === 2) { result.push(pair); pair = []; }
      }
    }
    if (pair.length) result.push(pair);
    return result;
  }, [entries, selectedName]);

  return (
    <View style={budgetStyles.budgetSection}>
      <SettingsEntranceItem>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${collapsed ? "Expand" : "Collapse"} ${title}`}
        onPress={onToggle}
        style={({ pressed }) => [
          budgetStyles.budgetSectionHeader,
          { opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <View
          style={[
            budgetStyles.budgetSectionIcon,
            {
              backgroundColor: "transparent",
              borderColor: "transparent",
              borderWidth: 0,
            },
          ]}
        >
          <MaterialCommunityIcons
            name={icon as any}
            size={15}
            color={
              color
            }
          />
        </View>
        <Text
          style={[
            budgetStyles.budgetSectionTitle,
            {
              color: theme.colors.onSurface,
            },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            budgetStyles.budgetSectionCount,
            { color: theme.colors.onSurfaceVariant },
          ]}
        >
          {entries.length}
        </Text>
        <MaterialCommunityIcons
          name={collapsed ? "chevron-down" : "chevron-up"}
          size={18}
          color={theme.colors.onSurfaceVariant}
        />
      </Pressable>
      </SettingsEntranceItem>
      <Disclosure open={!collapsed}>
        <View style={budgetStyles.categoryList}>
          {rows.map((row) => row[0].name === selectedName ? <Animated.View key={row[0].name} layout={motionLayout}>{editor}</Animated.View> : (
            <Animated.View key={row[0].name} layout={motionLayout} style={budgetStyles.categoryGridRow}>
              {row.map((category) => (
                <SettingsEntranceItem key={category.name} style={budgetStyles.categoryGridItem}>
                  <BudgetCategoryRow
                    category={category}
                    theme={theme}
                    onPress={() => onOpenCategory(category)}
                    expanded={expanded}
                  />
                </SettingsEntranceItem>
              ))}
              {row.length === 1 ? (
                <View style={budgetStyles.categoryGridItem} />
              ) : null}
            </Animated.View>
          ))}
        </View>
      </Disclosure>
    </View>
  );
}

function BudgetCategoryRow({
  category,
  theme,
  onPress,
  expanded,
}: {
  category: {
    name: string;
    budget: number;
    spent: number;
    last30DaysSpent: number;
    icon: string;
    color: string;
  };
  theme: ExtendedMD3Theme;
  onPress: () => void;
  expanded: boolean;
}) {
  const hasBudget = category.budget > 0;
  const rawPercent = hasBudget
    ? Math.round((category.spent / category.budget) * 100)
    : 0;
  const progress = hasBudget
    ? Math.min(1, category.spent / category.budget)
    : 0;
  const overBy = Math.max(0, category.spent - category.budget);
  const isOverBudget = hasBudget && overBy > 0;
  const statusColor = isOverBudget ? theme.colors.error : category.color;
  const subtitle = `${formatInr(category.spent)} / ${formatInr(category.budget)}`;

  return (
    <Pressable
      accessibilityLabel={`${category.name} budget ${formatInr(
        category.budget,
      )}${hasBudget ? `, ${Math.max(0, rawPercent)}% used` : ""}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        budgetStyles.accountLikeTile,
        settingsShape(theme),
        !expanded && budgetStyles.accountLikeTileCompact,
        {
          backgroundColor: theme.colors.surface,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <View style={budgetStyles.accountLikeTopRow}>
        <View style={budgetStyles.accountLikeLeading}>
          {(
            <CategoryIconBadge
              icon={category.icon as any}
              color={category.color}
              categoryName={category.name}
              style={{ width: 24 }}
            />
          )}
          <View style={budgetStyles.accountLikeText}>
            <Text
              style={[
                budgetStyles.accountLikeTitle,
                typography.bodyBold,
                {
                  color: theme.colors.onSurface,
                  fontSize: 14,
                },
              ]}
              numberOfLines={1}
            >
              {category.name}
            </Text>
            {expanded && hasBudget ? (
              <Text
                style={[
                  budgetStyles.accountLikeSubtitle,
                  {
                    color: isOverBudget
                      ? theme.colors.error
                      : theme.colors.onSurfaceVariant,
                  },
                ]}
                numberOfLines={1}
              >
                {isOverBudget
                  ? `${subtitle} • ${formatInr(overBy)} over`
                  : subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        <MaterialCommunityIcons
          name="chevron-right"
          size={15}
          color={theme.colors.onSurfaceVariant}
          style={{ opacity: 0.4 }}
        />
      </View>

      {hasBudget ? (
        <Disclosure open={expanded}>
          <View style={{ gap: 8 }}>
            <View
              style={[
                budgetStyles.accountLikeProgressTrack,
                { backgroundColor: theme.colors.elevation.level3 },
              ]}
            >
              {progress > 0 ? (
                <View
                  style={[
                    budgetStyles.accountLikeProgressFill,
                    {
                      width: `${Math.max(progress * 100, 4)}%`,
                      backgroundColor: statusColor,
                    },
                  ]}
                />
              ) : null}
            </View>

            <View style={budgetStyles.accountLikeBottomRow}>
              <Text
                style={[
                  budgetStyles.accountLikeMeta,
                  {
                    color: isOverBudget
                      ? theme.colors.error
                      : theme.colors.onSurfaceVariant,
                  },
                ]}
              >
                {`${Math.max(0, rawPercent)}% used`}
              </Text>
            </View>
          </View>
        </Disclosure>
      ) : null}
    </Pressable>
  );
}

function InlineBudgetEditor({category,amount,onChange,symbol,busy,onCancel,onSave}: {
  category: BudgetCategoryEntry; amount:string; onChange:(value:string)=>void; symbol:string; busy:boolean; onCancel:()=>void; onSave:()=>void;
}) {
  const {colors:c}=useTheme<ExtendedMD3Theme>();
  const valid=amount.trim()!=="" && Number.isFinite(Number(amount)) && Number(amount)>=0 && Number(amount)<1e15;
  const adjust=(delta:number)=>onChange(String(Math.max(0,Math.min(1e15-1,(Number(amount)||0)+delta))));
  const action=(icon:"minus"|"plus",delta:number)=><Pressable accessibilityRole="button" accessibilityLabel={delta<0?"Decrease budget by 1000":"Increase budget by 1000"} disabled={busy} onPress={()=>adjust(delta)}
    style={{height:48,width:48,borderRadius:24,backgroundColor:c.surfaceVariant,alignItems:"center",justifyContent:"center"}}><MaterialCommunityIcons name={icon} size={24} color={c.onSurface}/></Pressable>;
  return <View style={{minHeight:220,backgroundColor:c.surface,borderRadius:28,padding:16,gap:12}}>
    <View style={{flexDirection:"row",alignItems:"center",gap:8}}>
      <CategoryIconBadge categoryName={category.name} icon={category.icon as any} color={category.color}/>
      <Text style={{flex:1,color:c.onSurface,fontSize:18,fontWeight:"800"}}>{category.name}</Text>
      <Pressable onPress={onCancel} disabled={busy} accessibilityRole="button" accessibilityLabel="Cancel budget edit"><MaterialCommunityIcons name="close" size={24} color={c.onSurfaceVariant}/></Pressable>
    </View>
    <Text style={{color:c.onSurfaceVariant}}>Monthly budget · {symbol}{category.spent.toLocaleString()} spent</Text>
    <View style={{flexDirection:"row",alignItems:"center",gap:8}}>
      {action("minus",-1000)}
      <View style={{flex:1,flexDirection:"row",justifyContent:"center",alignItems:"center"}}>
        <Text style={{color:c.onSurface,fontSize:24,fontWeight:"800"}}>{symbol}</Text>
        <TextInput value={amount} onChangeText={value=>onChange(value.replace(/[^0-9.]/g,""))} editable={!busy} keyboardType="decimal-pad" returnKeyType="done" accessibilityLabel="Monthly budget amount" onSubmitEditing={()=>Keyboard.dismiss()} selectTextOnFocus style={{flex:1,minWidth:0,textAlign:"center",color:c.onSurface,fontSize:26,fontFamily:"Figtree-800"}}/>
      </View>
      {action("plus",1000)}
    </View>
    <View style={{flexDirection:"row",gap:8,justifyContent:"flex-end"}}>
      <Button onPress={onCancel} disabled={busy}>Cancel</Button>
      <Button mode="contained" onPress={onSave} disabled={!valid||busy} loading={busy}>Save budget</Button>
    </View>
  </View>;
}
