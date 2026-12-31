import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { transactionRowSurface } from "@/theme/surfaceTreatment";
import { AlertModal } from "@/components/alert/AlertModal";
import { toast } from "@/components/toast/ToastProvider";
import { CategoryIconBadge } from "@/components/CategoryIconBadge";
import { HomeIconReveal } from "@/modules/Main/HomeIcon";
import { HomeText, HomeDateText } from "@/modules/Main/HomeText";
import { DesignText } from "@/components/DesignText";
import { ledgerMoney } from "@/modules/Main/presentation";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { TouchableRipple, useTheme } from "react-native-paper";

import { useAppDispatch, useAppSelector } from "@/hooks/Redux";
import {
  deleteTransactionAsync,
  removeTransactionDraft,
  selectCategoryColors,
  selectCategoryIcons,
} from "@/modules/Core/Slices/TransactionSlice";
import {
  formatAccountLabel,
  formatDate,
  formatTransactionTime,
  getCategoryColor,
  getCategoryIconName,
} from "@/utils/Helpers";
import { Transaction, TransactionDraft } from "@/utils/Types";

type SecondaryLabelMode = "time" | "date" | "none";
export type TransactionGroupPosition = "single" | "first" | "middle" | "last";

interface TransactionRowProps {
  transaction: Transaction | TransactionDraft;
  onPressTransaction: (id: string) => void;
  onEdit?: () => void;
  isLast?: boolean;
  grouped?: boolean;
  ledgerDetails?: boolean;
  showDivider?: boolean;
  groupPosition?: TransactionGroupPosition;
  secondaryLabelMode?: SecondaryLabelMode;
  disableLongPress?: boolean;
  homeReveal?: boolean;
  groupCount?: number;
  compact?: boolean;
}

function TransactionRowComponent({
  transaction,
  onPressTransaction,
  grouped = false,
  ledgerDetails = false,
  showDivider = false,
  groupPosition,
  secondaryLabelMode = "time",
  disableLongPress = false,
  homeReveal = false,
  groupCount,
  compact = false,
}: TransactionRowProps) {
  const theme = useTheme<ExtendedMD3Theme>();
  const tablet = useTabletLayout() && compact;
  const RowDesignText = homeReveal ? HomeText : DesignText;
  const RowDateText = homeReveal ? HomeDateText : DesignText;
  const RowIconReveal = homeReveal ? HomeIconReveal : React.Fragment;
  const dispatch = useAppDispatch();
  const workspace = useAppSelector(selectActiveWorkspace);
  const categoryIcons = useAppSelector(selectCategoryIcons);
  const categoryColors = useAppSelector(selectCategoryColors);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const isDraft = "isDraft" in transaction && transaction.isDraft;
  const isIncome = transaction.type === "income";
  const amountColor = isDraft ? theme.colors.onSurfaceVariant : isIncome ? theme.semantic.income : theme.semantic.expense;
  const amount =
    isDraft && !transaction.amountInput.trim()
      ? "—"
      : `${isIncome ? "+" : "−"}${ledgerMoney(transaction.amount, transaction.currencyCode || workspace?.currencyCode || "INR", transaction.currencySymbol || ((transaction.currencyCode || workspace?.currencyCode) === workspace?.currencyCode ? workspace?.currencySymbol : undefined))}`;
  const title =
    transaction.title?.trim() || transaction.category || "Untitled draft";
  const meta = transaction.category || "No category";
  const accountLabel = formatAccountLabel(transaction.account);
  const secondaryLabel = isDraft
    ? `${formatDate(transaction.date)} • ${formatTransactionTime(transaction.updatedAt)}`
    : secondaryLabelMode === "date"
      ? formatDate(transaction.date)
      : secondaryLabelMode === "time"
        ? formatTransactionTime(transaction.createdAt || transaction.updatedAt)
        : "";
  const secondaryMetaLabel = [accountLabel, groupCount ? `${groupCount} grouped entries` : secondaryLabel]
    .filter(Boolean)
    .join(" · ");

  const categoryIcon = useMemo(
    () =>
      getCategoryIconName(
        transaction.category,
        transaction.type,
        categoryIcons,
      ),
    [categoryIcons, transaction.category, transaction.type],
  );

  const categoryColor = useMemo(
    () =>
      getCategoryColor(transaction.category, transaction.type, categoryColors),
    [categoryColors, transaction.category, transaction.type],
  );

  const handleLongPress = useCallback(() => {
    setDeleteConfirmOpen(true);
  }, []);

  const handlePress = useCallback(() => {
    onPressTransaction(transaction.id);
  }, [onPressTransaction, transaction.id]);

  const handleConfirmDelete = useCallback(async () => {
    if (isDraft) {
      dispatch(removeTransactionDraft(transaction.id));
      toast.success("Draft deleted");
    } else {
      await dispatch(deleteTransactionAsync(transaction.id));
      toast.success("Transaction deleted");
    }
    setDeleteConfirmOpen(false);
  }, [dispatch, isDraft, transaction.id]);

  return (
    <>
      <TouchableRipple
        onPress={handlePress}
        onLongPress={disableLongPress ? undefined : handleLongPress}
        delayLongPress={350}
        rippleColor={theme.colors.surfaceVariant}
        style={[
          styles.touchable,
          {
            borderRadius: ledgerDetails ? 18 : 8,
            ...(!ledgerDetails && (groupPosition === "last" || groupPosition === "single")
              ? { borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }
              : {}),
            backgroundColor: transactionRowSurface(theme),
          },
        ]}
      >
        {(
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              minHeight: tablet ? 56 : 64,
              padding: tablet ? 8 : 10,
            }}
          >
            <RowIconReveal>
            <CategoryIconBadge
              style={tablet ? { width: 32, height: 32, borderRadius: 11 } : undefined}
              categoryName={transaction.category}
              icon={
                categoryIcon as React.ComponentProps<
                  typeof MaterialCommunityIcons
                >["name"]
              }
              color={categoryColor}
            />
            </RowIconReveal>
            <View style={{ flex: 1, minWidth: 0, opacity: isDraft ? 0.65 : 1 }}>
              <RowDesignText
                numberOfLines={1}
                style={{
                  fontSize: tablet ? 14 : 16,
                  fontWeight: "700",
                  color: theme.colors.onSurface,
                }}
              >
                {title}
              </RowDesignText>
              <RowDateText
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: theme.colors.onSurfaceVariant,
                }}
              >
                {ledgerDetails ? meta : [meta, secondaryMetaLabel].filter(Boolean).join(" · ")}
              </RowDateText>
              {"recurringOrigin" in transaction && transaction.recurringOrigin && <View style={{alignSelf:"flex-start",flexDirection:"row",alignItems:"center",gap:4,paddingHorizontal:7,paddingVertical:3,borderRadius:12,backgroundColor:theme.colors.surfaceVariant}}><MaterialCommunityIcons name="repeat" size={12} color={theme.colors.onSurfaceVariant}/><DesignText style={{fontSize:10,color:theme.colors.onSurfaceVariant}}>Recurring</DesignText></View>}
              {ledgerDetails && <RowDateText numberOfLines={1} style={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}>
                {secondaryMetaLabel}
              </RowDateText>}
              {ledgerDetails && transaction.notes?.trim() ? <RowDateText numberOfLines={1} style={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}>
                <MaterialCommunityIcons name="note-text-outline" size={12} /> {transaction.notes.trim()}
              </RowDateText> : null}
            </View>
            <RowDesignText
              numberOfLines={1}
              style={{
                fontSize: tablet ? 14 : 16,
                fontWeight: "700",
                color: amountColor,
                flexShrink: 1,
              }}
            >
              {amount}
            </RowDesignText>
            {groupCount ? <MaterialCommunityIcons name="chevron-right" size={18} color={theme.colors.onSurfaceVariant} /> : null}
          </View>
        )}
      </TouchableRipple>

      {!disableLongPress ? (
        <AlertModal
          isOpen={deleteConfirmOpen}
          title={isDraft ? "Delete Draft" : "Delete Transaction"}
          message={
            isDraft
              ? "This will remove the unsaved draft."
              : "This will remove the transaction from your list."
          }
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteConfirmOpen(false)}
          destructive
          confirmMode="slide"
        />
      ) : null}
    </>
  );
}

