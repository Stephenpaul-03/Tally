import React from "react";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";

export function PrivacyPolicyModal(props: InformationModalProps) {
  const link = supportLinks.privacyPolicy;
  return (
    <InformationModal {...props} title="Privacy Policy" artwork="privacy" accent="#327A52" link={link} action="Read the privacy policy">
      {!link ? <InformationText>The privacy policy link is currently unavailable.</InformationText> : null}
    </InformationModal>
  );
}
