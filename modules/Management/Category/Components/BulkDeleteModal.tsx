import { useAppDispatch } from "@/hooks/Redux";
import type { useCategoryManagement } from "@/hooks/use-category-manamgement";
import { SQLiteFinanceRepository } from "@/modules/Core/Repository/SQLiteRepo";
import { deleteCategoriesAsync } from "@/modules/Core/Slices/TransactionSlice";
import { ManagementBulkDeleteModal } from "@/modules/Management/Components/ManagementBulkDeleteModal";
import type { TransactionType } from "@/utils/Types";
import React from "react";

type Props = {
  visible: boolean;
  onDismiss: () => void;
  management: ReturnType<typeof useCategoryManagement>;
  type: TransactionType;
  selected: string[];
  onDeleted: () => void;
};

export function CategoryBulkDeleteModal({ management, type, ...props }: Props) {
  const dispatch = useAppDispatch();
  const loadUsage = React.useCallback((workspaceId: string) => (
    new SQLiteFinanceRepository(workspaceId).getCategoryUsage(type)
  ), [type]);

  return <ManagementBulkDeleteModal
    {...props}
    entity="category"
    loadUsage={loadUsage}
    getIcon={name => management.getCategoryIcon(name, type)}
    getColor={name => management.getCategoryColor(name, type)}
    deleteSelection={(workspaceId, names, destination) => dispatch(deleteCategoriesAsync({ workspaceId, names, type, destination })).unwrap()}
  />;
}
