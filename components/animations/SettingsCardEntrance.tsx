import React from "react";
import { ScrollView, View, type ScrollViewProps, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import { ManagementEntranceItem, useManagementEntranceProgress } from "./ManagementEntranceItem";

export const SETTINGS_ENTRANCE_DURATION = 1080;

export const SettingsCardEntranceContext = React.createContext<{
  progress: SharedValue<number>;
  duration: number;
  indexFor: (key: string, count: number) => number;
} | null>(null);

function EntranceTimeline({ children, progress }: {
  children: React.ReactNode;
  progress: SharedValue<number>;
}) {
  const nextIndex = React.useRef(0);
  const indices = React.useRef(new Map<string, number>());
  const indexFor = React.useCallback((key: string, count: number) => {
    const existing = indices.current.get(key);
    if (existing !== undefined) return existing;
    const index = nextIndex.current;
    nextIndex.current += count;
    indices.current.set(key, index);
    return index;
  }, []);
  const value = React.useMemo(
    () => ({ progress, duration: SETTINGS_ENTRANCE_DURATION, indexFor }),
    [progress, indexFor],
  );
  return <SettingsCardEntranceContext.Provider value={value}>{children}</SettingsCardEntranceContext.Provider>;
}

function RouteEntrance({ children }: { children: React.ReactNode }) {
  const progress = useManagementEntranceProgress(SETTINGS_ENTRANCE_DURATION);
  return <EntranceTimeline progress={progress}>{children}</EntranceTimeline>;
}

/** Each route owns its entrance. A portal supplies the timeline of the modal opening. */
export function SettingsCardEntranceProvider({ children, modalProgress }: {
  children: React.ReactNode;
  modalProgress?: SharedValue<number>;
}) {
  return modalProgress
    ? <EntranceTimeline progress={modalProgress}>{children}</EntranceTimeline>
    : <RouteEntrance>{children}</RouteEntrance>;
}

export function SettingsEntranceItem({ children, index, style }: {
  children: React.ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const scope = React.useContext(SettingsCardEntranceContext);
  const id = React.useId();
  if (!scope) return style ? <View style={style}>{children}</View> : <>{children}</>;
  return (
    <ManagementEntranceItem progress={scope.progress} duration={scope.duration}
      index={index ?? scope.indexFor(id, 1)} style={style} animateLayout={false}>
      {children}
    </ManagementEntranceItem>
  );
}

export function SettingsStagger({ children }: { children: React.ReactNode }) {
  return <>{React.Children.toArray(children).map((child, index) => (
    <SettingsEntranceItem key={React.isValidElement(child) ? child.key : index}>
      {child}
    </SettingsEntranceItem>
  ))}</>;
}

export function SettingsStaggerScrollView({ children, ...props }: ScrollViewProps) {
  return <ScrollView {...props}><SettingsStagger>{children}</SettingsStagger></ScrollView>;
}

export function SettingsStaggerView({ children, ...props }: ViewProps) {
  return <View {...props}><SettingsStagger>{children}</SettingsStagger></View>;
}
