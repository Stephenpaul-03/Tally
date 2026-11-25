const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loader } = require("../../../scripts/test-support/load-ts.cjs");
const { homeCardShape, homeCardTone } = loader()(
  "modules/Main/homeCardAppearance.ts",
);
test("randomized Home corners remain stable during updates and vary between card roles", () => {
  const corners = [
    "borderTopLeftRadius",
    "borderTopRightRadius",
    "borderBottomRightRadius",
    "borderBottomLeftRadius",
  ];
  const chosen = ["greeting", "date", "balance", "drafts"].map((role) => {
    const shape = homeCardShape(role);
    assert.deepEqual(shape, homeCardShape(role));
    assert.equal(corners.filter((corner) => shape[corner] === 12).length, 1);
    return corners.find((corner) => shape[corner] === 12);
  });
  assert.equal(new Set(chosen).size, 4);
  assert.ok(
    corners.every((corner) =>
      [12, 40].includes(homeCardShape("balance", 40)[corner]),
    ),
  );
});
test("Home cards use neutral elevations and neutral text", () => {
  const colors = {
    primary: "#006B5B", onSurface: "#161616",
    elevation: { level1: "#FFFFFF", level2: "#F7F7F7", level3: "#F0F0F0" },
  };
  for (const [role, level] of [["greeting", "level1"], ["date", "level2"], ["drafts", "level3"]]) {
    assert.deepEqual(homeCardTone(role, { colors }), [colors.elevation[level], colors.onSurface]);
    assert.deepEqual(homeCardTone(role, { colors: { ...colors, primary: "#7950B5" } }), homeCardTone(role, { colors }));
  }
});
