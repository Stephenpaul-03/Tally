import React from "react";
import { View } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBreakpoint } from "@/hooks/use-breakpoints";
import { InlineDatePicker } from "@/components/datepicker/DatePickerModal";
import { DesignText as Text } from "@/components/DesignText";
import { ClassicSpending } from "./ClassicSpending";
import { InsightCard } from "./Overview";
import { customRangeInsights } from "../customRange";
import type { Transaction } from "@/utils/Types";
import type { Group } from "../calculations";

export function CustomRangeCard({ transactions, currency, fallbackCurrency, month, money, icons, colors, onSelect }: {
  transactions: Transaction[]; currency: string; fallbackCurrency: string; month: string;
  money: (value:number)=>string;
  icons: React.ComponentProps<typeof ClassicSpending>["icons"]; colors: React.ComponentProps<typeof ClassicSpending>["colors"];
  onSelect: (group: Group, type: "expense"|"income", description: string)=>void;
}) {
  const theme=useTheme();
  const { width,isMobileLayout }=useBreakpoint();
  const { bottom }=useSafeAreaInsets();
  const [start,setStart]=React.useState(month+"-01");
  const [end,setEnd]=React.useState(month+"-01");
  const [field,setField]=React.useState<"start"|"end"|null>(null);
  const [calendarMonth,setCalendarMonth]=React.useState(new Date().getMonth());
  const [calendarYear,setCalendarYear]=React.useState(new Date().getFullYear());
  const [expanded,setExpanded]=React.useState(false);
  const data=React.useMemo(()=>customRangeInsights(transactions,start,end,currency,fallbackCurrency),[transactions,start,end,currency,fallbackCurrency]);
  const open = (f:"start"|"end") => {
    const date=new Date((f==="start"?start:end)+"T12:00:00");
    setCalendarMonth(date.getMonth());setCalendarYear(date.getFullYear());setField(f);
  };
  const description=start+" to "+end;
  return <InsightCard title="Custom date range" icon="calendar-range" headerAction={<Button onPress={()=>setExpanded(v=>!v)}>{expanded?"Close":"Explore"}</Button>} initiallyVisible>
    {expanded && <>
      <View style={{flexDirection:"row",gap:6,flexWrap:"wrap"}}><Button mode="outlined" onPress={()=>open("start")}>From {start}</Button><Button mode="outlined" onPress={()=>open("end")}>To {end}</Button></View>
      {data ? <>
        <Text style={{color:theme.colors.onSurfaceVariant}}>Compared with {data.previousStart} to {data.previousEnd}</Text>
        <Text style={{color:theme.colors.onSurface,fontWeight:"700"}}>Income {money(data.income)} · Previous {money(data.previousIncome)}</Text>
        <Text style={{color:theme.colors.onSurface,fontWeight:"700"}}>Expenses {money(data.expense)} · Previous {money(data.previousExpense)}</Text>
        {data.expenseCategories.length>0 && <ClassicSpending groups={data.expenseCategories} total={data.expense} money={money} icons={icons} colors={colors} onSelect={g=>onSelect(g,"expense",description)} onShowAll={()=>{ const all=data.expenseCategories.flatMap(g=>g.transactions); onSelect({name:"Expenses",amount:data.expense,count:all.length,previous:data.previousExpense,previousCount:0,share:1,transactions:all},"expense",description); }}/>}
        {data.incomeCategories.length>0 && <ClassicSpending type="income" groups={data.incomeCategories} total={data.income} money={money} icons={icons} colors={colors} onSelect={g=>onSelect(g,"income",description)} onShowAll={()=>{ const all=data.incomeCategories.flatMap(g=>g.transactions); onSelect({name:"Income",amount:data.income,count:all.length,previous:data.previousIncome,previousCount:0,share:1,transactions:all},"income",description); }}/>}
      </> : <Text style={{color:theme.colors.error}}>Choose a valid range; end must be on or after start.</Text>}
    </>}
    <InlineDatePicker visible={field!==null} onDismiss={()=>setField(null)} date={field==="start"?start:end} onDateChange={date=>{ if(field==="start"){ setStart(date);if(date>end)setEnd(date); }else setEnd(date);setField(null); }}
      isMobileLayout={isMobileLayout} width={width} bottom={bottom} calendarMonth={calendarMonth} calendarYear={calendarYear} onMonthChange={setCalendarMonth} onYearChange={setCalendarYear} disableFuture minDate={field==="end"?start:undefined}/>
  </InsightCard>;
}
