import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { settingsShape } from "@/theme/settingsShape";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { SheetCard } from "@/components/SheetCard";
import type { THEME_PRESETS, ThemeId } from "@/theme/presets";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { SectionLabel } from "../Components/SectionLabel";
import { SettingsSearchHighlight } from "../Components/SettingsSearchHighlight";
import { SettingsSwitch } from "../Components/SettingsSwitch";
import { SettingsHeader } from "../Components/SettingsHeader";
import { useSettings } from "../hooks";
import { SettingsStyles } from "../Styles";
import { SettingsDetailContext } from "../Layouts/SettingsDetailContext";

export type ModeOption = "light" | "dark" | "system";

const MODE_OPTIONS: { id: ModeOption; label: string; icon: string }[] = [
  { id: "light", label: "Light", icon: "weather-sunny" },
  { id: "dark", label: "Dark", icon: "weather-night" },
  { id: "system", label: "System", icon: "cellphone-cog" },
];

type SheetProps = {
  visible: boolean;
  onDismiss: () => void;
};

type ContentProps = {
  modal?: boolean;
  onBack: () => void;
};

type ThemeOption = [ThemeId, (typeof THEME_PRESETS)[ThemeId]];
const ACCENT_GAP = 8;

type AppearanceSectionProps = {
  activeModeId: ModeOption;
  onModeSelect: (id: ModeOption) => void;
  themeId: ThemeId;
  onThemeSelect: (id: ThemeId) => void;
  themeOptions: ThemeOption[];
  trueBlack: boolean;
  onTrueBlackChange: (enabled: boolean) => void;
  disabled?: boolean;
  compact?: boolean;
  section?: "mode" | "colors" | "all";
  scrollRef?: React.RefObject<ScrollView | null>;
};

