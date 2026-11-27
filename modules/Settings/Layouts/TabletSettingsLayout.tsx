import { useSettingsSearchFocus } from "../Components/SettingsSearchFocus";
import React from "react";
import { Keyboard, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useNavigation, type ParamListBase } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "react-native-paper";
import { ActionRow } from "@/components/ActionRow";
import { SheetCard } from "@/components/SheetCard";
import { SettingsPage } from "../Components/SettingsPage";
import { DesignText as Text } from "@/components/DesignText";
import { SectionLabel } from "../Components/SectionLabel";
import { SettingsSearchHeader } from "../Components/SettingsSearchHeader";
import { AccountsScreen } from "../Screens/AccountsScreen";
import { CategoriesScreen } from "../Screens/CategoriesScreen";
import { DefaultsScreen } from "../Screens/DefaultsScreen";
import { DataScreen } from "../Screens/DataScreen";
import { BudgetScreen } from "@/modules/Management/Budget/Index";
import { GoalsScreen } from "@/modules/Goals/GoalsScreen";
import { RecurringScreen } from "@/modules/Recurring/RecurringScreen";
import { WorkspaceModal } from "../Modals/WorkspaceModal";
import { AppearanceModal } from "../Modals/AppearanceModal";
import { DesignModal } from "../Modals/DesignModal";
import { InterfaceModal } from "../Modals/InterfaceModal";
import { NotificationsModal } from "../Modals/NotificationsModal";
import { SecurityModal } from "../Modals/SecurityModal";
import { AboutModal } from "../Modals/AboutModal";
import { destinationModals, type InformationDestination } from "../Modals/destinationModals";
import { InlineSettingsModalContext, SettingsDetailContext } from "./SettingsDetailContext";
import { SettingsDetailView } from "../Views/SettingsDetailView";
import { SettingsLayoutView } from "../Components/SettingsLayoutView";
import { settingsShape } from "@/theme/settingsShape";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";

const pages = { Categories: CategoriesScreen, Accounts: AccountsScreen, Budget: BudgetScreen,
  Goals: GoalsScreen, Recurring: RecurringScreen, Defaults: DefaultsScreen, Data: DataScreen };
const modals = { Workspaces: WorkspaceModal, Appearance: AppearanceModal, Interface: InterfaceModal,
  Notifications: NotificationsModal, Security: SecurityModal, About: AboutModal };
type Destination = keyof typeof pages | keyof typeof modals | "Design" | "Support" | "Report" | "Suggest";
type MenuItem = [destination: Destination, label: string, icon: string, description?: string];
const descriptions: Record<Destination, string> = {
  Workspaces: "Track personal, family, or project budgets",
  Categories: "Personalize your transaction categories",
  Recurring: "Payment reminders and recurring schedules",
  Accounts: "Manage where your money lives",
  Budget: "Set monthly budget and category limits",
  Goals: "Savings targets and progress",
  Defaults: "Currency, account, and category defaults",
  Data: "Back up or restore your Tally data",
  Appearance: "Personalize the look and feel of Tally",
  Design: "Home cards and Transactions and Insights layouts. Ledger, Modern, Simple, Detailed.",
  Interface: "Navigation and visual interface options",
  Notifications: "Reminders and insight prompts",
  Security: "Biometric lock options",
  Support: "Help fund future updates",
  Report: "Help improve Tally",
  Suggest: "Share your ideas with us",
  About: "Version information, developer, privacy policy, and open source licenses",
};
const groups: { title: string; index: number; items: MenuItem[] }[] = [
  { title: "Current workspace", index: 0, items: [["Workspaces", "Workspaces", "briefcase-outline"]] },
  { title: "Management", index: 3, items: [["Categories", "Categories", "tag-multiple-outline"],
    ["Accounts", "Accounts", "wallet-outline"], ["Recurring", "Recurring", "calendar-refresh-outline"],
    ["Budget", "Budget", "wallet-plus-outline"], ["Goals", "Goals", "target"],
    ["Defaults", "Defaults", "tune-variant"], ["Data", "Data", "database-outline"]] },
  { title: "Preferences", index: 12, items: [["Appearance", "Appearance", "palette-outline"],
    ["Design", "Design", "shape-outline"], ["Interface", "Interface", "view-dashboard-outline"], ["Notifications", "Notifications", "bell-outline"],
    ["Security", "Security", "shield-lock-outline"]] },
  { title: "Support", index: 19, items: [["Support", "Support Development", "heart-outline"],
    ["Report", "Report an Issue", "message-alert-outline"], ["Suggest", "Suggest a Feature", "lightbulb-outline"]] },
  { title: "Others", index: 24, items: [["About", "About", "information-outline"]] },
];
const detailSearchItems: MenuItem[] = [
  ["Appearance", "AMOLED Dark Mode", "theme-light-dark", "True black surfaces in dark mode"],
  ["Appearance", "Theme Mode", "weather-night", "Choose Light, Dark, or System"],
  ["Workspaces", "Add Workspace", "briefcase-plus-outline", "Create a workspace"],
  ["Interface", "Group similar entries in Insights", "layers-triple-outline", "Combine matching entries"],
  ["Notifications", "Daily Reminders", "bell-outline", "Set days and times for reminders"],
  ["Security", "Biometric Lock", "lock-outline", "Protect Tally with biometrics"],
  ["Data", "Create Backup", "cloud-upload-outline", "Export a backup of your data"],
  ["Data", "Restore Backup", "cloud-download-outline", "Import backup files"],
  ["Data", "Delete All Transactions", "trash-can-outline", "Clear transactions"],
  ["About", "Version", "information-outline", "View the installed app build"],
];
const DetailStack = createNativeStackNavigator();

