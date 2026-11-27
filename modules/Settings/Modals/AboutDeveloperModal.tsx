import React from "react";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";

export function AboutDeveloperModal(props: InformationModalProps) {
  const link = supportLinks.aboutDeveloper;
  return (
    <InformationModal {...props} title="About Developer" artwork="developer" accent="#665AA9" link={link} action="Visit developer page">
      <InformationText>Tally is built by Stephen Paul.</InformationText>
      {!link ? <InformationText>A developer page is coming soon.</InformationText> : null}
    </InformationModal>
  );
}
