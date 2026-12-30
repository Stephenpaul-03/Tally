import React from "react";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";
export function TermsModal(props: InformationModalProps) {
  return <InformationModal {...props} title="Terms and Conditions" artwork="licenses" accent="#327A52" link={supportLinks.terms} action="Read terms online">
    <InformationText>Tally is provided as-is under its open-source license. It is a personal record keeping tool, not a bank or financial advisory service. Verify your records and keep backups.</InformationText>
  </InformationModal>;
}
export function DataHandlingModal(props: InformationModalProps) {
  return <InformationModal {...props} title="Data Handling" artwork="privacy" accent="#327A52" link={supportLinks.data} action="Read data handling guide">
    <InformationText>Your workspaces, transactions, budgets, goals and recurring schedules are stored locally. Exports and backups may contain sensitive information; keep them private.</InformationText>
    <InformationText>Biometric lock controls app access, not launcher widgets or exported files. Widgets use the workspace you select and can show amounts outside the app.</InformationText>
  </InformationModal>;
}
