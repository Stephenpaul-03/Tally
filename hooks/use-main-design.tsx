import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import { HOME_CARD_PREFS_KEY, readHomeCardPreferences, type HomeCardId, type HomeCardPreferences } from "./home-card-preferences";
import {
  LEGACY_INSIGHTS_STYLE_KEY,
  LEGACY_MAIN_DESIGN_KEY,
  PAGE_LAYOUTS_KEY,
  normalizePageLayouts,
  readPageLayouts,
  type PageLayouts,
} from "./main-design-preference";

const Context = React.createContext<{
  layouts: PageLayouts;
  homePreferences: HomeCardPreferences;
  setHomeCard: (id: HomeCardId, value: NonNullable<HomeCardPreferences[HomeCardId]>) => void;
  setLayouts: (value: Partial<PageLayouts>) => void;
} | null>(null);

export function MainDesignProvider({ children }: { children: React.ReactNode }) {
  const [layouts, update] = React.useState(() => normalizePageLayouts(null));
  const [homePreferences, setHomePreferences] = React.useState<HomeCardPreferences>({});
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;
    void AsyncStorage.multiGet([PAGE_LAYOUTS_KEY, LEGACY_MAIN_DESIGN_KEY, LEGACY_INSIGHTS_STYLE_KEY, HOME_CARD_PREFS_KEY])
      .then(async (entries) => {
        if (!mounted) return;
        const next = readPageLayouts(Object.fromEntries(entries));
        update(next);
        setHomePreferences(readHomeCardPreferences(Object.fromEntries(entries)[HOME_CARD_PREFS_KEY]));
        await AsyncStorage.setItem(PAGE_LAYOUTS_KEY, JSON.stringify(next));
        await AsyncStorage.multiRemove([LEGACY_MAIN_DESIGN_KEY, LEGACY_INSIGHTS_STYLE_KEY]);
      })
      .catch(() => {})
      .finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  React.useEffect(() => {
    if (ready) void AsyncStorage.setItem(PAGE_LAYOUTS_KEY, JSON.stringify(layouts)).catch(() => {});
  }, [layouts, ready]);

  React.useEffect(() => {
    if (ready) void AsyncStorage.setItem(HOME_CARD_PREFS_KEY, JSON.stringify(homePreferences)).catch(() => {});
  }, [homePreferences, ready]);

  const setHomeCard = React.useCallback((id: HomeCardId, value: NonNullable<HomeCardPreferences[HomeCardId]>) => {
    setHomePreferences(previous => ({ ...previous, [id]: { ...previous[id], ...value } }));
  }, []);

  const setLayouts = React.useCallback((value: Partial<PageLayouts>) => {
    update(previous => ({ ...previous, ...value }));
  }, []);

  return <Context.Provider value={{ layouts, setLayouts, homePreferences, setHomeCard }}>{children}</Context.Provider>;
}

export function useMainDesign() {
  const value = React.useContext(Context);
  if (!value) throw new Error("MainDesignProvider is required");
  return value;
}
