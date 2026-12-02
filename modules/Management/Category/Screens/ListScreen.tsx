import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { SettingsDetailContext, SettingsDetailWidthContext } from "@/modules/Settings/Layouts/SettingsDetailContext";
import { sortCategories } from "@/utils/category-order";
import { CategoryBulkDeleteModal } from "../Components/BulkDeleteModal";
import {
  ManagementEntranceItem,
  useManagementEntranceProgress,
} from "@/components/animations/ManagementEntranceItem";
import { SectionLabel } from "@/components/SectionLabel";
import { SortOptionSheet } from "@/components/SortOptionSheet";
import { TypeToggle } from "@/components/TypeToggle";
import { useTypeToggleMotion, useTypeTogglePan } from "@/components/useTypeToggleMotion";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { useWorkspaceDefaults } from "@/hooks/use-workspace-defaults";
import { getCategoryIconName } from "@/utils/Helpers";
import { selectCategoryIcons } from "@/modules/Core/Slices/TransactionSlice";
import { useAppSelector } from "@/hooks/Redux";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { useCategoryManagement } from "@/hooks/use-category-manamgement";
import { CategoryManagementStyles } from "../Styles";
import { SettingsHeader } from "@/modules/Settings/Components/SettingsHeader";
import { typography } from "@/theme/typography";
import type { TransactionType } from "@/utils/Types";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Keyboard, Pressable, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { GestureDetector } from "react-native-gesture-handler";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { ActivityIndicator, Text, TouchableRipple, type MD3Theme } from "react-native-paper";
import { useDebouncedCallback } from "use-debounce";
import { ManagementSelectionFooter } from "../../Components/ManagementSelectionFooter";
import { CategoryTile } from "../Components/CategoryTile";

type CategoryListHeaderOptions = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  accentColor?: string;
  iconName?: string;
  rightAccessory?: React.ReactNode;
  rightAccessoryBeforeSearch?: React.ReactNode;
  centerContent?: React.ReactNode;
  hideBack?: boolean;
  searchOpen?: boolean;
  query?: string;
  onQueryChange?: (value: string) => void;
  onSearchOpenChange?: (value: boolean) => void;
  searchPlaceholder?: string;
};

type ListScreenProps = {
  management: ReturnType<typeof useCategoryManagement>;
  listHeight: number;
  theme: MD3Theme;
  pickerMode?: boolean;
  useSettingsHeader?: boolean;
  selectedValue?: string;
  selectedValues?: string[];
  onSelectCategory?: (name: string) => void;
  renderHeader: (opts: CategoryListHeaderOptions) => React.ReactNode;
};

type CategorySortField = "name" | "usage";
type CategorySortDirection = "asc" | "desc";
type CategorySelection = { type: TransactionType; names: string[] };

const CATEGORY_SORT_OPTIONS: {
  id: CategorySortField;
  label: string;
  description: string;
  icon: string;
}[] = [
  {
    id: "name",
    label: "Name",
    description: "Sort category names",
    icon: "sort-alphabetical-ascending",
  },
  {
    id: "usage",
    label: "Usage",
    description: "Sort by transaction count",
    icon: "chart-bar",
  },
];

