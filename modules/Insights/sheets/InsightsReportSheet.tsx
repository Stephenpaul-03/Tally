import React from "react";
import { useAppSelector } from "@/hooks/Redux";
import { useQuickShareInsights } from "@/hooks/use-quickshare-insights";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { getCategoryColor } from "@/utils/Helpers";
import { monthLabel } from "../calculations";
import type { useInsights } from "../hooks/useInsights";
import { reportComparisonMode, reportDetailKey } from "../reportSelection";
import { formatInsightAmount } from "../Utils";
import { ShareInsightsSheet } from "./ShareInsightsSheet";

export function InsightsReportSheet({ insights: a, visible, onClose }: {
  insights: ReturnType<typeof useInsights>;
  visible: boolean;
  onClose: () => void;
}) {
  const reportWorkspace = useAppSelector(selectActiveWorkspace);
  const reportSummary = React.useMemo(
    () => ({
      incomeTotal: a.data.income,
      expenseTotal: a.data.expense,
      balanceInHand: a.data.remaining,
      fullExpenseBreakdown: a.data.expenseCategories
        .filter((g) => g.count > 0)
        .map((g) => ({
          category: g.name,
          amount: g.amount,
          color: getCategoryColor(g.name, "expense", a.colors),
        })),
      fullIncomeBreakdown: a.data.incomeCategories
        .filter((g) => g.count > 0)
        .map((g) => ({
          category: g.name,
          amount: g.amount,
          color: getCategoryColor(g.name, "income", a.colors),
        })),
    }),
    [a.data, a.colors],
  );
  const reportExpenseComparison = React.useMemo(
    () =>
      a.data.expenseCategories.map((g) => ({
        category: g.name,
        currentAmount: g.amount,
        previousAmount: g.previous,
      })),
    [a.data.expenseCategories],
  );
  const reportIncomeComparison = React.useMemo(
    () =>
      a.data.incomeCategories.map((g) => ({
        category: g.name,
        currentAmount: g.amount,
        previousAmount: g.previous,
      })),
    [a.data.incomeCategories],
  );
  const report = useQuickShareInsights(
    reportSummary,
    monthLabel(a.month),
    monthLabel(a.data.comparisonMonth),
    reportWorkspace?.name,
    a.currency,
    reportWorkspace?.currencyCode === a.currency
      ? reportWorkspace.currencySymbol
      : formatInsightAmount(0, a.currency).replace(/[\d.,\s]/g, ""),
    reportExpenseComparison,
    reportIncomeComparison,
    a.canCompareBudget ? a.overallBudget : undefined,
    a.canCompareBudget ? a.categoryBudgets : undefined,
    undefined,
    a.data.comparisonDescription,
    { accounts: a.data.accounts.filter(account => account.transactions.length > 0), transactions: a.data.current },
  );

  return (
    <ShareInsightsSheet visible={visible} onClose={onClose}
      canCompareBudget={a.canCompareBudget && a.overallBudget > 0}
      previousSections={{ includeIncome: a.data.hasPreviousIncome, includeExpenses: a.data.hasPreviousSpending, includeAccounts: a.data.previous.length > 0 }}
      previousMonth={monthLabel(a.data.comparisonMonth)} sharing={report.isGenerating}
      onShare={(selection) => { void report.shareInsights(reportComparisonMode(selection), selection); }}
      groups={[
        ...a.data.expenseCategories.filter(group => group.count > 0).map(group => ({ key: reportDetailKey("expense", group.name), label: group.name, section: "includeExpenses" as const, count: group.count })),
        ...a.data.incomeCategories.filter(group => group.count > 0).map(group => ({ key: reportDetailKey("income", group.name), label: group.name, section: "includeIncome" as const, count: group.count })),
        ...a.data.accounts.filter(account => account.transactions.length > 0).map(account => ({ key: reportDetailKey("account", account.name), label: account.name, section: "includeAccounts" as const, count: account.transactions.length })),
      ]}
    />
  );
}
