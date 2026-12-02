const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loader } = require("../../../../scripts/test-support/load-ts.cjs");
const { firstFilterEndDate, validFilterDates } = loader()("modules/Management/Transaction/filterDates.ts");

test("To is strictly after From and both dates are no later than today", () => {
  const today = "2026-11-25";
  const from = "2026-11-01";
  assert.equal(firstFilterEndDate(from), "2026-11-02");
  for (const to of ["2026-11-02", "2026-11-25", ""]) assert.equal(validFilterDates(from, to, today), true);
  for (const to of ["2026-10-31", from, "2026-11-26"]) assert.equal(validFilterDates(from, to, today), false);
  assert.equal(validFilterDates(today, "", today), true);
  assert.equal(validFilterDates(today, today, today), false);
  assert.equal(validFilterDates("2026-11-26", "", today), false);
  assert.equal(validFilterDates("", "2026-02-30", today), false);
  assert.equal(firstFilterEndDate("2024-02-28"), "2024-02-29");
  assert.equal(firstFilterEndDate("2026-12-31"), "2027-01-01");
});
