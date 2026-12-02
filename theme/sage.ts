import { mixHex } from "./expressivePalette";
const tones: Record<string, [string, string, string, string]> = {
  Fruits: ["#FFDAD6", "#410002", "#73332E", "#FFDAD6"],
  "Domestic Help": ["#DDE1FF", "#001159", "#2E3A6B", "#DDE1FF"],
  "Meat & Fish": ["#FFE08A", "#241A00", "#574500", "#FFE08A"],
  Healthcare: ["#B3EEF4", "#002022", "#004F55", "#B3EEF4"],
  Snacks: ["#FFD8EC", "#3B0028", "#5E1145", "#FFD8EC"],
  Transportation: ["#A7F2D6", "#002117", "#005140", "#A7F2D6"],
  "Other Expense": ["#EEDBFF", "#290055", "#4A2D6E", "#EEDBFF"],
  Family: ["#FFD9E2", "#3E001D", "#6A1B3D", "#FFD9E2"],
  Offerings: ["#C1EDC9", "#00210E", "#1F4D30", "#C1EDC9"],
};
export function categoryTone(
  name: string,
  dark: boolean,
  customColor?: string,
): [string, string] {
  if (!tones[name] && customColor && /^#[0-9a-f]{6}$/i.test(customColor)) {
    return dark
      ? [mixHex("#161D1A", customColor, 0.26), "#DDE4DF"]
      : [mixHex("#FFFFFF", customColor, 0.22), "#161D1A"];
  }
  const tone = tones[name] ?? ["#E2EAE4", "#161D1A", "#252B28", "#DDE4DF"];
  return dark ? [tone[2], tone[3]] : [tone[0], tone[1]];
}
