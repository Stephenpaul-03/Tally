import { useAppShell } from "@/components/AppShellContext";
import { useMotionEnabled } from "@/components/animations/Motion";
import { Easing, useSharedValue, withTiming } from "react-native-reanimated";
import { SettingsCardEntranceProvider, SETTINGS_ENTRANCE_DURATION } from "@/components/animations/SettingsCardEntrance";
import React from "react";
import { View, type ViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SettingsDetailContext } from "../Layouts/SettingsDetailContext";

/** Resolve route padding before drawing instead of applying native insets mid-push. */
export function SettingsPage({ style, planning = false, ...props }: ViewProps & { planning?: boolean }) {
  const insets = useSafeAreaInsets();
  const { activeTab } = useAppShell();
  const motion = useMotionEnabled();
  const entrance = useSharedValue(0);
  const active = planning && activeTab === "planning";
  React.useEffect(() => {
    entrance.value = !motion ? 1 : active
      ? withTiming(1, { duration: SETTINGS_ENTRANCE_DURATION, easing: Easing.linear })
      : 0;
  }, [entrance, motion, active]);
  const embedded = React.useContext(SettingsDetailContext);
  return (
    <SettingsCardEntranceProvider modalProgress={planning ? entrance : undefined}><View
      {...props}
      style={[
        { flex: 1 },
        style,
        {
          paddingTop: embedded ? 0 : insets.top,
          paddingBottom: embedded ? 0 : insets.bottom,
          paddingLeft: embedded ? 0 : insets.left,
          paddingRight: embedded ? 0 : insets.right,
        },
      ]}
    /></SettingsCardEntranceProvider>
  );
}
