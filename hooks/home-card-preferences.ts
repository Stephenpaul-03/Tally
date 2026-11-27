export const HOME_CARD_PREFS_KEY = "tally.homeCards.v1";

export const homeCards = [
  { id: "welcome", label: "Greeting", tabletOnly: false },
  { id: "date", label: "Calendar", phoneOnly: true },
  { id: "balance", label: "Balance", tabletOnly: false },
  { id: "goals", label: "Goals", tabletOnly: false, resizable: true },
  { id: "recurring", label: "Recurring", tabletOnly: false, resizable: true },
  { id: "recent", label: "Recent transactions", tabletOnly: false },
  { id: "accounts", label: "Accounts", tabletOnly: true },
  { id: "expenses", label: "Leading expenses", tabletOnly: true },
] as const;

export type HomeCardId = (typeof homeCards)[number]["id"];
export type HomeCardPreferences = Partial<Record<HomeCardId, { hidden?: boolean; compact?: boolean }>>;

export function readHomeCardPreferences(raw: string | null): HomeCardPreferences {
  try {
    const stored = JSON.parse(raw ?? "{}");
    const next: HomeCardPreferences = {};
    for (const { id } of homeCards) {
      const entry = stored?.[id];
      if (entry && typeof entry === "object") next[id] = { hidden: entry.hidden === true, compact: entry.compact === true };
    }
    return next;
  } catch {
    return {};
  }
}
