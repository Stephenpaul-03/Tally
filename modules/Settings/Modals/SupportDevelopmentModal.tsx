import React from "react";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";

export function SupportDevelopmentModal(props: InformationModalProps) {
  const link = supportLinks.development;
  return (
    <InformationModal {...props} title="Support Development" artwork="support" accent="#A84D72" link={link} action="Star Tally on GitHub">
      <InformationText>Tally is a free app I build in my spare time. My hope is that it makes managing money a little easier for someone.</InformationText>
      <InformationText>If it has been useful to you and you’d like to support its development, any contribution is appreciated. Thank you for using Tally—and for even considering supporting it.</InformationText>
      {!link ? <InformationText>A support link is coming soon.</InformationText> : null}
    </InformationModal>
  );
}
