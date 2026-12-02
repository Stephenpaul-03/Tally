export type PageLayouts = {
  transactions: "ledger" | "modern";
  insights: "simple" | "detailed";
};

export const PAGE_LAYOUTS_KEY = "tally.pageLayouts.v1";
export const LEGACY_MAIN_DESIGN_KEY = "tally.mainDesign.v1";
export const LEGACY_INSIGHTS_STYLE_KEY = "tally.insightsStyle.v1";

export function normalizePageLayouts(
  value: Partial<PageLayouts> | null,
  legacyLayout?: unknown,
  legacyInsights?: unknown,
): PageLayouts {
  const insights = legacyInsights === "classic" || legacyInsights === "sage"
    ? legacyInsights : legacyLayout;
  return {
    transactions: value?.transactions === "modern" || value?.transactions === "ledger"
      ? value.transactions : legacyLayout === "classic" ? "ledger" : "modern",
    insights: value?.insights === "simple" || value?.insights === "detailed"
      ? value.insights : insights === "classic" ? "detailed" : "simple",
  };
}

export function readPageLayouts(preferences: Record<string, string | null>): PageLayouts {
  const parse = (key: string) => {
    try {
      return JSON.parse(preferences[key] ?? "null");
    } catch {
      return null;
    }
  };
  return normalizePageLayouts(
    parse(PAGE_LAYOUTS_KEY),
    parse(LEGACY_MAIN_DESIGN_KEY)?.layout,
    preferences[LEGACY_INSIGHTS_STYLE_KEY],
  );
}
