import React from "react";
import { InformationModal, InformationSection, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";

export function PrivacyPolicyModal(props: InformationModalProps) {
  const link = supportLinks.privacyPolicy;
  return (
    <InformationModal {...props} title="Privacy Policy" link={link} action="Read the privacy policy">
      <InformationSection title="Local data">Tally stores finance records and preferences on your device. It requires no account or bank connection.</InformationSection>
      <InformationSection title="Backups and exports">You choose where to save or share exported records.</InformationSection>
      <InformationSection title="Widgets">Widgets can display selected information outside biometric protection.</InformationSection>
    </InformationModal>
  );
}
