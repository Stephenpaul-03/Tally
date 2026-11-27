// context/TabBarModePreference.tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";

export type TabBarMode = "basic";
const STORAGE_KEY = "appTabBarMode";
const HIDE_LABELS_STORAGE_KEY = "appHideControlLabels";
const TABLET_NAVIGATION_SIDE_KEY = "tabletNavigationSide";
const DEFAULT_MODE: TabBarMode = "basic";

function isTabBarMode(value: string): value is TabBarMode {
  return value === "basic";
}

type TabBarModePreferenceContextValue = {
  tabBarMode: TabBarMode;
  hideLabels: boolean;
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
  const [hideLabels, setHideLabels] = React.useState(false);
  const [tabletNavigationSide, setTabletNavigationSide] = React.useState<"left" | "right">("left");
  const [isHydrated, setIsHydrated] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [storedMode, storedHideLabels, storedTabletSide] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(HIDE_LABELS_STORAGE_KEY),
          AsyncStorage.getItem(TABLET_NAVIGATION_SIDE_KEY),
        ]);
        if (!isMounted) return;
        if (storedMode && isTabBarMode(storedMode))
          setTabBarModeState(storedMode);
        else setTabBarModeState(DEFAULT_MODE);
        setHideLabels(storedHideLabels === "true");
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
        AsyncStorage.setItem(HIDE_LABELS_STORAGE_KEY, String(hideLabels)),
        AsyncStorage.setItem(TABLET_NAVIGATION_SIDE_KEY, tabletNavigationSide),
      ]);
    }, 250);
    return () => clearTimeout(id);
  }, [tabBarMode, hideLabels, tabletNavigationSide, isHydrated]);

  const setTabBarMode = React.useCallback((mode: TabBarMode) => {
    setTabBarModeState(mode);
  }, []);

  const value = React.useMemo(
    () => ({
      tabBarMode,
      hideLabels,
      tabletNavigationSide,
      setTabletNavigationSide,
      setHideLabels,
      isHydrated,
      setTabBarMode,
    }),
    [
      tabBarMode,
      hideLabels,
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
