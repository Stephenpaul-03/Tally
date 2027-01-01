import React from "react";
import { supportLinks } from "../supportLinks";
import { InformationModal, InformationSection, type InformationModalProps } from "./InformationModal";

export function ReportIssueModal(props: InformationModalProps) {
  return (
    <InformationModal {...props} title="Report an Issue" link={supportLinks.reportIssue} action="Open GitHub issue" primaryIcon="bug-outline"
      links={[
        { label: "View open issues", url: supportLinks.development + "/issues", icon: "format-list-bulleted" },
        { label: "Read the support guide", url: supportLinks.support, icon: "book-open-outline" },
      ]}>
      <InformationSection title="What to include">Share what you expected, what happened, and the steps to reproduce it.</InformationSection>
      <InformationSection title="Public posts">GitHub issues are public. Leave out account details, transaction records and other private information.</InformationSection>
    </InformationModal>
  );
}
