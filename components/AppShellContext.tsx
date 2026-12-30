import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

import { useSharedValue, type SharedValue } from "react-native-reanimated";

// Legacy keys calendar and transactions identify the ledger and home respectively.
export type ShellTab = "planning" | "calendar" | "transactions" | "overview" | "insights";
export type PlanningPage = "budgets" | "goals" | "recurring";

function tabToProgress(tab: ShellTab) {
  return ["planning", "calendar", "transactions", "overview", "insights"].indexOf(tab);
}

type ShellApi = {
  classicPosition?: SharedValue<number>;
  classicDriving?: SharedValue<boolean>;
  classicTarget?: SharedValue<number>;
  activeTab: ShellTab;
  planningPage: PlanningPage;
  setPlanningPage: (page: PlanningPage) => void;
  activeTabProgress: number;
  requestTab: (tab: ShellTab) => void;
  requestTabProgress: (progress: number) => void;
  registerDriver: (fn: (tab: ShellTab) => void) => void;
  registerProgressDriver: (fn: (progress: number) => void) => void;
  reportTab: (tab: ShellTab) => void;
  reportTabProgress: (progress: number) => void;
};

const AppShellContext = createContext<ShellApi | null>(null);

export function AppShellProvider({ children }: { children: React.ReactNode }) {
  const classicPosition = useSharedValue(2);
  const classicDriving = useSharedValue(false);
  const classicTarget = useSharedValue(-1);
  const [activeTab, setActiveTab] = useState<ShellTab>("transactions");
  const [activeTabProgress, setActiveTabProgress] = useState(2);
  const [planningPage, setPlanningPage] = useState<PlanningPage>("budgets");
  const driverRef = useRef<((tab: ShellTab) => void) | null>(null);
  const progressDriverRef = useRef<((progress: number) => void) | null>(null);

  const reportTab = useCallback((tab: ShellTab) => {
    setActiveTab(tab);
    setActiveTabProgress(tabToProgress(tab));
  }, []);

  const reportTabProgress = useCallback((progress: number) => {
    setActiveTabProgress(Math.min(4, Math.max(0, progress)));
  }, []);

  const requestTab = useCallback((tab: ShellTab) => {
    setActiveTab(tab);
    setActiveTabProgress(tabToProgress(tab));
    driverRef.current?.(tab);
  }, []);

  const requestTabProgress = useCallback((progress: number) => {
    const clampedProgress = Math.min(4, Math.max(0, progress));
    setActiveTabProgress(clampedProgress);
    progressDriverRef.current?.(clampedProgress);
  }, []);

  const registerDriver = useCallback((fn: (tab: ShellTab) => void) => {
    driverRef.current = fn;
  }, []);

  const registerProgressDriver = useCallback(
    (fn: (progress: number) => void) => {
      progressDriverRef.current = fn;
    },
    [],
  );

  const value = useMemo(
    () => ({
      classicPosition,
      classicDriving,
      classicTarget,
      activeTab,
      planningPage,
      setPlanningPage,
      activeTabProgress,
      requestTab,
      requestTabProgress,
      registerDriver,
      registerProgressDriver,
      reportTab,
      reportTabProgress,
    }),
    [
      classicPosition,
      classicDriving,
      classicTarget,
      activeTab,
      planningPage,
      setPlanningPage,
      activeTabProgress,
      registerDriver,
      registerProgressDriver,
      reportTab,
      reportTabProgress,
      requestTab,
      requestTabProgress,
    ],
  );

  return (
    <AppShellContext.Provider value={value}>
      {children}
    </AppShellContext.Provider>
  );
}

export function useAppShell() {
  const context = useContext(AppShellContext);

  if (context) {
    return context;
  }

  return {
    classicPosition: undefined,
    classicDriving: undefined,
    classicTarget: undefined,
    activeTab: "transactions" as ShellTab,
    planningPage: "budgets" as PlanningPage,
    setPlanningPage: () => {},
    activeTabProgress: 2,
    requestTab: () => {},
    requestTabProgress: () => {},
    registerDriver: () => {},
    registerProgressDriver: () => {},
    reportTab: () => {},
    reportTabProgress: () => {},
  };
}
