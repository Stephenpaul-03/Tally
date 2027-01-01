export type BudgetStatusGroupId =
  | "overbudget"
  | "empty"
  | "nearlyEmpty"
  | "safe"
  | "unbudgeted";

export const BUDGET_STATUS_GROUPS: {
  id: BudgetStatusGroupId;
  title: string;
  icon: string;
  color: string;
}[] = [
  {
    id: "safe",
    title: "Safe",
    icon: "shield-check-outline",
    color: "#2E7D32",
  },
  {
    id: "nearlyEmpty",
    title: "Nearly empty",
    icon: "progress-alert",
    color: "#C77700",
  },
  {
    id: "empty",
    title: "Budget used up",
    icon: "playlist-remove",
    color: "#5E6AD2",
  },
  {
    id: "overbudget",
    title: "Over budget",
    icon: "alert-circle-outline",
    color: "#B3261E",
  },
  {
    id: "unbudgeted",
    title: "No Budget set",
    icon: "shape-outline",
    color: "#5E6AD2",
  },
];

export function budgetStatus(budget: number, spent: number, nearlyEmptyFromPercent: number): BudgetStatusGroupId {
  if (budget <= 0) return "unbudgeted";
  const percentUsed = (spent / budget) * 100;
  if (percentUsed > 100) return "overbudget";
  if (percentUsed === 100) return "empty";
  const threshold = Math.max(0, Math.min(100, Math.round(nearlyEmptyFromPercent)));
  return percentUsed >= threshold ? "nearlyEmpty" : "safe";
}
