import Color from "color";

/** Slightly richer category hues without adding a gray/black overlay. */
export function richerCategoryColor(value: string): string {
  return Color(value).saturate(0.4).darken(0.04).hex();
}

/** Blend two colors for controls, icons, and indicators. */
export function mixHex(
  surface: string,
  accent: string,
  amount: number,
): string {
  return (
    "#" +
    [1, 3, 5]
      .map((index) =>
        Math.round(
          parseInt(surface.slice(index, index + 2), 16) * (1 - amount) +
            parseInt(accent.slice(index, index + 2), 16) * amount,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