function CategoryListContent({
  management,
  listHeight,
  theme,
  pickerMode = false,
  useSettingsHeader = false,
  selectedValue,
  selectedValues,
  onSelectCategory,
  renderHeader,
}: ListScreenProps) {
  const tabletPicker = useTabletLayout() && pickerMode;
  const embedded = React.useContext(SettingsDetailContext);
  const detailWidth = React.useContext(SettingsDetailWidthContext);
  const { getWorkspaceDefaults } = useWorkspaceDefaults();
  const activeWorkspace = useAppSelector(selectActiveWorkspace);
  const categoryIcons = useAppSelector(selectCategoryIcons);
  const { incomeCategories: allIncome, expenseCategories: allExpenses, categoryStatsByType } = management;
  const c = theme.colors;
  const divider = c.outlineVariant;
  const { width, height } = useWindowDimensions();
  const tabletPortrait = embedded && height >= width;
  const [query, setQuery] = React.useState("");
  const [settledQuery, setSettledQuery] = React.useState("");
  const scheduleSearch = useDebouncedCallback(setSettledQuery, 200);
  React.useEffect(() => () => scheduleSearch.cancel(), [scheduleSearch]);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [sortOpen, setSortOpen] = React.useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false);
  const [selection, setSelection] = React.useState<CategorySelection | null>(null);
  const toggleSelection = (type: TransactionType, name: string) => {
    setSelection(previous => {
      if (!previous) return { type, names: [name] };
      if (previous.type !== type) return previous;
      const names = previous.names.includes(name)
        ? previous.names.filter(item => item !== name)
        : [...previous.names, name];
      return names.length ? { type, names } : null;
    });
  };
  React.useEffect(() => setSelection(null), [activeWorkspace?.id]);
  const workspaceDefaults = getWorkspaceDefaults(
    activeWorkspace?.id ?? "personal",
  );
  const [sortField, setSortField] = React.useState<CategorySortField>(
    workspaceDefaults.categorySortField,
  );
  const [sortDirection, setSortDirection] =
    React.useState<CategorySortDirection>(
      workspaceDefaults.categorySortDirection,
    );
  React.useEffect(() => {
    setSortField(workspaceDefaults.categorySortField);
    setSortDirection(workspaceDefaults.categorySortDirection);
  }, [
    workspaceDefaults.categorySortDirection,
    workspaceDefaults.categorySortField,
  ]);
  const [useIntroAnimation, setUseIntroAnimation] = React.useState(true);
  const [pageWidth, setPageWidth] = React.useState(0);
  const effectivePageWidth = pageWidth || (embedded ? detailWidth : null) || width;
  const inputQuery = query.trim().toLowerCase();
  const searching = !pickerMode && Boolean(inputQuery);
  const normalizedQuery = pickerMode ? inputQuery : inputQuery && settledQuery;
  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (pickerMode) return;

    const nextQuery = value.trim().toLowerCase();
    if (nextQuery) {
      scheduleSearch(nextQuery);
    } else {
      scheduleSearch.cancel();
      setSettledQuery("");
      setSelection(previous => previous?.type === management.selectedType ? previous : null);
    }
  };

  const count =
    management.selectedType === "income"
      ? management.counts.income
      : management.counts.expense;

  const buildPage = React.useCallback(
    (type: TransactionType) => {
      const rawCategories = type === "income" ? allIncome : allExpenses;
      const ordered = rawCategories.filter((name) =>
        normalizedQuery
          ? [
              name,
              type,
              getCategoryIconName(name, type, categoryIcons),
              `${categoryStatsByType[type][name]?.count ?? 0} transactions`,
            ]
              .join(" ")
              .toLowerCase()
              .includes(normalizedQuery)
          : true,
      );

      return sortCategories(
        ordered,
        (name) => name,
        (a, b) => {
          const result =
            sortField === "name"
              ? a.localeCompare(b)
              : (categoryStatsByType[type][a]?.count ?? 0) -
                (categoryStatsByType[type][b]?.count ?? 0);
          return sortDirection === "asc" ? result : -result;
        },
      );
    },
    [allIncome, allExpenses, categoryIcons, categoryStatsByType, normalizedQuery, sortDirection, sortField],
  );

  const expenseCategories = React.useMemo(
    () => buildPage("expense"),
    [buildPage],
  );
  const incomeCategories = React.useMemo(
    () => buildPage("income"),
    [buildPage],
  );
  const categoryHasActivity = React.useMemo(
    () =>
      Object.values(management.categoryStatsByType.income).some(
        (stats) => stats.count > 0,
      ) ||
      Object.values(management.categoryStatsByType.expense).some(
        (stats) => stats.count > 0,
      ),
    [management.categoryStatsByType],
  );

  const currentCategories = management.selectedType === "income" ? incomeCategories : expenseCategories;
  const categoryGroups = [
    { type: "expense" as const, names: expenseCategories },
    { type: "income" as const, names: incomeCategories },
  ];
  const searchGroups = !expenseCategories.length && incomeCategories.length
    ? [...categoryGroups].reverse()
    : categoryGroups;
  const pickerListHeight = tabletPicker ? Math.max(80, Math.ceil(currentCategories.length / 2) * 72 + 8) : listHeight;
  const pickerViewportHeight = pickerListHeight + 36;
  const pickerModalHeight = pickerViewportHeight + 64;

  const entranceProgress = useManagementEntranceProgress();

  const handleSelectType = React.useCallback(
    (type: TransactionType) => {
      if (type === management.selectedType) return;
      setUseIntroAnimation(false);
      setSelection(null);
      management.handleSelectType(type);
    },
    [management],
  );

  const motion = useTypeToggleMotion(management.selectedType, handleSelectType);
  const swipeDistance = useSharedValue(effectivePageWidth);
  React.useLayoutEffect(() => {
    swipeDistance.value = effectivePageWidth;
  }, [effectivePageWidth, swipeDistance]);
  const swipe = useTypeTogglePan(motion, swipeDistance, true, !pickerMode && !searching && !selection);
  const { progress: pageProgress } = motion;
  const pager = useAnimatedStyle(() => ({
    transform: [{ translateX: -swipeDistance.value * pageProgress.value }],
  }));

  const sortAccessory = !pickerMode ? (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      {embedded && !tabletPortrait && !searching ? <View style={{ width: 220, opacity: selection ? 0.5 : 1 }}
        pointerEvents={selection ? "none" : "auto"} accessibilityElementsHidden={Boolean(selection)}
        importantForAccessibility={selection ? "no-hide-descendants" : "auto"}>
        <TypeToggle value={management.selectedType}
          motion={motion} radius={24} height={44}
          trackBackgroundColor={c.elevation.level1} />
      </View> : null}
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
        accessibilityLabel="Sort categories"
      >
        <MaterialCommunityIcons
          name="sort"
          size={21}
          color={c.onSurfaceVariant}
        />
      </TouchableRipple>
    </View>
  ) : undefined;
  const headerSearchWidth = Math.min(240, Math.max(150, width - 190));
  const searchAccessory = useSettingsHeader ? undefined : (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <UniversalSearchBar
        bg={c.elevation.level1}
        value={query}
        onChangeText={handleQueryChange}
        placeholder="Search categories"
        autoFocus={searchOpen}
        containerStyle={{
          height: 36,
          borderRadius: 10,
        }}
        animation={{
          expanded: searchOpen,
          onExpandedChange: (expanded) => {
            setSearchOpen(expanded);
            if (!expanded) handleQueryChange("");
          },
          mode: "right",
          collapsedWidth: 36,
          expandedWidth: headerSearchWidth,
          duration: 240,
          clearOnCollapse: true,
        }}
      />
      {sortAccessory}
    </View>
  );
  const gridProps = {
    management,
    pickerMode,
    selectedValue,
    selectedValues,
    selection,
    onToggleSelection: toggleSelection,
    onSelectCategory,
    showTransactionLabels: categoryHasActivity,
    entranceProgress,
    theme,
    divider,
  };

  return (
    <View
      style={
        pickerMode
          ? { height: pickerModalHeight, flexShrink: 0 }
          : {
              flex: 1,
              minHeight: embedded ? 0 : listHeight + 128,
            }
      }
    >
      {renderHeader({
        title: pickerMode ? (selectedValues ? "Select categories" : "Select category") : "Categories",
        subtitle: `${count} ${management.selectedType}`,
        iconName: "tag-multiple-outline",
        searchOpen,
        query,
        onQueryChange: handleQueryChange,
        onSearchOpenChange: setSearchOpen,
        searchPlaceholder: "Search categories",
        rightAccessory: searchAccessory,
        rightAccessoryBeforeSearch: useSettingsHeader
          ? sortAccessory
          : undefined,
      })}

      {pickerMode ? (
        <View style={{ height: pickerViewportHeight, overflow: "hidden" }}>
          <CategoryPage
            {...gridProps}
            type={management.selectedType}
            names={currentCategories}
            pageWidth={pageWidth}
            listHeight={pickerListHeight}
            searching={Boolean(normalizedQuery)}
          />
        </View>
      ) : searching ? (
        <KeyboardAwareScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 16, paddingBottom: 8 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {normalizedQuery ? searchGroups.map(group => (
            <View key={group.type} style={{ gap: 6 }}>
              <SectionLabel label={group.type === "income" ? "Income" : "Expenses"} />
              <View style={{ marginHorizontal: 20 }}>
                <CategoryGrid {...gridProps} {...group} searching animateEntrance={false} />
              </View>
            </View>
          )) : <ActivityIndicator accessibilityLabel="Searching categories" style={{ marginTop: 16 }} />}
        </KeyboardAwareScrollView>
      ) : (
        <GestureDetector gesture={swipe}>
          <View
            style={{ flex: 1, minHeight: embedded ? 0 : listHeight, overflow: "hidden" }}
            onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}
          >
            <Animated.View style={[{ flex: 1, flexDirection: "row", width: effectivePageWidth * 2 }, pager]}>
              {categoryGroups.map(group => (
                <CategoryPage
                  key={group.type}
                  {...gridProps}
                  {...group}
                  pageWidth={effectivePageWidth}
                  listHeight={listHeight}
                  animateEntrance={useIntroAnimation && management.selectedType === group.type}
                />
              ))}
            </Animated.View>
          </View>
        </GestureDetector>
      )}

      {!pickerMode && (
        <ManagementSelectionFooter count={selection?.names.length ?? 0} embedded={embedded}
          onCancel={() => setSelection(null)} onDelete={() => setBulkDeleteOpen(true)}>
          {!searching && (!embedded || tabletPortrait) ? <View style={tabletPortrait ? { flex: 1, maxWidth: 220 } : undefined}>
          <TypeToggle
            value={management.selectedType}
            motion={motion}
            radius={24}
            height={tabletPortrait ? 44 : undefined}
            trackBackgroundColor={c.elevation.level1}
          />
          </View> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add new category"
            onPress={management.handleAddNewCategory}
            disabled={management.iconOptions.length === 0}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              paddingVertical: 14,
              paddingHorizontal: 20,
              flexShrink: 0,
              borderRadius: embedded ? 28 : 14,
              backgroundColor: c.primary,
              opacity: pressed
                ? 0.75
                : management.iconOptions.length === 0
                  ? 0.4
                  : 1,
              ...(embedded ? { marginLeft: "auto" } : {}),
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
              Add new category
            </Text>
          </Pressable>
        </ManagementSelectionFooter>
      )}
      {!pickerMode ? (
        <CategoryBulkDeleteModal
          visible={bulkDeleteOpen}
          onDismiss={() => setBulkDeleteOpen(false)}
          management={management}
          type={selection?.type ?? management.selectedType}
          selected={selection?.names ?? []}
          onDeleted={() => setSelection(null)}
        />
      ) : null}
      <SortOptionSheet
        visible={sortOpen}
        onDismiss={() => setSortOpen(false)}
        title="Sort categories"
        subtitle="Choose how the category grid is ordered."
        options={CATEGORY_SORT_OPTIONS}
        value={sortField}
        direction={sortDirection}
        resetDirection="asc"
        onChange={(value) => setSortField(value as CategorySortField)}
        onDirectionChange={(direction) => setSortDirection(direction)}
      />
    </View>
  );
}

