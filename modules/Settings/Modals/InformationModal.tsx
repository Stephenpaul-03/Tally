import { SettingsEntranceItem } from "@/components/animations/SettingsCardEntrance";
import { DesignText as Text } from "@/components/DesignText";
import { AnimatedPaperModal } from "@/components/modal/modal";
import React from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "react-native-paper";
import { SettingsSearchHighlight } from "../Components/SettingsSearchHighlight";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { MotionItem } from "@/components/animations/Motion";
import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { InlineSettingsModalContext } from "../Layouts/SettingsDetailContext";

export type InformationModalProps = { visible: boolean; onDismiss: () => void };

export function InformationModal({ visible, onDismiss, title, children, intro, link, action, primaryIcon = "open-in-new", links = [], sectionPadding = 16 }: InformationModalProps & {
  title: string;
  children?: React.ReactNode;
  intro?: React.ReactNode;
  primaryIcon?: string;
  sectionPadding?: number;
  link?: string | null;
  action?: string;
  links?: { label: string; url: string; icon: string }[];
}) {
  const { colors } = useTheme();
  const actions = link && action ? [{ label: action, url: link, icon: primaryIcon }, ...links] : links;
  return (
    <InlineSettingsModalContext.Provider value={false}>
      <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet" zIndex={1200}
        contentContainerStyle={{ backgroundColor: colors.background, borderTopLeftRadius: 40,
          borderTopRightRadius: 40, maxHeight: "92%", overflow: "hidden" }}>
        <SettingsSheetHandle />
        <MotionItem active={visible} style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={"Close "+title} onPress={onDismiss} style={{width:44,height:44,borderRadius:22,backgroundColor:colors.surfaceVariant,alignItems:"center",justifyContent:"center"}}><Icon name="close" size={22} color={colors.onSurface}/></Pressable>
          <Text accessibilityRole="header" style={{flex:1,fontSize:24,lineHeight:32,fontWeight:"800",letterSpacing:-1,color:colors.onSurface}}>{title}</Text>
        </MotionItem>
        <ScrollView style={{ flexGrow: 0, flexShrink:1, minHeight:0 }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {intro ? <SettingsEntranceItem index={1} style={{ gap: 8 }}>{intro}</SettingsEntranceItem> : null}
          {children ? <SettingsEntranceItem index={2}>
            <SettingsSearchHighlight target={title}>
              <View style={{ borderRadius: 24, backgroundColor: colors.surface, overflow: "hidden" }}>
                {React.Children.toArray(children).map((section, index) => (
                  <View key={index} style={[{ padding: sectionPadding }, index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.outlineVariant,
                  }]}>{section}</View>
                ))}
              </View>
            </SettingsSearchHighlight>
          </SettingsEntranceItem> : null}
          {actions.length > 0 ? <View style={{ gap: 8 }}>
            {actions.map(({ label, url, icon }, index) => {
              const primary = index === 0;
              const foreground = primary ? colors.onPrimary : colors.primary;
              return <SettingsEntranceItem key={label} index={index + 3}>
                <Pressable accessibilityRole="link" accessibilityLabel={label}
                  onPress={() => void Linking.openURL(url).catch(() => Alert.alert("Couldn't open the link", "Please try again."))}
                  style={({ pressed }) => [styles.action, {
                    backgroundColor: primary ? colors.primary : colors.surface,
                    borderColor: primary ? colors.primary : colors.outline,
                    opacity: pressed ? 0.72 : 1,
                  }]}>
                  <Icon name={icon as React.ComponentProps<typeof Icon>["name"]} size={20} color={foreground} />
                  <Text variant="labelLarge" style={{ flexShrink: 1, color: foreground }}>{label}</Text>
                </Pressable>
              </SettingsEntranceItem>;
            })}
          </View> : null}
        </ScrollView>
      </AnimatedPaperModal>
    </InlineSettingsModalContext.Provider>
  );
}

export function InformationText({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <Text style={{ color: colors.onSurfaceVariant, fontSize: 15, lineHeight: 23 }}>{children}</Text>;
}

export function InformationSection({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return <View style={{ gap: 4 }}>
    <Text accessibilityRole="header" style={{ color: colors.onSurface, fontWeight: "800" }}>{title}</Text>
    <InformationText>{children}</InformationText>
  </View>;
}

const styles = StyleSheet.create({
  header:{flexDirection:"row",alignItems:"center",gap:12,paddingHorizontal:20,paddingTop:16,paddingBottom:12},
  action: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    minHeight: 50, borderRadius: 25, borderWidth: 1, paddingHorizontal: 18, paddingVertical: 10 },
  content: { gap: 16, paddingHorizontal: 20, paddingTop:8,paddingBottom: 20 },
});
