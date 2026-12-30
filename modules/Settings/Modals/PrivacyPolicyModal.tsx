import React from "react";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";

export function PrivacyPolicyModal(props: InformationModalProps) {
  const link = supportLinks.privacyPolicy;
  return (
    <InformationModal {...props} title="Privacy Policy" artwork="privacy" accent="#327A52" link={link} action="Read the privacy policy">
      <InformationText>Tally stores finance records and preferences locally. No account or bank connection is required. Widgets can display your selected information outside biometric protection. Backups and exports are shared only when you choose a destination.</InformationText>
    </InformationModal>
  );
}
