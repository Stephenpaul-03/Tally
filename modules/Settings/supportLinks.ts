type SupportDestination = "development" | "reportIssue" | "suggestFeature" | "aboutDeveloper" | "privacyPolicy";

export const supportLinks: Record<SupportDestination, string | null> = {
  development: null,
  reportIssue: null,
  suggestFeature: null,
  aboutDeveloper: null,
  privacyPolicy: null,
};
