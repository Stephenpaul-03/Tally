import React from "react";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";

export function ReportIssueModal(props: InformationModalProps) {
  const link = supportLinks.reportIssue;
  return (
    <InformationModal {...props} title="Report an Issue" link={link} action="Report an issue">
      <InformationText>Include what happened, what you expected, and how to reproduce the issue. Use sample data when sharing screenshots.</InformationText>
      {!link ? <InformationText>Issue reporting is coming soon.</InformationText> : null}
    </InformationModal>
  );
}