type CategoryListProps = Omit<
  ListScreenProps,
  "renderHeader" | "useSettingsHeader"
>;

export function CategoryListScreen({
  onBack,
  ...props
}: CategoryListProps & { onBack: () => void }) {
  return (
    <CategoryListContent
      {...props}
      pickerMode={false}
      useSettingsHeader
      renderHeader={(options) => (
        <SettingsHeader
          title={options.title}
          onBack={onBack}
          searchOpen={options.searchOpen}
          query={options.query}
          onQueryChange={options.onQueryChange}
          onSearchOpenChange={options.onSearchOpenChange}
          searchPlaceholder={options.searchPlaceholder}
          rightAccessory={options.rightAccessory}
          rightAccessoryBeforeSearch={options.rightAccessoryBeforeSearch}
        />
      )}
    />
  );
}

export function CategoryListModal({
  onBack,
  onClose,
  pickerMode = false,
  ...props
}: CategoryListProps & {
  onBack: () => void;
  onClose: () => void;
  pickerMode?: boolean;
}) {
  return (
    <CategoryListContent
      {...props}
      pickerMode={pickerMode}
      useSettingsHeader={pickerMode}
      renderHeader={(options) =>
        pickerMode ? (
          <SettingsHeader
            title={options.title}
            onBack={onBack}
            searchOpen={options.searchOpen}
            query={options.query}
            onQueryChange={options.onQueryChange}
            onSearchOpenChange={options.onSearchOpenChange}
            searchPlaceholder={options.searchPlaceholder}
            rightAccessory={options.rightAccessory}
            rightAccessoryBeforeSearch={options.rightAccessoryBeforeSearch}
            modal
          />
        ) : (
          <View
            style={[
              CategoryManagementStyles.header,
              { borderBottomColor: props.theme.colors.outlineVariant },
            ]}
          >
            <View
              style={[
                CategoryManagementStyles.headerIconBadge,
                { backgroundColor: props.theme.colors.elevation.level1 },
              ]}
            >
              <MaterialCommunityIcons
                name="tag-multiple-outline"
                size={17}
                color={props.theme.colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  CategoryManagementStyles.headerTitle,
                  { color: props.theme.colors.onSurface },
                ]}
                numberOfLines={1}
              >
                {options.title}
              </Text>
              <Text
                style={[
                  CategoryManagementStyles.headerSubtitle,
                  { color: props.theme.colors.onSurfaceVariant },
                ]}
              >
                {options.subtitle}
              </Text>
            </View>
            {options.rightAccessory}
            <TouchableRipple
              onPress={onClose}
              borderless
              style={[
                CategoryManagementStyles.headerBtn,
                CategoryManagementStyles.headerBtnRound,
                {
                  backgroundColor: props.theme.colors.elevation.level1,
                  borderColor: props.theme.colors.outlineVariant,
                },
              ]}
            >
              <MaterialCommunityIcons
                name="close"
                size={17}
                color={props.theme.colors.onSurfaceVariant}
              />
            </TouchableRipple>
          </View>
        )
      }
    />
  );
}

