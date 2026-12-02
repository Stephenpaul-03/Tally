import React from "react";
import { InformationModal, type InformationModalProps } from "./InformationModal";
import { SupportMailForm } from "../Components/SupportMailForm";

export function ReportIssueModal(props: InformationModalProps) {
  return (
    <InformationModal {...props} title="Report an Issue" artwork="issue" accent="#B26723">
      <SupportMailForm kind="issue" />
    </InformationModal>
  );
}
