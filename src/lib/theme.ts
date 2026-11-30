import { normalizeHex, readableForeground } from "./color";
import { DEFAULT_SETTINGS, type ShopSettings } from "./types";

/** Apply the shop brand colors as CSS custom properties on the root element. */
export function applyTheme(settings: ShopSettings) {
  const root = document.documentElement;
  const primary =
    normalizeHex(settings.primary_color) ?? DEFAULT_SETTINGS.primary_color;
  const secondary =
    normalizeHex(settings.secondary_color) ?? DEFAULT_SETTINGS.secondary_color;
  const accent =
    normalizeHex(settings.accent_color) ?? DEFAULT_SETTINGS.accent_color;

  root.style.setProperty("--brand", primary);
  root.style.setProperty("--brand-2", secondary);
  root.style.setProperty("--brand-accent", accent);
  root.style.setProperty("--primary-foreground", readableForeground(primary));
}
