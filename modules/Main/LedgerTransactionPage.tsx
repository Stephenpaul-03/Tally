import React from "react";
import { Keyboard, Pressable, TextInput, View, useWindowDimensions } from "react-native";
import { useTheme } from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { DesignText as Text } from "@/components/DesignText";
import { MainEntrance } from "@/components/animations/MainEntrance";
import { useMotionEnabled } from "@/components/animations/Motion";
import { useTabBarModePreference } from "@/components/tabbar/TabBarModePreference";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { useTabletLandscape } from "@/hooks/use-tablet-landscape";
import { SpotlightTarget } from "@/modules/Onboarding/SpotlightTour";
import type { GestureControlButtonConfig } from "@/modules/Management/Transaction/Layouts/Views/GestureDualCardLayoutView";
import type { RootParamList } from "@/navigation/types";
import { MonthPickerSheet } from "./MonthPickerSheet";
import { TabletTransactionHeading } from "./TabletTransactionHeading";

type Controls = {
  group?: GestureControlButtonConfig;
  left?: GestureControlButtonConfig;
  leftMiddle?: GestureControlButtonConfig;
  middle?: GestureControlButtonConfig;
  rightMiddle?: GestureControlButtonConfig;
  right?: GestureControlButtonConfig;
};
export function LedgerTransactionPage({ month, onMonth, entryCount, controlButtons, children, onStyle }: {
  onStyle: () => void;
  month: string;
  onMonth: (month: string) => void;
  entryCount: number;
  controlButtons: Controls;
  children: React.ReactNode;
}) {
  const { colors: c } = useTheme();
  const sidebar = useTabletLandscape();
  const tablet = useTabletLayout();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const motion = useMotionEnabled();
  const { width: fallbackWidth } = useWindowDimensions();
  const { hideLabels } = useTabBarModePreference();
  const [picker, setPicker] = React.useState(false);
  const [searchExpanded, setSearchExpanded] = React.useState(false);
  const [toolbarWidth, setToolbarWidth] = React.useState(fallbackWidth - 40);
  const searchRef = React.useRef<TextInput>(null);
  const searchProgress = useSharedValue(0);
  React.useEffect(() => {
    searchProgress.value = withTiming(searchExpanded ? 1 : 0, {
      duration: motion ? 180 : 0,
      easing: Easing.out(Easing.cubic),
    });
  }, [searchExpanded, motion, searchProgress]);
  const toolbarControls = useAnimatedStyle(() => ({
    width: Math.max(0, toolbarWidth - 50) * (1 - searchProgress.value),
    marginRight: 6 * (1 - searchProgress.value),
    opacity: 1 - searchProgress.value,
  }));
  const control = (button: GestureControlButtonConfig | undefined) =>
    button ? (
      <Pressable
        key={button.icon}
        onPress={button.onPress}
        disabled={button.disabled}
        accessibilityRole="button"
        accessibilityLabel={button.accessibilityLabel ?? button.label}
        accessibilityState={{ disabled: button.disabled }}
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          borderWidth: 0.5,
          borderColor: c.outlineVariant,
          backgroundColor: c.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={button.icon} size={20} color={c.primary} />
        {button.badgeCount || button.badgeIcon ? (
          <View
            style={{
              position: "absolute",
              top: 1,
              right: 1,
              minWidth: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: c.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {button.badgeIcon ? (
              <Icon name={button.badgeIcon} size={10} color={c.onPrimary} />
            ) : (
              <Text style={{ fontSize: 9, color: c.onPrimary }}>
                {button.badgeCount}
              </Text>
            )}
          </View>
        ) : null}
      </Pressable>
    ) : null;
  const search = controlButtons.rightMiddle?.search;
  return (
    <MainEntrance distance={0} style={{ flex: 1 }}>
      <SpotlightTarget id="transaction-heading">
        <View
          style={{
            paddingHorizontal: tablet ? 24 : 20,
            paddingTop: tablet ? 0 : 8,
            paddingBottom: 12,
          }}
        >
          {tablet ? <View style={{ marginHorizontal: -24 }}><TabletTransactionHeading month={month} count={entryCount} onMonth={() => setPicker(true)} onStyle={onStyle} /></View> : <>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginBottom: 14,
            }}
          >
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                fontSize: 36, lineHeight: 42, fontWeight: "800",
                flex: 1,
                color: c.onSurface,
              }}
            >
              Transactions
            </Text>
            <Pressable
              onPress={() => setPicker(true)}
              accessibilityRole="button"
              accessibilityLabel="Choose transaction month"
              style={{
                minHeight: 44,
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                justifyContent: "center",
                paddingHorizontal: 8,
                borderRadius: 18,
                borderWidth: 0.5,
                borderColor: c.outlineVariant,
                backgroundColor: c.surface,
              }}
            >
              <Icon
                name="calendar-month-outline"
                size={20}
                color={c.primary}
              />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  fontWeight: "700",
                  fontSize: 12,
                  color: c.onSurface,
                }}
              >
                {new Date(
                  `${month}-01T12:00:00`,
                ).toLocaleDateString(undefined, {
                  month: "short",
                  year: "numeric",
                })}
              </Text>
              <Icon
                name="chevron-down"
                size={16}
                color={c.onSurfaceVariant}
              />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Transaction style" onPress={onStyle} style={{width:44,height:44,alignItems:"center",justifyContent:"center"}}><Icon name="view-dashboard-outline" size={21} color={c.primary}/></Pressable>
            {!sidebar ? <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={() => navigation.navigate("Settings")}
              style={{
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon
                name="cog-outline"
                size={21}
                color={c.onSurface}
              />
            </Pressable> : null}
          </View>
          </>}
          <SpotlightTarget id="entry-controls">
            <View
              onLayout={(event) =>
                setToolbarWidth(event.nativeEvent.layout.width)
              }
              style={{
                flexDirection: "row",
                alignItems: "center",
                height: 44,
              }}
            >
              {tablet ? <View style={{ flexDirection: "row", gap: 6, marginRight: 8 }}>
                {control(controlButtons.left)}
                {control(controlButtons.group)}
                {control(controlButtons.leftMiddle)}
                {control(controlButtons.right)}
                {controlButtons.middle ? <Pressable accessibilityRole="button" accessibilityLabel="Add transaction" onPress={controlButtons.middle.onPress}
                  style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: c.primary, opacity: pressed ? 0.7 : 1 })}>
                  <Icon name="plus" size={20} color={c.onPrimary} />{!hideLabels ? <Text style={{ fontWeight: "700", fontSize: 14, color: c.onPrimary }}>Add</Text> : null}
                </Pressable> : null}
              </View> : <Animated.View
                pointerEvents={searchExpanded ? "none" : "auto"}
                accessibilityElementsHidden={searchExpanded}
                importantForAccessibility={
                  searchExpanded ? "no-hide-descendants" : "auto"
                }
                style={[{ overflow: "hidden" }, toolbarControls]}
              >
                <View
                  style={{
                    width: Math.max(0, toolbarWidth - 50),
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {control(controlButtons.left)}
                  {control(controlButtons.group)}
                  {control(controlButtons.leftMiddle)}
                  {control(controlButtons.right)}
                </View>
              </Animated.View>}
              {search && tablet ? <View style={{ flex: 1, minWidth: 0, height: 44, flexDirection: "row", alignItems: "center",
                paddingHorizontal: 12, borderRadius: 18, backgroundColor: c.surface, borderWidth: 0.5, borderColor: c.outlineVariant }}>
                <Icon name="magnify" size={20} color={c.primary} />
                <TextInput value={search.value} onChangeText={search.onChangeText}
                  accessibilityLabel="Search transactions" placeholder="Search" placeholderTextColor={c.onSurfaceVariant}
                  returnKeyType="search" style={{ flex: 1, minWidth: 0, height: 44, paddingHorizontal: 8,
                    fontSize: 14, color: c.onSurface, fontFamily: "Figtree-400" }} />
                {search.value ? <Pressable accessibilityRole="button" accessibilityLabel="Clear transaction search"
                  onPress={() => search.onChangeText("")} style={{ width: 36, height: 44, alignItems: "center", justifyContent: "center" }}>
                  <Icon name="close" size={18} color={c.onSurfaceVariant} />
                </Pressable> : null}
              </View> : search ? (
                <View
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: 44,
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: searchExpanded ? 8 : 0,
                    borderRadius: 18,
                    backgroundColor: c.surface,
                    borderWidth: 0.5,
                    borderColor: c.outlineVariant,
                  }}
                >
                  {searchExpanded ? (
                    <>
                      <Icon
                        name="magnify"
                        size={18}
                        color={c.onSurfaceVariant}
                      />
                      <TextInput
                        autoFocus
                        ref={searchRef}
                        value={search.value}
                        onChangeText={search.onChangeText}
                        onFocus={() => setSearchExpanded(true)}
                        onBlur={() => setSearchExpanded(false)}
                        accessibilityLabel="Search transactions"
                        placeholder="Search"
                        placeholderTextColor={c.onSurfaceVariant}
                        returnKeyType="search"
                        style={{
                          flex: 1,
                          minWidth: 0,
                          height: 44,
                          paddingHorizontal: 4,
                          fontSize: 12,
                          color: c.onSurface,
                          fontFamily: "Figtree-400",
                        }}
                      />
                    </>
                  ) : (
                    <Pressable
                      onPress={() => setSearchExpanded(true)}
                      accessibilityRole="button"
                      accessibilityLabel="Open transaction search"
                      style={{
                        flex: 1,
                        height: 44,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon
                        name="magnify"
                        size={20}
                        color={c.primary}
                      />
                    </Pressable>
                  )}
                  {searchExpanded ? (
                    <Pressable
                      onPress={() => {
                        if (search.value) search.onChangeText("");
                        else {
                          searchRef.current?.blur();
                          Keyboard.dismiss();
                        }
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={
                        search.value
                          ? "Clear transaction search"
                          : "Close transaction search"
                      }
                      style={{
                        width: 44,
                        height: 44,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon
                        name="close"
                        size={16}
                        color={c.onSurfaceVariant}
                      />
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          </SpotlightTarget>
        </View>
      </SpotlightTarget>
      {children}
      <MonthPickerSheet visible={picker} month={month} onChange={onMonth} onDismiss={() => setPicker(false)} />
    </MainEntrance>
  );
}
