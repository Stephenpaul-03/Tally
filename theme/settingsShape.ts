/** Shared rounded-square shape for Settings surfaces. */
export function settingsShape(
  _theme: { dark: boolean },
  size: "card" | "group" = "card",
) {
  return { borderRadius: size === "group" ? 28 : 24 };
}
