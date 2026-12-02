import { SettingsEntranceItem, SettingsStagger } from "@/components/animations/SettingsCardEntrance";
import { DesignText as Text } from "@/components/DesignText";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { categoryTone } from "@/theme/sage";
import React from "react";
import { Alert, Linking, ScrollView, StyleSheet, View } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { SettingsSearchHighlight } from "../Components/SettingsSearchHighlight";
import { InformationArtwork, type InformationArtworkKind } from "../Components/InformationArtwork";
import { SettingsHeader } from "../Components/SettingsHeader";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { InlineSettingsModalContext } from "../Layouts/SettingsDetailContext";

export type InformationModalProps = { visible: boolean; onDismiss: () => void };

export function InformationModal({ visible, onDismiss, title, artwork, accent, children, link, action }: InformationModalProps & {
  title: string;
  artwork: InformationArtworkKind;
  accent: string;
  children: React.ReactNode;
  link?: string | null;
  action?: string;
}) {
  const { colors, dark } = useTheme();
  const [illustration, ink] = categoryTone("", dark, accent);
  return (
    <InlineSettingsModalContext.Provider value={false}>
      <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet" keyboardAware zIndex={1200}
        contentContainerStyle={{ backgroundColor: colors.background, borderTopLeftRadius: 40,
          borderTopRightRadius: 40, maxHeight: "92%", overflow: "hidden" }}>
        <SettingsSheetHandle />
        <SettingsHeader title={title} centerContent={<View />} onBack={onDismiss} modal />
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <SettingsEntranceItem>
            <SettingsSearchHighlight target={title}>
              <View style={[styles.hero, { backgroundColor: illustration }]}>
                <InformationArtwork kind={artwork} ink={ink} surface={colors.surface} tint={illustration} />
                <Text accessibilityRole="header" style={[styles.title, { color: ink }]}>{title}</Text>
              </View>
            </SettingsSearchHighlight>
          </SettingsEntranceItem>
          <SettingsStagger>
            {children}
            {link && action ? <Button mode="contained" onPress={() => {
              void Linking.openURL(link).catch(() => Alert.alert("Couldn't open the link", "Please try again."));
            }}>{action}</Button> : null}
          </SettingsStagger>
        </ScrollView>
      </AnimatedPaperModal>
    </InlineSettingsModalContext.Provider>
  );
}

export function InformationText({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <Text style={{ color: colors.onSurface, fontSize: 15, lineHeight: 23 }}>{children}</Text>;
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingHorizontal: 24, paddingBottom: 28 },
  hero: { paddingHorizontal: 16, paddingTop: 9, paddingBottom: 15, borderRadius: 28, alignItems: "center", gap: 2 },
  title: { fontSize: 25, fontWeight: "800", textAlign: "center" },
});