function ModalDetail({ destination, onDismiss }: { destination: Destination; onDismiss: () => void }) {
  const dismiss = onDismiss;
  const Modal = modals[destination as keyof typeof modals];
  return <InlineSettingsModalContext.Provider value={Boolean(Modal)}>
    {Modal ? <Modal visible onDismiss={dismiss} /> : null}
  </InlineSettingsModalContext.Provider>;
}

/** Drive the mounted navigator explicitly; initialRouteName only initializes it. */
function DetailRoute({ selected, destination, onSelect }: {
  selected: Destination; destination: Destination; onSelect: (page: Destination) => void;
}) {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  React.useEffect(() => {
    if (destination !== selected) navigation.replace(selected);
  }, [selected, destination, navigation]);
  const Page = pages[destination as keyof typeof pages];
  const kind = destination in modals ? "preferences" : destination === "Defaults" || destination === "Data" ? "form"
    : destination === "Goals" || destination === "Recurring" ? "list" : "grid";
  return <SettingsDetailView kind={kind}>
    {Page ? <Page /> : <ModalDetail destination={destination} onDismiss={() => onSelect("Workspaces")} />}
  </SettingsDetailView>;
}

export function TabletSettingsLayout({ initialPage = "Workspaces" }: { initialPage?: string }) {
  const theme = useTheme<ExtendedMD3Theme>();
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();
  const menuPadding = 4;
  const menuItemRadius = (settingsShape(theme, "group")?.borderRadius ?? 20) - menuPadding;
  const [query, setQuery] = React.useState("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [designOpen, setDesignOpen] = React.useState(false);
  const [informationDestination, setInformationDestination] = React.useState<InformationDestination | null>(null);
  const searchFocus = useSettingsSearchFocus();
  const [selected, setSelected] = React.useState<Destination>(
    initialPage in pages ? initialPage as Destination : "Workspaces");
  const normalizedQuery = query.trim().toLowerCase();
  const searchResults = [...detailSearchItems, ...groups.flatMap(group => group.items)].filter(([id, label, , description]) =>
    `${label} ${description ?? descriptions[id]}`.toLowerCase().includes(normalizedQuery));
  const filteredGroups = normalizedQuery
    ? (searchResults.length ? [{ title: "Search Results", index: 0, items: searchResults }] : [])
    : groups;
  return <SettingsPage style={{ backgroundColor: theme.colors.background }}>
    <View style={styles.body}>
      <SettingsLayoutView style={[styles.menu, { width: width > height ? "30%" : "40%", borderRightColor: theme.colors.outlineVariant }]}>
        <SettingsSearchHeader title="Settings" onBack={() => navigation.goBack()}
          query={query} onQueryChange={setQuery} searchOpen={searchOpen} onSearchOpenChange={setSearchOpen} />
      <ScrollView style={styles.menuScroll} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}>
        {filteredGroups.length === 0 ? <Text accessibilityRole="alert"
          style={{ padding: 20, color: theme.colors.onSurfaceVariant }}>No settings found. Try budget, backup, or reminders.</Text> : null}
        {filteredGroups.map(group => <View key={group.title}>
          <SectionLabel label={group.title} entranceIndex={group.index} />
          <SheetCard theme={theme} entranceIndex={group.index + 1} style={{ marginHorizontal: 12, padding: menuPadding }}>
            {group.items.map(([id, label, icon, description]) => <View key={label}
              style={{ borderRadius: menuItemRadius, overflow: "hidden",
                ...(!normalizedQuery && selected === id ? { backgroundColor: theme.colors.secondaryContainer } : {}) }}>
              <ActionRow label={label} description={description ?? descriptions[id]} icon={icon} theme={theme} onPress={() => {
                Keyboard.dismiss();
                if (normalizedQuery) {
                  searchFocus?.reveal(label);
                  setQuery("");
                  setSearchOpen(false);
                }
                if (id === "Design") {
                  setDesignOpen(true);
                } else if (id === "Support" || id === "Report" || id === "Suggest") {
                  setInformationDestination(id === "Support" ? "support" : id === "Report" ? "report" : "request");
                } else setSelected(id);
              }}
                style={{ minHeight: 72 }} />
            </View>)}
          </SheetCard>
        </View>)}
      </ScrollView>
      </SettingsLayoutView>
      <SettingsLayoutView style={styles.detail}>
        <SettingsDetailContext.Provider value={true}>
          <DetailStack.Navigator initialRouteName={selected}
            screenOptions={{ headerShown: false, animation: "none", contentStyle: { backgroundColor: theme.colors.background } }}>
            {([...Object.keys(pages), ...Object.keys(modals)] as Destination[]).map(name =>
              <DetailStack.Screen key={name} name={name}>{() =>
                <DetailRoute selected={selected} destination={name} onSelect={setSelected} />
              }</DetailStack.Screen>)}
          </DetailStack.Navigator>
        </SettingsDetailContext.Provider>
      </SettingsLayoutView>
    </View>
    <DesignModal visible={designOpen} onDismiss={() => setDesignOpen(false)} />
    {(["support", "report", "request"] as const).map(key => {
      const Modal = destinationModals[key];
      return <Modal key={key} visible={informationDestination === key} onDismiss={() => setInformationDestination(null)} />;
    })}
  </SettingsPage>;
}

const styles = StyleSheet.create({
  body: { flex: 1, flexDirection: "row", minHeight: 0 },
  menu: { flexShrink: 0, borderRightWidth: StyleSheet.hairlineWidth },
  menuScroll: { flex: 1 },
  detail: { flex: 1, minWidth: 0, overflow: "hidden" },
});