function areTransactionRowPropsEqual(
  previous: TransactionRowProps,
  next: TransactionRowProps,
) {
  return (
    previous.transaction === next.transaction &&
    previous.grouped === next.grouped &&
    previous.ledgerDetails === next.ledgerDetails &&
    previous.showDivider === next.showDivider &&
    previous.groupPosition === next.groupPosition &&
    previous.secondaryLabelMode === next.secondaryLabelMode &&
    previous.disableLongPress === next.disableLongPress &&
    previous.homeReveal === next.homeReveal &&
    previous.groupCount === next.groupCount &&
    previous.onPressTransaction === next.onPressTransaction
  );
}

export const TransactionRow = React.memo(
  TransactionRowComponent,
  areTransactionRowPropsEqual,
);

const styles = StyleSheet.create({
  touchable: {
    overflow: "hidden",
  },
  singleGrouped: {
    borderWidth: 0.5,
    borderRadius: 20,
  },
  firstGrouped: {
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    borderTopWidth: 0.5,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
  },
  middleGrouped: {
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
  },
  lastGrouped: {
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingVertical: 8,
    width: "100%",
  },
  left: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  draftIconCluster: {
    opacity: 0.58,
  },
  info: { flex: 1, minWidth: 0, gap: 4, paddingTop: 1, fontWeight: "600" },
  name: { fontSize: 14, fontWeight: "600", letterSpacing: 0.1 },
  meta: { fontSize: 12, opacity: 0.84 },
  note: { fontSize: 10, opacity: 0.72 },
  right: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 2,
    flexShrink: 0,
    minWidth: 50,
  },
  amountInfo: {
    flexDirection: "column",
    alignItems: "flex-end",
    gap: 4,
    paddingTop: 1,
  },
  amount: { fontSize: 14, fontWeight: "600", letterSpacing: 0.2 },
  time: { fontSize: 12, opacity: 0.72 },
  chevron: { marginTop: 2 },
});
