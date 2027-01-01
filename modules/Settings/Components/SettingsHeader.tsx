import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useMotionEnabled } from "@/components/animations/Motion";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { BackButton } from "@/components/backbutton/BackButton";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { typography } from "@/theme/typography";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { TouchableRipple, useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { SettingsStyles } from "../Styles";
import { SettingsDetailContext } from "../Layouts/SettingsDetailContext";
import { SettingsSearchHighlight } from "./SettingsSearchHighlight";
import { SettingsLayoutView } from "./SettingsLayoutView";

type Props = {
  containerStyle?: StyleProp<ViewStyle>;
  title?: string;
  searchTarget?: string;
  onBack?: () => void;
  centerContent?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  rightAccessoryBeforeSearch?: React.ReactNode;
  rightIcon?: string;
  onRightPress?: () => void;
  rightAccessibilityLabel?: string;
  searchOpen?: boolean;
  query?: string;
  onQueryChange?: (value: string) => void;
  onSearchOpenChange?: (value: boolean) => void;
  searchPlaceholder?: string;
  modal?: boolean;
  compactTitle?: boolean;
};

export function SettingsHeader({
  onBack,
  containerStyle,
  title = "Settings",
  searchTarget = title,
  centerContent,
  rightAccessory,
  rightAccessoryBeforeSearch,
  rightIcon,
  onRightPress,
  rightAccessibilityLabel = "Header action",
  searchOpen = false,
  query = "",
  onQueryChange,
  onSearchOpenChange,
  searchPlaceholder,
  modal = false,
  compactTitle = false,
}: Props) {
  const theme = useTheme<ExtendedMD3Theme>();
  const embedded = React.useContext(SettingsDetailContext);
  const motion = useMotionEnabled();
  const searchEnabled = Boolean(onQueryChange && onSearchOpenChange);
  const [searchWidth, setSearchWidth] = React.useState(44);
  const searchProgress = useSharedValue(0);
  React.useEffect(() => {
    searchProgress.value = withTiming(searchOpen ? 1 : 0, {
      duration: motion ? 180 : 0,
      easing: Easing.out(Easing.cubic),
    });
  }, [motion, searchOpen, searchProgress]);
  const controls = useAnimatedStyle(() => ({
    opacity: 1 - searchProgress.value,
    transform: [{ translateX: -12 * searchProgress.value }],
  }));
  const actionButtonStyle = [
    SettingsStyles.backButton,
    {
      ...({ width: 44, height: 44, borderWidth: 0 }),
      backgroundColor: tonalButtonSurface(theme),
      borderColor: theme.colors.outlineVariant,
    },
  ];
  const rightAction =
    (searchEnabled ? (
      <View style={{ alignItems: "center", flexDirection: "row", gap: 8 }}>
        {rightAccessoryBeforeSearch ?? rightAccessory}
        <View style={{ width: 44, height: 44 }} />
      </View>
    ) : null) ??
    rightAccessory ??
    (rightIcon && onRightPress ? (
      <TouchableRipple
        onPress={onRightPress}
        borderless
        style={actionButtonStyle}
        accessibilityLabel={rightAccessibilityLabel}
      >
        <MaterialCommunityIcons
          name={rightIcon as any}
          size={21}
          color={theme.colors.onSurface}
        />
      </TouchableRipple>
    ) : (
      <View
        style={[
          SettingsStyles.headerActionPlaceholder,
          { width: 44, height: 44 },
        ]}
      />
    ));

  return (
    <View>
      <Animated.View pointerEvents={searchOpen ? "none" : "auto"}
        importantForAccessibility={searchOpen ? "no-hide-descendants" : "auto"} style={controls}>
        <SettingsLayoutView
        style={[SettingsStyles.header, embedded && { flexWrap: "wrap" }, compactTitle && { paddingTop: 6, paddingBottom: 6 }, containerStyle]}>
          {embedded ? null : onBack ? (
            modal ? (
              <TouchableRipple
                onPress={onBack}
                borderless
                style={actionButtonStyle}
                accessibilityLabel="Close"
              >
                <MaterialCommunityIcons
                  name="close"
                  size={21}
                  color={theme.colors.onSurface}
                />
              </TouchableRipple>
            ) : (
              <BackButton
                onPress={onBack}
                theme={theme}
                size={44}
                backgroundColor={
                  tonalButtonSurface(theme)
                }
              />
            )
          ) : (
            <View
              style={[
                SettingsStyles.backButton,
                SettingsStyles.headerActionPlaceholder,
                { borderColor: "transparent", opacity: 0 },
                { width: 44, height: 44 },
              ]}
            />
          )}
          <View style={[SettingsStyles.headerCenter, embedded && { flexGrow: 1, flexShrink: compactTitle ? 1 : 0, flexBasis: compactTitle ? 0 : "auto" }]}>
            {centerContent ? (
              centerContent
            ) : (
              <SettingsSearchHighlight target={searchTarget}>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit={compactTitle || !embedded}
                minimumFontScale={0.65}
                style={[
                  SettingsStyles.headerTitle,
                  {
                    ...typography.editorial.sectionLabel,
                    color: theme.colors.onSurface,
                    ...({
                          fontFamily: "Figtree-800",
                          fontSize: compactTitle ? 22 : embedded || !modal ? 36 : 24,
                          lineHeight: compactTitle ? 28 : embedded || !modal ? 44 : 32,
                          letterSpacing: -1,
                        }),
                  },
                ]}
              >
                {title}
              </Text>
              </SettingsSearchHighlight>
            )}
          </View>
          {embedded ? <SettingsLayoutView style={{ flexShrink: 0, alignItems: "flex-start" }}>
            {rightAction}
          </SettingsLayoutView> : rightAction}
        </SettingsLayoutView>
      </Animated.View>
      {searchEnabled ? <View pointerEvents="box-none"
        style={{ position: "absolute", top: 0, bottom: 0, left: 20, right: 20, justifyContent: "center" }}
        onLayout={event => setSearchWidth(event.nativeEvent.layout.width)}>
        <UniversalSearchBar bg={tonalButtonSurface(theme)} value={query}
          onChangeText={onQueryChange!} placeholder={searchPlaceholder ?? "Search " + title.toLowerCase()}
          autoFocus={searchOpen} containerStyle={{ height: 44, borderRadius: 22 }}
          animation={{ expanded: searchOpen, onExpandedChange: onSearchOpenChange!, mode: "right",
            collapsedWidth: 44, expandedWidth: searchWidth, duration: motion ? 180 : 0,
            clearOnCollapse: true, keepCloseVisible: true }} />
      </View> : null}
    </View>
  );
}
