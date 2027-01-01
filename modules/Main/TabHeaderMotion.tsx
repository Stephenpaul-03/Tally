import React from "react";
import { Pressable, View } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { SpotlightTarget } from "@/modules/Onboarding/SpotlightTour";
import { EXPRESSIVE_TABS } from "./presentation";
import { DesignText as Text } from "@/components/DesignText";
import { useMotionEnabled } from "@/components/animations/Motion";
import { useAppShell, type ShellTab } from "@/components/AppShellContext";
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useDerivedValue, type SharedValue } from "react-native-reanimated";

export function TabHeaderTitle({tab,title,activeOverride,...props}:Omit<React.ComponentProps<typeof Text>,"children"> & {tab:ShellTab;title:string;activeOverride?:boolean}) {
  const shell=useAppShell();
  const active=activeOverride ?? shell.activeTab===tab;
  const motion=useMotionEnabled();
  return <TypingTitle title={title} enabled={active && motion} {...props} />;
}

function TypingTitle({ title, enabled, ...props }: Omit<React.ComponentProps<typeof Text>, "children"> & {
  title: string;
  enabled: boolean;
}) {
  const current = React.useRef(enabled ? "" : title);
  const [display, setDisplay] = React.useState(current.current);
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let deleting = !!current.current && current.current !== title;
    const tick = () => {
      if (!enabled) current.current = title;
      else if (deleting) {
        current.current = current.current.slice(0, -1);
        deleting = !!current.current;
      } else current.current = title.slice(0, current.current.length + 1);
      setDisplay(current.current);
      if (current.current !== title) timer = setTimeout(tick, deleting ? 28 : 48);
    };
    tick();
    return () => clearTimeout(timer);
  }, [enabled, title]);
  return <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} {...props}
    accessibilityLabel={title}>{display || "\u200B"}</Text>;
}

type SetActions = (tab: ShellTab, actions: React.ReactNode) => void;
const HeaderContext = React.createContext<SetActions | null>(null);
const titles: Record<ShellTab, string> = {
  planning: "Planning", calendar: "Transactions", transactions: "Home",
  overview: "Overview", insights: "Insights",
};

export function MainTabHeader({ children, activeTab, position, navigationTarget, onSettings }: {
  children: React.ReactNode;
  activeTab: ShellTab;
  position: SharedValue<number>;
  navigationTarget: SharedValue<number>;
  onSettings: () => void;
}) {
  const { colors } = useTheme();
  const [actions, setActions] = React.useState<Partial<Record<ShellTab, React.ReactNode>>>({});
  const register = React.useCallback<SetActions>((tab, content) => {
    setActions(previous => ({ ...previous, [tab]: content }));
  }, []);
  const activeIndex = EXPRESSIVE_TABS.indexOf(activeTab);
  return <HeaderContext.Provider value={register}>
    <View style={{ flexDirection: "row", alignItems: "center", height: 56, paddingHorizontal: 16, gap: 8 }}>
      <View style={{ flex: 1, minWidth: 0, height: "100%" }}>
        {EXPRESSIVE_TABS.map((tab, index) => (
          <TabHeaderLayer key={tab} title={titles[tab]} index={index} activeIndex={activeIndex}
            position={position} navigationTarget={navigationTarget} actions={actions[tab]}
            transactionHeading={tab === "calendar"} />
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Open settings" onPress={onSettings}
        style={{ width: 44, height: 48, alignItems: "center", justifyContent: "center" }}>
        <Icon name="cog-outline" size={24} color={colors.onSurface} />
      </Pressable>
    </View>
    {children}
  </HeaderContext.Provider>;
}

const TITLE_PHASE = 0.55;

function TabHeaderLayer({ title, index, activeIndex, position, navigationTarget, actions, transactionHeading }: {
  title: string;
  index: number;
  activeIndex: number;
  position: SharedValue<number>;
  navigationTarget: SharedValue<number>;
  actions: React.ReactNode;
  transactionHeading: boolean;
}) {
  const { colors } = useTheme();
  const motion = useMotionEnabled();
  const active = index === activeIndex;
  const [length, setLength] = React.useState(active ? title.length : 0);
  const phase = useDerivedValue(() => {
    if (!motion) return active ? 1 : 0;
    const page = position.value;
    const target = navigationTarget.value;
    const jump = target >= 0 && Math.abs(target - activeIndex) > 1;
    if (!jump) return Math.max(0, 1 - 2 * Math.abs(page - index));
    const progress = Math.max(0, Math.min(1, (page - activeIndex) / (target - activeIndex)));
    if (index === activeIndex) return Math.max(0, 1 - 2 * progress);
    return index === target ? Math.max(0, 2 * progress - 1) : 0;
  });
  useAnimatedReaction(
    () => Math.round(title.length * Math.min(1, phase.value / TITLE_PHASE)),
    (next, previous) => {
      if (next !== previous) runOnJS(setLength)(next);
    },
  );
  const buttons = React.Children.toArray(actions);
  return <View pointerEvents={active ? "auto" : "none"} accessibilityElementsHidden={!active}
    importantForAccessibility={active ? "auto" : "no-hide-descendants"}
    style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
    <View style={{ flex: 1, minWidth: 0 }}>
      <SpotlightTarget id="transaction-heading" enabled={active && transactionHeading}>
        <Text accessibilityRole="header" accessibilityLabel={title} numberOfLines={1}
          adjustsFontSizeToFit minimumFontScale={0.7}
          style={{ fontSize: 32, lineHeight: 40, includeFontPadding: false, letterSpacing: -1, fontWeight: "800", color: colors.onSurface }}>
          {(motion ? title.slice(0, length) : active ? title : "") || "\u200B"}
        </Text>
      </SpotlightTarget>
    </View>
    {buttons.length > 0 && <View style={{ flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "55%", flexShrink: 1 }}>
      {buttons.map((button, itemIndex) => (
        <HeaderAction key={React.isValidElement(button) ? button.key : itemIndex}
          phase={phase} index={itemIndex} count={buttons.length}>{button}</HeaderAction>
      ))}
    </View>}
  </View>;
}

function HeaderAction({ phase, index, count, children }: {
  phase: SharedValue<number>;
  index: number;
  count: number;
  children: React.ReactNode;
}) {
  const transition = useAnimatedStyle(() => {
    const step = (1 - TITLE_PHASE) / count;
    const weight = Math.max(0, Math.min(1, (phase.value - TITLE_PHASE - step * index) / step));
    return { opacity: weight, transform: [{ translateY: -8 * (1 - weight) }] };
  });
  return <Animated.View style={[{ flexShrink: 1, minWidth: 0 }, transition]}>{children}</Animated.View>;
}

export function TabHeaderControls({ tab, children }: { tab: ShellTab; children: React.ReactNode }) {
  const register = React.useContext(HeaderContext);
  React.useLayoutEffect(() => {
    register?.(tab, children);
  }, [register, tab, children]);
  React.useLayoutEffect(() => () => register?.(tab, null), [register, tab]);
  return register ? null : <>{children}</>;
}

export function useSharedMainHeader() {
  return React.useContext(HeaderContext) !== null;
}
