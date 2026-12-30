import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";

import type { ShellTab } from "@/components/AppShellContext";
import { TransactionsScreen } from "@/modules/Management/Transaction/Screens/TransactionsScreen";
import type { RootParamList } from "@/navigation/types";

export type AppRouteName = keyof RootParamList;

export type AppRoute = {
  name: AppRouteName;
  title: string;
  focusedIcon: string;
  unfocusedIcon: string;
  icon: (props: { color: string; size: number }) => React.ReactNode;
  component: React.ComponentType<any>;
};

export type ShellTabRoute = {
  key: ShellTab;
  name: string;
  title: string;
  focusedIcon: string;
  unfocusedIcon: string;
  icon: (props: { color: string; size: number }) => React.ReactNode;
};

export const APP_ROUTES: AppRoute[] = [
  {
    name: "Transactions",
    title: "Tally",
    focusedIcon: "home",
    unfocusedIcon: "home-outline",
    icon: ({ color, size }) =>
      React.createElement(MaterialCommunityIcons, {
        name: "home",
        color,
        size,
      }),
    component: TransactionsScreen,
  },
];

export const SHELL_TAB_ROUTES: ShellTabRoute[] = ([
  ["planning", "Planning", "calendar-check", "calendar-check-outline"],
  ["calendar", "Transactions", "calendar", "calendar-outline"],
  ["transactions", "Home", "home", "home-outline"],
  ["overview", "Overview", "wallet", "wallet-outline"],
  ["insights", "Insights", "chart-line", "chart-line"],
] as const).map(([key, title, focusedIcon, unfocusedIcon]) => ({
  key, name: title, title, focusedIcon, unfocusedIcon,
  icon: ({ color, size }) => React.createElement(MaterialCommunityIcons, { name: focusedIcon, color, size }),
}));

export const TAB_ROUTES = SHELL_TAB_ROUTES;
