import React from "react";
import { ActionRow } from "@/components/ActionRow";
import { useAppSelector } from "@/hooks/Redux";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { navigationRef } from "@/navigation/RootNavigation";
import { useTheme } from "react-native-paper";
import { InformationModal, type InformationModalProps } from "./InformationModal";

export function ExperimentalFeaturesModal({ visible, onDismiss }: InformationModalProps) {
  const theme = useTheme();
  const workspace = useAppSelector(selectActiveWorkspace);

  const openSummary = () => {
    if (!navigationRef.isReady()) return;
    onDismiss();
    navigationRef.navigate("DatabaseSummary", { currency: workspace?.currencyCode });
  };

  return (
    <InformationModal visible={visible} onDismiss={onDismiss} title="Experimental Features" sectionPadding={4}>
      <ActionRow
        icon="clipboard-text-outline"
        label="Summary"
        description="Browse recorded transactions and totals by currency and period."
        onPress={openSummary}
        theme={theme}
      />
    </InformationModal>
  );
}
