const {test}=require("node:test");
const assert=require("node:assert/strict");
const {loader}=require("../../../scripts/test-support/load-ts.cjs");
const {customRangeInsights}=loader()("modules/Insights/customRange.ts");
test("custom ranges include both endpoints, compare equal-length preceding periods and isolate currencies",()=>{
 const row=(date,amount,type="expense",currencyCode="INR",deleted=false)=>({date,amount,type,currencyCode,deleted,category:"Food"});
 const data=customRangeInsights([row("2026-12-01",1),row("2026-12-02",2),row("2026-12-03",3),row("2026-11-30",4),row("2026-12-02",100,"income"),row("2026-12-02",100,"expense","USD"),row("2026-12-02",500,"expense","INR",true)],"2026-12-01","2026-12-02","INR","INR");
 assert.equal(data.expense,3);assert.equal(data.income,100);assert.equal(data.previousExpense,4);
 assert.equal(data.previousStart,"2026-11-29");assert.equal(data.previousEnd,"2026-11-30");
 assert.equal(customRangeInsights([],"2026-02-30","2026-03-02","INR","INR"),null);
});
