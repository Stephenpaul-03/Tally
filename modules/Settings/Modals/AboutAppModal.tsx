import React from "react";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";

export function AboutAppModal(props: InformationModalProps) {
  return (
    <InformationModal {...props} title="About App">
      <InformationText>Tally helps you track income and expenses, manage budgets, and review spending across workspaces.</InformationText>
    </InformationModal>
  );
}
