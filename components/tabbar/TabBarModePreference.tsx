// context/TabBarModePreference.tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import { useWindowDimensions } from "react-native";

export type TabBarMode = "basic";
const STORAGE_KEY = "appTabBarMode";
const HIDE_LABELS_STORAGE_KEY = "appHideControlLabels";
const FAB_SIDE_KEY = "tally.fabSide";
const TABLET_NAVIGATION_SIDE_KEY = "tabletNavigationSide";
const DEFAULT_MODE: TabBarMode = "basic";
const COMPACT_LABEL_WIDTH = 400;

function isTabBarMode(value: string): value is TabBarMode {
  return value === "basic";
}

type TabBarModePreferenceContextValue = {
  tabBarMode: TabBarMode;
  hideLabels: boolean;
  fabSide: "left" | "right";
  setFabSide: (side: "left" | "right") => void;
  tabletNavigationSide: "left" | "right";
  setTabletNavigationSide: (side: "left" | "right") => void;
  isHydrated: boolean;
  setTabBarMode: (mode: TabBarMode) => void;
  setHideLabels: (hidden: boolean) => void;
};

const TabBarModePreferenceContext =
  React.createContext<TabBarModePreferenceContextValue | null>(null);

export function TabBarModePreferenceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [tabBarMode, setTabBarModeState] =
    React.useState<TabBarMode>(DEFAULT_MODE);
  const [fabSide, setFabSide] = React.useState<"left" | "right">("right");
  const { width, height } = useWindowDimensions();
  const [savedHideLabels, setHideLabels] = React.useState<boolean | null>(null);
  const hideLabels = savedHideLabels ?? (Math.min(width, height) < COMPACT_LABEL_WIDTH);
  const [tabletNavigationSide, setTabletNavigationSide] = React.useState<"left" | "right">("left");
  const [isHydrated, setIsHydrated] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [storedMode, storedHideLabels, storedTabletSide, storedFabSide] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(HIDE_LABELS_STORAGE_KEY),
          AsyncStorage.getItem(TABLET_NAVIGATION_SIDE_KEY),
          AsyncStorage.getItem(FAB_SIDE_KEY),
        ]);
        if (!isMounted) return;
        if (storedMode && isTabBarMode(storedMode))
          setTabBarModeState(storedMode);
        else setTabBarModeState(DEFAULT_MODE);
        setFabSide(storedFabSide === "left" ? "left" : "right");
        setHideLabels(storedHideLabels === null ? null : storedHideLabels === "true");
        setTabletNavigationSide(storedTabletSide === "right" ? "right" : "left");
      } finally {
        if (isMounted) setIsHydrated(true);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  React.useEffect(() => {
    if (!isHydrated) return;
    const id = setTimeout(() => {
      void Promise.all([
        AsyncStorage.setItem(STORAGE_KEY, tabBarMode),
        ...(savedHideLabels === null ? [] : [AsyncStorage.setItem(HIDE_LABELS_STORAGE_KEY, String(savedHideLabels))]),
        AsyncStorage.setItem(TABLET_NAVIGATION_SIDE_KEY, tabletNavigationSide),
        AsyncStorage.setItem(FAB_SIDE_KEY, fabSide),
      ]);
    }, 250);
    return () => clearTimeout(id);
  }, [tabBarMode, savedHideLabels, tabletNavigationSide, fabSide, isHydrated]);

  const setTabBarMode = React.useCallback((mode: TabBarMode) => {
    setTabBarModeState(mode);
  }, []);

  const value = React.useMemo(
    () => ({
      tabBarMode,
      hideLabels,
      fabSide,
      tabletNavigationSide,
      setTabletNavigationSide,
      setFabSide,
      setHideLabels,
      isHydrated,
      setTabBarMode,
    }),
    [
      tabBarMode,
      hideLabels,
      fabSide,
      tabletNavigationSide,
      setHideLabels,
      isHydrated,
      setTabBarMode,
    ],
  );

  return (
    <TabBarModePreferenceContext.Provider value={value}>
      {children}
    </TabBarModePreferenceContext.Provider>
  );
}

export function useTabBarModePreference() {
  const context = React.useContext(TabBarModePreferenceContext);
  if (!context) {
    throw new Error(
      "useTabBarModePreference must be used within TabBarModePreferenceProvider",
    );
  }
  return context;
}