type CategoryGridProps = {
  type: TransactionType;
  names: string[];
  searching?: boolean;
  selectedValue?: string;
  selectedValues?: string[];
  pickerMode: boolean;
  selection: CategorySelection | null;
  onToggleSelection: (type: TransactionType, name: string) => void;
  onSelectCategory?: (name: string) => void;
  management: ReturnType<typeof useCategoryManagement>;
  showTransactionLabels: boolean;
  entranceProgress: ReturnType<typeof useManagementEntranceProgress>;
  animateEntrance?: boolean;
  theme: MD3Theme;
  divider: string;
};

function CategoryPage({ pageWidth, listHeight, ...gridProps }: CategoryGridProps & {
  pageWidth: number;
  listHeight: number;
}) {
  const { type, pickerMode, management } = gridProps;
  const embedded = React.useContext(SettingsDetailContext);
  const hidden = !pickerMode && management.selectedType !== type;

  return (
    <View style={{ flex: pickerMode ? 1 : 0, width: pageWidth || "100%" }}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? "no-hide-descendants" : "auto"}>
      <SectionLabel
        label={type === "income" ? "Income categories" : "Expense categories"}
      />
      <View
        style={
          pickerMode
            ? { height: listHeight, marginHorizontal: 20 }
            : { flex: 1, minHeight: embedded ? 0 : listHeight, marginHorizontal: 20 }
        }
      >
        <KeyboardAwareScrollView
          removeClippedSubviews={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
        >
          <CategoryGrid {...gridProps} />
        </KeyboardAwareScrollView>
      </View>
    </View>
  );
}

