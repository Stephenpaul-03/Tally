import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Animated, { Easing, FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { AlertModal } from "@/components/alert/AlertModal";
import { toast } from "@/components/toast/ToastProvider";
import { clearBudgetsAsync, updateCategoryBudgetAsync, selectCategoryBudgets, selectOverallBudget } from "@/modules/Core/Slices/TransactionSlice";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import { settingsShape } from "@/theme/settingsShape";
import { typography } from "@/theme/typography";
import { SettingsEntranceItem } from "@/components/animations/SettingsCardEntrance";
import { SettingsPage } from "@/modules/Settings/Components/SettingsPage";
import { Disclosure, useMotionEnabled } from "@/components/animations/Motion";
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
import { BUDGET_STATUS_GROUPS, budgetStatus, type BudgetStatusGroupId } from "./status";

const budgetTransitionDuration = 420;
const budgetEasing = Easing.inOut(Easing.cubic);
const budgetCardLayout = LinearTransition.duration(budgetTransitionDuration).easing(budgetEasing);
const budgetEditorEnter = FadeIn.duration(budgetTransitionDuration).easing(budgetEasing);
const budgetMoveIn = FadeIn.duration(260).delay(100);
const budgetMoveOut = FadeOut.duration(200);
const budgetEditorExit = FadeOut.duration(budgetTransitionDuration).easing(budgetEasing);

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


export function BudgetScreen({ planning = false, month }: { planning?: boolean; month?: string } = {}) {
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
    useBudgetManagement(month);

  const [selectedCategoryName, setSelectedCategoryName] = React.useState<
    string | null
  >(null);
  const [expandedCategoryName, setExpandedCategoryName] = React.useState<string | null>(null);
  const [editorGroup, setEditorGroup] = React.useState<BudgetStatusGroupId | null>(null);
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
  const selectedCard = React.useRef<View>(null);
  const touchStart = React.useRef<{ x: number; y: number } | null>(null);
  const closeBudget = () => {
    Keyboard.dismiss();
    setExpandedCategoryName(null);
  };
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
  const nearlyEmptyFromPercent = workspaceDefaults.budgetNearlyEmptyFromPercent;
  const groupedCategoryEntries = React.useMemo(() => {
    const groups: Record<BudgetStatusGroupId, BudgetCategoryEntry[]> = {
      overbudget: [],
      empty: [],
      nearlyEmpty: [],
      safe: [],
      unbudgeted: [],
    };

    for (const category of sortedCategoryEntries) {
      groups[budgetStatus(category.budget, category.spent, nearlyEmptyFromPercent)].push(category);
    }

    return groups;
  }, [nearlyEmptyFromPercent, sortedCategoryEntries]);
  const visibleGroups = React.useMemo(
    () =>
      BUDGET_STATUS_GROUPS.filter(
        (group) => groupedCategoryEntries[group.id].length > 0,
      ),
    [groupedCategoryEntries],
  );
  const groupEntranceOffsets = React.useMemo(() => {
    let next = 0;
    return visibleGroups.map(group => {
      const offset = next;
      next += 1 + groupedCategoryEntries[group.id].length;
      return offset;
    });
  }, [groupedCategoryEntries, visibleGroups]);
  const handleOpenCategory = (category: BudgetCategoryEntry, group: BudgetStatusGroupId) => {
    if (planning && expandedCategoryName === category.name) {
      closeBudget();
      return;
    }
    setSelectedCategoryName(category.name);
    if (planning) {
      setExpandedCategoryName(category.name);
      setEditorGroup(group);
    }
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
    <SettingsPage planning={planning}
      onTouchStart={event => {
        const { pageX, pageY } = event.nativeEvent;
        touchStart.current = { x: pageX, y: pageY };
      }}
      onTouchEnd={event => {
        if (!planning || !expandedCategoryName || savingBudget || !touchStart.current) return;
        const { pageX, pageY } = event.nativeEvent;
        const start = touchStart.current;
        touchStart.current = null;
        if (Math.hypot(pageX - start.x, pageY - start.y) > 8) return;
        selectedCard.current?.measure((_x, _y, width, height, left, top) => {
          if (pageX >= left && pageX <= left + width && pageY >= top && pageY <= top + height) return;
          Keyboard.dismiss();
          setExpandedCategoryName(current => current === expandedCategoryName ? null : current);
        });
      }}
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
        keyboardShouldPersistTaps="always"
      >
        {visibleGroups.length > 0 ? (
          visibleGroups.map((group, groupIndex) => (
            <BudgetStatusSection
              key={group.id}
              collapsed={Boolean(collapsedSections[group.id])}
              color={group.color}
              entries={groupedCategoryEntries[group.id]}
              expanded
              selectedName={planning && editorGroup === group.id ? expandedCategoryName : null}
              planning={planning}
              editorName={selectedCategoryName}
              selectedCard={selectedCard}
              entranceIndex={groupEntranceOffsets[groupIndex]}
              editor={planning && currentCategory ? <InlineBudgetEditor category={currentCategory} amount={budgetDraft} onChange={setBudgetDraft}
                symbol={activeWorkspace?.currencySymbol || "₹"} busy={savingBudget}
                onCancel={closeBudget}
                onSave={async()=>{setSavingBudget(true);try { await dispatch(updateCategoryBudgetAsync({categoryName:currentCategory.name,amount:Number(budgetDraft)})).unwrap(); closeBudget(); } catch {toast.error("Could not save budget");} finally {setSavingBudget(false);} }} /> : null}
              icon={group.icon}
              onOpenCategory={category => handleOpenCategory(category, group.id)}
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
  selectedName, planning, editorName, editor, selectedCard,
  entranceIndex,
}: {
  planning: boolean;
  editorName: string | null;
  selectedName?: string | null; editor?: React.ReactNode;
  selectedCard: React.RefObject<View | null>;
  entranceIndex: number;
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
  const motion = useMotionEnabled();
  const layout = planning && motion ? budgetCardLayout : undefined;
  const pairs: BudgetCategoryEntry[][] = [];
  for (let index = 0; index < entries.length; index += 2) {
    pairs.push(entries.slice(index, index + 2));
  }
  const [gridWidth, setGridWidth] = React.useState(0);
  const columnWidth = gridWidth > 8 ? (gridWidth - 8) / 2 : "48%";
  const cards = <View style={budgetStyles.categoryList}>
    <View style={{ gap: 8 }} onLayout={event => setGridWidth(event.nativeEvent.layout.width)}>
      {pairs.map(([first, second]) => {
        const stack = first.name === selectedName || second?.name === selectedName;
        return (
          <Animated.View key={first.name} collapsable={false} layout={layout}
            style={{ gap: 8, flexDirection: stack ? second?.name === selectedName ? "column-reverse" : "column" : "row" }}>
            {(second ? [first, second] : [first]).map(category => {
              const selected = category.name === selectedName;
              return (
                <Animated.View key={category.name} layout={layout}
                  entering={layout && category.name === editorName ? budgetMoveIn : undefined}
                  exiting={layout && category.name === editorName ? budgetMoveOut : undefined}
                  style={[settingsShape(theme), {
                    overflow: "hidden",
                    width: stack ? "100%" : columnWidth,
                    zIndex: category.name === editorName ? 1 : 0,
                  }]}>
                  <SettingsEntranceItem index={entranceIndex + 1 + entries.findIndex(entry => entry.name === category.name)}
                    style={{ backgroundColor: theme.colors.surface }}>
                    <View ref={selected ? selectedCard : undefined} collapsable={false}>
                      <BudgetCategoryRow category={category} theme={theme} expanded={expanded}
                        onPress={() => onOpenCategory(category)} editorOpen={selected} />
                      {selected && <Animated.View
                        entering={motion ? budgetEditorEnter : undefined}
                        exiting={motion ? budgetEditorExit : undefined}>
                        {editor}
                      </Animated.View>}
                    </View>
                  </SettingsEntranceItem>
                </Animated.View>
              );
            })}
          </Animated.View>
        );
      })}
    </View>
  </View>;

  return (
    <Animated.View collapsable={false} layout={layout} style={budgetStyles.budgetSection}>
      <SettingsEntranceItem index={entranceIndex}>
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
      {planning ? !collapsed && cards : <Disclosure open={!collapsed}>{cards}</Disclosure>}
    </Animated.View>
  );
}

function BudgetCategoryRow({
  category,
  theme,
  onPress,
  expanded,
  editorOpen,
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
  editorOpen: boolean;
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
      accessibilityState={{ expanded: editorOpen }}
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

      {hasBudget && expanded ? (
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
  return <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 12 }}>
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
