import React from "react";
import { supportLinks } from "../supportLinks";
import { InformationModal, InformationSection, InformationText, type InformationModalProps } from "./InformationModal";

export function OpenSourceLicensesModal(props: InformationModalProps) {
  return (
    <InformationModal {...props} title="Open Source Licenses" link={supportLinks.licenses} action="Read licenses online"
      links={[{ label: "View the GPL license", url: supportLinks.development + "/blob/main/LICENSE", icon: "file-document-outline" }]}>
      <InformationSection title="App code">Tally © 2026 Stephen Paul. The app’s original code is licensed under the GNU General Public License, version 3 only (GPL-3.0-only).</InformationSection>
      <InformationSection title="Fonts">Figtree © 2022 The Figtree Project Authors. Bebas Neue by The Bebas Neue Project Authors and Dharma Type. Both fonts are distributed under the SIL Open Font License 1.1.</InformationSection>
      <InformationText>Switzer © 2015–2021 Indian Type Foundry. Used under the ITF Free Font License.</InformationText>
      <InformationText>Currency data from rn-currency-picker © 2024 YoussefProDev, under the MIT License.</InformationText>
      <InformationText>fflate © 2026 Arjun Barrett, distributed under the MIT License.</InformationText>
      <InformationText>Icons are provided by Expo Vector Icons. Icons and other dependencies retain their upstream license and copyright notices.</InformationText>
      <InformationText>See LICENSE, NOTICE, THIRD_PARTY_NOTICES.md and the bundled font and currency notices for full acknowledgements.</InformationText>
    </InformationModal>
  );
}