function CategoryGrid({
  type,
  names,
  searching = false,
  selectedValue,
  selectedValues,
  pickerMode,
  selection,
  onToggleSelection,
  onSelectCategory,
  management,
  showTransactionLabels,
  entranceProgress,
  animateEntrance = true,
  theme,
  divider,
}: CategoryGridProps) {
  const c = theme.colors;
  const fallback = type === "income" ? "Other Income" : "Other Expense";
  const selectingGroup = selection?.type === type;

  if (!names.length) {
    return (
      <View style={{
        borderRadius: 16,
        padding: searching && !pickerMode ? 12 : 24,
        alignItems: "center",
        gap: 10,
        backgroundColor: c.elevation.level1,
        borderWidth: 0.5,
        borderColor: divider,
      }}>
        {!searching || pickerMode ? (
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c.elevation.level2,
            borderWidth: 0.5,
            borderColor: divider,
          }}>
            <MaterialCommunityIcons name="tag-outline" size={24} color={c.onSurfaceVariant} />
          </View>
        ) : null}
        <Text style={{ fontSize: 13, fontWeight: "500", color: c.onSurfaceVariant }}>
          {searching ? "No matching categories" : "No categories yet"}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "space-between" }}>
      {names.map((name, index) => {
        const canSelect = !pickerMode && name !== fallback && (!selection || selectingGroup);
        const isSelected = pickerMode
          ? (selectedValues?.includes(name) ?? selectedValue === name)
          : selectingGroup && selection.names.includes(name);

        return (
          <ManagementEntranceItem key={name} index={index} progress={entranceProgress}
            animate={animateEntrance} animateLayout={false}
            style={{ flexBasis: "48.5%", flexGrow: 1, maxWidth: "49%" }}>
            <CategoryTile
              name={name}
              icon={management.getCategoryIcon(name, type)}
              color={management.getCategoryColor(name, type)}
              transactionCount={management.categoryStatsByType[type][name]?.count ?? 0}
              showTransactionLabel={showTransactionLabels}
              isSelected={isSelected}
              multiSelect={Boolean(selectedValues) || (selectingGroup && canSelect)}
              onLongPress={canSelect ? () => {
                if (searching) Keyboard.dismiss();
                onToggleSelection(type, name);
              } : undefined}
              pickerMode={pickerMode}
              outlined={!pickerMode}
              compactIcon={!pickerMode}
              disabled={!pickerMode && Boolean(selection) && !canSelect}
              onPress={() => {
                if (pickerMode) onSelectCategory?.(name);
                else if (selection) onToggleSelection(type, name);
                else {
                  if (searching) Keyboard.dismiss();
                  management.handleEditCategory(name, type);
                }
              }}
              theme={theme}
            />
          </ManagementEntranceItem>
        );
      })}
    </View>
  );
}
