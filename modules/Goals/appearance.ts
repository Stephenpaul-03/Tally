import { categoryTone } from "@/theme/sage";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
export function goalTone(color: string | undefined, theme: ExtendedMD3Theme) {
  const accent = color || theme.colors.primary;
  const [iconBackground, foreground] = categoryTone("", theme.dark, accent);
  return {
    background: theme.colors.surface,
    foreground: theme.colors.onSurface,
    accent,
    border: theme.colors.outlineVariant,
    iconBackground,
    iconForeground: foreground,
  };
}
