import React from "react";
import { AppState } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useAppDispatch, useAppSelector } from "@/hooks/Redux";
import { mergeRecurringRecords, selectCategoryColors, selectCategoryIcons, selectTransactions } from "@/modules/Core/Slices/TransactionSlice";
import { getActiveWorkspaceId } from "@/modules/Core/Repository/Index";
import { subscribeRecurring } from "./events";
import { hasRecurringSchedules, loadRecurring } from "./repository";
import { localDate, type RecurringOccurrence, type RecurringTemplate } from "./model";
export function useRecurring(workspaceId: string, active = true) {
  const focused = useIsFocused();
  const dispatch=useAppDispatch();
  const transactions = useAppSelector(selectTransactions);
  const categoryColors = useAppSelector(selectCategoryColors);
  const categoryIcons = useAppSelector(selectCategoryIcons);
  const [revision, refresh] = React.useReducer(value => value + 1,0);
  const [data,setData] = React.useState<{ workspaceId: string; templates: RecurringTemplate[]; occurrences: RecurringOccurrence[] } | null>(null);
  const [error,setError] = React.useState("");
  const loading = React.useMemo(() => {
    if (!active || !workspaceId || data?.workspaceId === workspaceId || error) return false;
    try { return hasRecurringSchedules(workspaceId); }
    catch { return true; }
  }, [active, workspaceId, data?.workspaceId, error]);
  React.useEffect(() => subscribeRecurring(refresh),[]);
  React.useEffect(() => {
    if (!active || !focused) return;
    const app = AppState.addEventListener("change",state => { if (state === "active") refresh(); });
    const now = new Date(), midnight = new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
    const timer = setTimeout(refresh,midnight.getTime()-now.getTime()+100);
    return () => { app.remove(); clearTimeout(timer); };
  },[active,focused,revision]);
  React.useEffect(() => {
    if (!active || !focused || !workspaceId) return;
    let alive = true;
    void loadRecurring(workspaceId,localDate()).then(next => { if(next.recorded.length && getActiveWorkspaceId()===workspaceId) dispatch(mergeRecurringRecords(next.recorded)); if (alive) { setData({workspaceId,...next}); setError(""); } })
      .catch(reason => { if (alive) setError(reason instanceof Error ? reason.message : "Could not load recurring transactions"); });
    return () => { alive=false; };
  },[workspaceId,active,focused,revision,transactions,categoryColors,categoryIcons,dispatch]);
  const scoped = data?.workspaceId === workspaceId ? data : { templates:[], occurrences:[] };
  const actionable = scoped.occurrences.filter(occurrence => occurrence.status === "pending" && scoped.templates.some(template => template.id === occurrence.templateId && !template.paused));
  return { ...scoped, actionable, loading, error, refresh };
}
