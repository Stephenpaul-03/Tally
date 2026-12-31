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
  const closeSearch = React.useCallback(() => {
    onQueryChange?.("");
    onSearchOpenChange?.(false);
  }, [onQueryChange, onSearchOpenChange]);
  const openSearch = React.useCallback(() => {
    onSearchOpenChange?.(true);
  }, [onSearchOpenChange]);
  const searchEnabled = Boolean(onQueryChange && onSearchOpenChange);
  const actionButtonStyle = [
    SettingsStyles.backButton,
    {
      ...({ width: 44, height: 44, borderWidth: 0 }),
      backgroundColor: tonalButtonSurface(theme),
      borderColor: theme.colors.outlineVariant,
    },
  ];
  const searchAction = searchEnabled ? (
    <TouchableRipple
      onPress={openSearch}
      borderless
      style={actionButtonStyle}
      accessibilityLabel="Open search"
    >
      <MaterialCommunityIcons
        name="magnify"
        size={21}
        color={theme.colors.onSurface}
      />
    </TouchableRipple>
  ) : null;
  const rightAction =
    (searchEnabled ? (
      <View style={{ alignItems: "center", flexDirection: "row", gap: 8 }}>
        {rightAccessoryBeforeSearch ?? rightAccessory}
        {searchAction}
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

  if (searchOpen && searchEnabled) {
    return (
      <SettingsLayoutView style={[SettingsStyles.header, containerStyle]}>
        <View style={SettingsStyles.headerCenter}>
          <UniversalSearchBar
            bg={theme.colors.background}
            value={query}
            onChangeText={onQueryChange!}
            placeholder={searchPlaceholder ?? `Search ${title.toLowerCase()}`}
            autoFocus
            containerStyle={{
              height: 44,
              borderRadius: 12,
              marginHorizontal: 0,
            }}
          />
        </View>
        <TouchableRipple
          onPress={closeSearch}
          borderless
          style={actionButtonStyle}
          accessibilityLabel="Close search"
        >
          <MaterialCommunityIcons
            name="close"
            size={21}
            color={theme.colors.onSurface}
          />
        </TouchableRipple>
      </SettingsLayoutView>
    );
  }

  return (
    <SettingsLayoutView
      style={[SettingsStyles.header, embedded && { flexWrap: "wrap" }, containerStyle]}>
      {embedded ? null : onBack && !searchOpen ? (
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
            adjustsFontSizeToFit={!embedded && true}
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
  );
}
