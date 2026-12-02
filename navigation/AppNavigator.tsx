import { DatabaseSummaryScreen } from "@/modules/Summary/DatabaseSummaryScreen";
import { useMotionEnabled } from "@/components/animations/Motion";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";

import { SpotlightTourProvider } from "@/modules/Onboarding/SpotlightTour";
import { AppShellProvider } from "@/components/AppShellContext";
import { SharedTabHeaderProvider } from "@/components/pageheader/SharedTabHeader";
import { TabletNavigationRail } from "@/components/tabbar/TabletNavigationRail";
import { useTabBarModePreference } from "@/components/tabbar/TabBarModePreference";
import { useTabletLandscape } from "@/hooks/use-tablet-landscape";
import { TabBarProvider } from "@/components/tabbar/TabBarContext";
import { useAppDispatch } from "@/hooks/Redux";
import {
  fetchAccounts,
  fetchBudget,
  fetchCategories,
  fetchTransactions,
} from "@/modules/Core/Slices/TransactionSlice";
import { fetchWorkspaces } from "@/modules/Core/Slices/WorkspaceSlice";
import { TransactionsScreen } from "@/modules/Management/Transaction/Screens/TransactionsScreen";
import { OnboardingGate } from "@/modules/Onboarding/OnboardingGate";
import { OnboardingScreen } from "@/modules/Onboarding/OnboardingScreen";
import { SettingsScreen } from "@/modules/Settings/Index";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React, { useEffect } from "react";
import { Platform, View } from "react-native";
import { useTheme } from "react-native-paper";
import type { RootParamList } from "./types";

const Stack = createNativeStackNavigator<RootParamList>();

function MainScreens() {
  const sidebar = useTabletLandscape();
  const { tabletNavigationSide } = useTabBarModePreference();
  return (
    <>
      <SharedTabHeaderProvider activeRouteName="Transactions">
        <View style={{ flex: 1, flexDirection: sidebar && tabletNavigationSide === "left" ? "row-reverse" : "row" }}>
        <View style={{ flex: 1, minWidth: 0 }}>
        <TransactionsScreen />
        </View>
        {sidebar ? <TabletNavigationRail /> : null}
        </View>
      </SharedTabHeaderProvider>
    </>
  );
}

function TransactionsStackScreen() {
  const theme = useTheme<ExtendedMD3Theme>();
  const dispatch = useAppDispatch();
  const [isHydrated, setIsHydrated] = React.useState(false);

  useEffect(() => {
    let mounted = true;

    void Promise.all([
      dispatch(fetchWorkspaces() as any),
      dispatch(fetchTransactions() as any),
      dispatch(fetchCategories("income") as any),
      dispatch(fetchCategories("expense") as any),
      dispatch(fetchAccounts() as any),
      dispatch(fetchBudget() as any),
    ]).then(() => {
      if (mounted) setIsHydrated(true);
    });

    return () => {
      mounted = false;
    };
  }, [dispatch]);

  if (!isHydrated) {
    return (
      <View
        style={{
          alignItems: "center",
          backgroundColor: theme.colors.background,
          flex: 1,
          justifyContent: "center",
        }}
      ></View>
    );
  }

  return <MainScreens />;
}

function SettingsStackScreen() {
  return (
    // Settings has no bottom bar. Keep its empty state local so opening it
    // cannot erase the clearance of the still-mounted transaction screen.
    <TabBarProvider>
      <View collapsable={false} style={{ flex: 1 }}>
        <SettingsScreen />
      </View>
    </TabBarProvider>
  );
}

function RootStackNavigator() {
  const motionEnabled = useMotionEnabled();
  const theme = useTheme<ExtendedMD3Theme>();
  return (
    <Stack.Navigator
      initialRouteName="OnboardingGate"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
        statusBarStyle: theme.dark ? "light" : "dark",
        animation: !motionEnabled
          ? "none"
          : Platform.OS === "ios"
              ? "simple_push"
              : "ios_from_right",
        freezeOnBlur: false,
      }}
    >
      <Stack.Screen name="OnboardingGate" component={OnboardingGate} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen
        name="Transactions"
        component={TransactionsStackScreen}
        options={{ freezeOnBlur: false }}
      />
      <Stack.Screen name="DatabaseSummary" component={DatabaseSummaryScreen} />
      <Stack.Screen name="Settings" component={SettingsStackScreen} />
    </Stack.Navigator>
  );
}

export function AppNavigator() {
  return (
    <AppShellProvider>
      <SpotlightTourProvider>
        <RootStackNavigator />
      </SpotlightTourProvider>
    </AppShellProvider>
  );
}
