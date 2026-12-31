import { SettingsEntranceItem, SettingsStagger } from "@/components/animations/SettingsCardEntrance";
import { DesignText as Text } from "@/components/DesignText";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { SheetCard } from "@/components/SheetCard";
import React from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { SettingsSearchHighlight } from "../Components/SettingsSearchHighlight";
import { type InformationArtworkKind } from "../Components/InformationArtwork";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { MotionItem } from "@/components/animations/Motion";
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
  const theme = useTheme();
  const { colors } = theme;
  void artwork; void accent;
  return (
    <InlineSettingsModalContext.Provider value={false}>
      <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet" keyboardAware zIndex={1200}
        contentContainerStyle={{ backgroundColor: colors.background, borderTopLeftRadius: 40,
          borderTopRightRadius: 40, maxHeight: "92%", overflow: "hidden" }}>
        <SettingsSheetHandle />
        <MotionItem active={visible} style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={"Close "+title} onPress={onDismiss} style={{width:44,height:44,borderRadius:22,backgroundColor:colors.surfaceVariant,alignItems:"center",justifyContent:"center"}}><Icon name="close" size={22} color={colors.onSurface}/></Pressable>
          <Text accessibilityRole="header" style={{flex:1,fontSize:24,lineHeight:32,fontWeight:"800",color:colors.onSurface}}>{title}</Text>
        </MotionItem>
        <ScrollView style={{ flexGrow: 0, flexShrink:1, minHeight:0 }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <SettingsStagger>
            <SettingsEntranceItem>
              <SettingsSearchHighlight target={title}><SheetCard theme={theme} style={{marginHorizontal:0,padding:16,gap:14,borderRadius:24}}>{children}</SheetCard></SettingsSearchHighlight>
            </SettingsEntranceItem>
            {link && action ? <SettingsEntranceItem><Button mode="contained" icon="open-in-new" contentStyle={{minHeight:50}} onPress={() => {
              void Linking.openURL(link).catch(() => Alert.alert("Couldn't open the link", "Please try again."));
            }}>{action}</Button></SettingsEntranceItem> : null}
          </SettingsStagger>
        </ScrollView>
      </AnimatedPaperModal>
    </InlineSettingsModalContext.Provider>
  );
}

export function InformationText({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <Text style={{ color: colors.onSurfaceVariant, fontSize: 15, lineHeight: 23 }}>{children}</Text>;
}

const styles = StyleSheet.create({
  header:{flexDirection:"row",alignItems:"center",gap:12,paddingHorizontal:20,paddingTop:16,paddingBottom:12},
  content: { gap: 16, paddingHorizontal: 20, paddingTop:8,paddingBottom: 20 },
  hero: { paddingHorizontal: 16, paddingTop: 9, paddingBottom: 15, borderRadius: 28, alignItems: "center", gap: 2 },
  title: { fontSize: 25, fontWeight: "800", textAlign: "center" },
});
