import React from "react";
import { supportLinks } from "../supportLinks";
import { InformationModal, InformationSection, type InformationModalProps } from "./InformationModal";

export function AboutAppModal(props: InformationModalProps) {
  return (
    <InformationModal {...props} title="About App" links={[{ label: "View the project", url: supportLinks.development, icon: "github" }]}>
      <InformationSection title="Track and plan">Track income and expenses, set spending limits, save toward goals, and schedule repeating entries.</InformationSection>
      <InformationSection title="Review your activity">Use Insights to review spending and keep separate records in different workspaces.</InformationSection>
    </InformationModal>
  );
}
