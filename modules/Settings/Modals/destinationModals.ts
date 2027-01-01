import { SupportDevelopmentModal } from "./SupportDevelopmentModal";
import { ReportIssueModal } from "./ReportIssueModal";
import { SuggestFeatureModal } from "./SuggestFeatureModal";
import { AboutAppModal } from "./AboutAppModal";
import { AboutDeveloperModal } from "./AboutDeveloperModal";
import { PrivacyPolicyModal } from "./PrivacyPolicyModal";
import { OpenSourceLicensesModal } from "./OpenSourceLicensesModal";
import { ExperimentalFeaturesModal } from "./ExperimentalFeaturesModal";

import { TermsModal, DataHandlingModal } from "./LegalModals";

export const destinationModals = {
  support: SupportDevelopmentModal,
  report: ReportIssueModal,
  request: SuggestFeatureModal,
  app: AboutAppModal,
  developer: AboutDeveloperModal,
  privacy: PrivacyPolicyModal,
  licenses: OpenSourceLicensesModal,
  terms: TermsModal,
  data: DataHandlingModal,
  experimental: ExperimentalFeaturesModal,
};

export type InformationDestination = keyof typeof destinationModals;
