import React from "react";
import { supportLinks } from "../supportLinks";
import { InformationModal, type InformationModalProps } from "./InformationModal";
import { SupportMailForm } from "../Components/SupportMailForm";

export function ReportIssueModal(props: InformationModalProps) {
  return (
    <InformationModal {...props} title="Report an Issue" artwork="issue" accent="#B26723" link={supportLinks.reportIssue} action="Open GitHub issue">
      <SupportMailForm kind="issue" />
    </InformationModal>
  );
}
