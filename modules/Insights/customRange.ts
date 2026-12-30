import type { Transaction } from "@/utils/Types";
import { groupRows, total } from "./calculations";
const DAY = 86400000;
function epoch(value: string) { const t=Date.parse(value+"T00:00:00Z"); return Number.isFinite(t) && new Date(t).toISOString().slice(0,10)===value?t:NaN; }
export function customRangeInsights(rows:Transaction[],start:string,end:string,currency:string,fallback:string) {
  const a=epoch(start), b=epoch(end);
  if(!Number.isFinite(a)||!Number.isFinite(b)||b<a)return null;
  const duration=b-a+DAY;
  const previousStart=new Date(a-duration).toISOString().slice(0,10);
  const previousEnd=new Date(a-DAY).toISOString().slice(0,10);
  const valid=rows.filter(r=>!r.deleted&&Number.isFinite(r.amount)&&(r.currencyCode||fallback)===currency);
  const current=valid.filter(r=>r.date>=start&&r.date<=end);
  const previous=valid.filter(r=>r.date>=previousStart&&r.date<=previousEnd);
  const income=current.filter(r=>r.type==="income"), expenses=current.filter(r=>r.type==="expense");
  const oldIncome=previous.filter(r=>r.type==="income"), oldExpense=previous.filter(r=>r.type==="expense");
  return {income:total(income),expense:total(expenses),previousIncome:total(oldIncome),previousExpense:total(oldExpense),previousStart,previousEnd,
    incomeCategories:groupRows(income,oldIncome,"category"),expenseCategories:groupRows(expenses,oldExpense,"category")};
}
