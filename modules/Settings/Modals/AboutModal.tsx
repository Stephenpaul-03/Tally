import { SettingsSheetHandle } from "../Components/SettingsSheetHandle";
import { useOnboardingTour } from "@/modules/Onboarding/SpotlightTour";
import { navigationRef } from "@/navigation/RootNavigation";
import { ActionRow } from "@/components/ActionRow";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { SheetCard } from "@/components/SheetCard";
import Constants from "expo-constants";
import React from "react";
import { Image, ScrollView, View } from "react-native";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { destinationModals, type InformationDestination } from "./destinationModals";
import { SectionLabel } from "../Components/SectionLabel";
import { SettingsSearchHighlight } from "../Components/SettingsSearchHighlight";
import { SettingsHeader } from "../Components/SettingsHeader";
import { SettingsStyles } from "../Styles";
import { DeveloperModal } from "./DeveloperModal";

type Props = {
  visible: boolean;
  onDismiss: () => void;
};

export function AboutModal({ visible, onDismiss }: Props) {
  const theme = useTheme();
  const scrollRef = React.useRef<ScrollView>(null);
  const { start: startTour } = useOnboardingTour();
  const versionTaps = React.useRef(0);
  const [developerVisible, setDeveloperVisible] = React.useState(false);
  React.useEffect(() => {
    if (!visible) {
      versionTaps.current = 0;
      setDeveloperVisible(false);
    }
  }, [visible]);
  const onVersionPress = () => {
    versionTaps.current += 1;
    if (versionTaps.current === 7) {
      versionTaps.current = 0;
      setDeveloperVisible(true);
    }
  };
  const appVersion = Constants.expoConfig?.version ?? "0.1.0";
  const [destination, setDestination] = React.useState<InformationDestination | null>(null);
  const closeDestination = () => setDestination(null);

  return (
    <>
      <AnimatedPaperModal
        visible={visible}
        onDismiss={onDismiss}
        presentation="sheet"
        dismissable={!developerVisible && !destination}
        escapeEnabled={!developerVisible && !destination}
        contentContainerStyle={{
          backgroundColor: theme.colors.background,
          borderTopLeftRadius: 40,
          borderTopRightRadius: 40,
          maxHeight: "92%",
        }}
      >
        <SettingsSheetHandle />
        <SettingsHeader title="About" onBack={onDismiss} />
        <ScrollView ref={scrollRef}
          contentContainerStyle={SettingsStyles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20 }}>
            <Image source={require("@/assets/images/icon.png")} style={{ width: 64, height: 64, borderRadius: 18 }} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="titleLarge">Tally</Text>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Track spending, plan ahead and see where your money goes.
              </Text>
            </View>
          </View>
          <SectionLabel label="Info" />
          <SheetCard theme={theme}>
            <ActionRow
              icon="cellphone-information"
              label="About App"
              description="More details about Tally"
              onPress={() => setDestination("app")}
              theme={theme}
              showChevron
            />
            <ActionRow
              icon="account-hard-hat-outline"
              label="About Developer"
              description="More details about the developer"
              onPress={() => setDestination("developer")}
              theme={theme}
              showChevron
            />
          </SheetCard>

          <SectionLabel label="Legal" />
          <SheetCard theme={theme}>
            <ActionRow
              icon="shield-check-outline"
              label="Privacy Policy"
              description="How your data is handled"
              onPress={() => setDestination("privacy")}
              theme={theme}
              showChevron
            />
            <ActionRow icon="file-certificate-outline" label="Terms and Conditions" description="Conditions for using Tally" onPress={() => setDestination("terms")} theme={theme} showChevron />
            <ActionRow icon="database-lock-outline" label="Data Handling" description="Local records, exports and widgets" onPress={() => setDestination("data")} theme={theme} showChevron />
            <ActionRow
              icon="file-document-outline"
              label="Open Source Licenses"
              description="Third-party acknowledgements"
              onPress={() => setDestination("licenses")}
              theme={theme}
              showChevron
            />
          </SheetCard>

          <SectionLabel label="Version" />
          <SheetCard theme={theme}>
            <SettingsSearchHighlight target="Version" scrollRef={scrollRef}>
            <ActionRow
              icon="information-outline"
              label="Version"
              description="Installed app build"
              onPress={onVersionPress}
              theme={theme}
              showChevron={false}
              rightElement={
                <Text
                  style={{
                    color: theme.colors.onSurfaceVariant,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  {appVersion}
                </Text>
              }
            />
            </SettingsSearchHighlight>
          </SheetCard>
        </ScrollView>
      </AnimatedPaperModal>

      <DeveloperModal
        visible={visible && developerVisible}
        onDismiss={() => setDeveloperVisible(false)}
        onPreviewTour={() => {
          setDeveloperVisible(false);
          onDismiss();
          startTour({ preview: true });
          if (navigationRef.isReady()) navigationRef.resetRoot({ index: 0, routes: [{ name: "Transactions" }] });
        }}
        onPreviewOnboarding={() => {
          setDeveloperVisible(false);
          onDismiss();
          if (navigationRef.isReady()) navigationRef.navigate("Onboarding", { preview: true });
        }}
      />

      {(["app", "developer", "privacy", "terms", "data", "licenses"] as const).map(key => {
        const Modal = destinationModals[key];
        return <Modal key={key} visible={destination === key} onDismiss={closeDestination} />;
      })}
    </>
  );
}