export function AppearanceSection({
  activeModeId,
  onModeSelect,
  themeId,
  onThemeSelect,
  themeOptions,
  trueBlack,
  onTrueBlackChange,
  disabled = false,
  compact = false,
  section = "all",
  scrollRef,
}: AppearanceSectionProps) {
  const theme = useTheme();
  const embedded = React.useContext(SettingsDetailContext);
  const [gridWidth, setGridWidth] = React.useState(0);
  const accentColumns = embedded ? gridWidth >= 600 ? 6 : gridWidth >= 360 ? 4 : 3 : 3;
  const cardWidth =
    gridWidth > 0
      ? Math.floor((gridWidth - ACCENT_GAP * (accentColumns - 1)) / accentColumns)
      : undefined;
  const primary = theme.colors.primary;

  const content = (
    <>
      {section !== "colors" ? (
        <>
          <SectionLabel label="Main theme" />
          <SheetCard
            theme={theme}
            style={[
              appearanceStyles.cardContent,
              compact && { marginBottom: 8 },
            ]}
          >
            <SettingsSearchHighlight target="Theme Mode" scrollRef={scrollRef}>
              <View style={SettingsStyles.segRow}>
              {MODE_OPTIONS.map((opt) => {
                const active = activeModeId === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={`${opt.label} theme`}
                    accessibilityState={{ selected: active, disabled }}
                    onPress={() => onModeSelect(opt.id)}
                    style={[
                      SettingsStyles.seg,
                      settingsShape(theme),
                      {
                        backgroundColor: theme.colors.background,
                        borderColor: active
                          ? theme.colors.secondary
                          : theme.colors.outlineVariant,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={opt.icon as any}
                      size={18}
                      color={
                        active
                          ? theme.colors.onSecondaryContainer
                          : theme.colors.onSurfaceVariant
                      }
                    />
                    <Text
                      style={[
                        SettingsStyles.segLabel,
                        {
                          color: active
                            ? theme.colors.onSecondaryContainer
                            : theme.colors.onSurfaceVariant,
                          fontWeight: active ? "600" : "400",
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
              </View>
            </SettingsSearchHighlight>
            <SettingsSearchHighlight target="AMOLED Dark Mode" scrollRef={scrollRef}>
            <Pressable
              disabled={disabled}
              accessibilityRole="switch"
              accessibilityLabel="AMOLED dark mode"
              accessibilityState={{ checked: trueBlack, disabled }}
              onPress={() => onTrueBlackChange(!trueBlack)}
              style={({ pressed }) => [
                SettingsStyles.row,
                appearanceStyles.amoledRow,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <View style={SettingsStyles.rowLeft}>
                <View style={SettingsStyles.rowIcon}>
                  <MaterialCommunityIcons
                    name="theme-light-dark"
                    size={18}
                    color={theme.colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      SettingsStyles.rowTitle,
                      { color: theme.colors.onSurface, fontWeight: "700" },
                    ]}
                  >
                    AMOLED dark mode
                  </Text>
                  <Text
                    style={[
                      SettingsStyles.rowSub,
                      { color: theme.colors.onSurfaceVariant },
                    ]}
                  >
                    Use true black surfaces in dark mode
                  </Text>
                </View>
              </View>
              <SettingsSwitch
                accessibilityLabel="AMOLED dark mode"
                disabled={disabled}
                value={trueBlack}
                onValueChange={onTrueBlackChange}
              />
            </Pressable>
            </SettingsSearchHighlight>
          </SheetCard>
        </>
      ) : null}
      {section !== "mode" ? (
        <>
          <SectionLabel label="Accent colors" />
          <SheetCard
            theme={theme}
            style={[
              appearanceStyles.cardContent,
              compact && { marginBottom: 8 },
            ]}
          >
            <View
              style={appearanceStyles.accentGrid}
              onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
            >
              {themeOptions.map(([id, preset]) => {
                const active = themeId === id;
                return (
                  <Pressable
                    key={id}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={`${preset.label} accent`}
                    accessibilityState={{ selected: active, disabled }}
                    onPress={() => onThemeSelect(id)}
                    style={[
                      appearanceStyles.accentCard,
                      settingsShape(theme),
                      cardWidth != null && { width: cardWidth },
                      embedded && { minHeight: 84 },
                      {
                        backgroundColor: active
                          ? theme.colors.primaryContainer
                          : theme.colors.background,
                        borderColor: active
                          ? primary
                          : theme.colors.outlineVariant,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        appearanceStyles.swatchDot,
                        { backgroundColor: preset.primarySeed },
                      ]}
                    >
                      {active ? (
                        <MaterialCommunityIcons
                          color="#fff"
                          name="check"
                          size={14}
                        />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        appearanceStyles.accentLabel,
                        {
                          color: active
                            ? theme.colors.onPrimaryContainer
                            : theme.colors.onSurface,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </SheetCard>
        </>
      ) : null}
    </>
  );
  return compact ? <View style={{ gap: 10 }}>{content}</View> : content;
}

function SheetShell({
  children,
  onDismiss,
  visible,
}: SheetProps & {
  children: React.ReactNode;
}) {
  const theme = useTheme();

  return (
    <AnimatedPaperModal
      visible={visible}
      onDismiss={onDismiss}
      presentation="sheet"
      contentContainerStyle={{
        backgroundColor: theme.colors.background,
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        maxHeight: "92%",
        overflow: "hidden",
      }}
      includeBottomInset={false}
    >
      <SettingsSheetHandle />
      {children}
    </AnimatedPaperModal>
  );
}

function AppearanceContent({ modal = false, onBack }: ContentProps) {
  const embedded = React.useContext(SettingsDetailContext);
  const scrollRef = React.useRef<ScrollView>(null);
  const {
    activeModeId,
    handleModeSelect,
    setThemeId,
    setTrueBlack,
    themeId,
    themeOptions,
    trueBlack,
  } = useSettings();
  const appearanceProps = {
    activeModeId,
    onModeSelect: handleModeSelect,
    themeId,
    onThemeSelect: setThemeId,
    themeOptions: themeOptions.filter(([id]) => !["slate", "terracotta", "sage"].includes(id)),
    trueBlack,
    onTrueBlackChange: setTrueBlack,
  };

  return (
    <>
      <SettingsHeader title="Appearance" onBack={onBack} modal={modal} />
      <ScrollView
        ref={scrollRef}
        style={embedded ? { flex: 1, minHeight: 0 } : { flexGrow: 0 }}
        contentContainerStyle={SettingsStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <AppearanceSection {...appearanceProps} section="all" scrollRef={scrollRef} />
      </ScrollView>
    </>
  );
}

export function AppearanceModal({ visible, onDismiss }: SheetProps) {
  return (
    <SheetShell visible={visible} onDismiss={onDismiss}>
      <AppearanceContent modal onBack={onDismiss} />
    </SheetShell>
  );
}

const appearanceStyles = StyleSheet.create({
  accentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: ACCENT_GAP,
    rowGap: ACCENT_GAP,
  },
  accentCard: {
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    padding: 12,
  },
  swatchDot: {
    alignItems: "center",
    borderRadius: 14,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  accentLabel: {
    fontSize: 12,
    fontWeight: "500",
  },
  amoledRow: {
    paddingHorizontal: 0,
    paddingBottom: 2,
  },
  cardContent: {
    padding: 10,
  },
});
