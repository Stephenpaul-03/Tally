import { SupportDevelopmentModal } from "./SupportDevelopmentModal";
import { ReportIssueModal } from "./ReportIssueModal";
import { SuggestFeatureModal } from "./SuggestFeatureModal";
import { AboutAppModal } from "./AboutAppModal";
import { AboutDeveloperModal } from "./AboutDeveloperModal";
import { PrivacyPolicyModal } from "./PrivacyPolicyModal";
import { OpenSourceLicensesModal } from "./OpenSourceLicensesModal";

export const destinationModals = {
  support: SupportDevelopmentModal,
  report: ReportIssueModal,
  request: SuggestFeatureModal,
  app: AboutAppModal,
  developer: AboutDeveloperModal,
  privacy: PrivacyPolicyModal,
  licenses: OpenSourceLicensesModal,
};

export type InformationDestination = keyof typeof destinationModals;
