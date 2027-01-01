import React from "react";
import { supportLinks } from "../supportLinks";
import { InformationModal, InformationSection, InformationText, type InformationModalProps } from "./InformationModal";

export function SuggestFeatureModal(props: InformationModalProps) {
  return (
    <InformationModal {...props} title="Suggest a Feature" link={supportLinks.suggestFeature} action="Open feature request" primaryIcon="lightbulb-outline"
      intro={<InformationText>Describe what you are trying to do and how the feature would help.</InformationText>}
      links={[
        { label: "Read the support guide", url: supportLinks.support, icon: "book-open-outline" },
      ]}>
      <InformationSection title="Public posts">GitHub issues are public. Leave out account details, transaction records and other private information.</InformationSection>
    </InformationModal>
  );
}
