import React from "react";
import { InformationModal, type InformationModalProps } from "./InformationModal";
import { SupportMailForm } from "../Components/SupportMailForm";

export function SuggestFeatureModal(props: InformationModalProps) {
  return (
    <InformationModal {...props} title="Suggest a Feature" artwork="feature" accent="#89651F">
      <SupportMailForm kind="feature" />
    </InformationModal>
  );
}
