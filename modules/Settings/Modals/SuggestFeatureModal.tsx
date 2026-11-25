import React from "react";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";

export function SuggestFeatureModal(props: InformationModalProps) {
  const link = supportLinks.suggestFeature;
  return (
    <InformationModal {...props} title="Suggest a Feature" link={link} action="Suggest a feature">
      <InformationText>Describe the task you’re trying to do and how the change would help.</InformationText>
      {!link ? <InformationText>Feature suggestions are coming soon.</InformationText> : null}
    </InformationModal>
  );
}
