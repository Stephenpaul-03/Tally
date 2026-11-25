import React from "react";
import { Alert, Linking, ScrollView } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { InlineSettingsModalContext } from "../Layouts/SettingsDetailContext";
import { SettingsHeader } from "../Components/SettingsHeader";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";

export type InformationModalProps = { visible: boolean; onDismiss: () => void };

export function InformationModal({ visible, onDismiss, title, children, link, action }: InformationModalProps & {
  title: string;
  children: React.ReactNode;
  link?: string | null;
  action?: string;
}) {
  const { colors } = useTheme();
  return (
    <InlineSettingsModalContext.Provider value={false}>
      <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet" zIndex={1200}
        contentContainerStyle={{ backgroundColor: colors.background, borderTopLeftRadius: 40,
          borderTopRightRadius: 40, maxHeight: "92%", overflow: "hidden" }}>
        <SettingsSheetHandle />
        <SettingsHeader title={title} onBack={onDismiss} modal />
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 12, padding: 24 }}>
          {children}
          {link && action ? <Button mode="contained" onPress={() => {
            void Linking.openURL(link).catch(() => Alert.alert("Couldn't open the link", "Please try again."));
          }}>{action}</Button> : null}
        </ScrollView>
      </AnimatedPaperModal>
    </InlineSettingsModalContext.Provider>
  );
}

export function InformationText({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <Text style={{ color: colors.onSurface, fontSize: 15, lineHeight: 23 }}>{children}</Text>;
}
