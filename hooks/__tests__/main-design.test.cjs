const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loader } = require("../../scripts/test-support/load-ts.cjs");
const { normalizePageLayouts, readPageLayouts, PAGE_LAYOUTS_KEY } = loader()("hooks/main-design-preference.ts");

test("migrates the old main layout and explicit Insights override independently", () => {
  assert.deepEqual(readPageLayouts({
    "tally.mainDesign.v1": JSON.stringify({ layout: "classic", style: "sage" }),
    "tally.insightsStyle.v1": "sage",
  }), { transactions: "ledger", insights: "detailed" });
  assert.deepEqual(readPageLayouts({
    "tally.mainDesign.v1": JSON.stringify({ layout: "sage", style: "classic" }),
    "tally.insightsStyle.v1": "classic",
  }), { transactions: "modern", insights: "detailed" });
  assert.deepEqual(readPageLayouts({
    "tally.mainDesign.v1": JSON.stringify({ layout: "classic" }),
  }), { transactions: "ledger", insights: "detailed" });
});

test("changing and serializing one layout leaves the other layout alone", () => {
  const initial = normalizePageLayouts(null);
  assert.deepEqual(initial, { transactions: "modern", insights: "detailed" });
  const ledger = normalizePageLayouts({ ...initial, transactions: "ledger" });
  assert.deepEqual(ledger, { transactions: "ledger", insights: "detailed" });
  assert.deepEqual(readPageLayouts({
    [PAGE_LAYOUTS_KEY]: JSON.stringify({ ...ledger, insights: "detailed" }),
    "tally.mainDesign.v1": '{"layout":"sage"}',
  }), { transactions: "ledger", insights: "detailed" });
  assert.deepEqual(readPageLayouts({ [PAGE_LAYOUTS_KEY]: "invalid" }), initial);
});
