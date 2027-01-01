import React from "react";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";

export function SupportDevelopmentModal(props: InformationModalProps) {
  const link = supportLinks.development;
  return (
    <InformationModal {...props} title="Support Development" link={link} action="Star Tally on GitHub" primaryIcon="star-outline"
      links={[{ label: "Read the support guide", url: supportLinks.support, icon: "book-open-outline" }]}
      intro={<InformationText>Tally is free. If it helps you manage your money, starring the project or sharing it supports its development.</InformationText>} />
  );
}
