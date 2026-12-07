import { createContext } from "react";
import type { ShopSettings } from "@/lib/types";

export interface SettingsContextValue {
  settings: ShopSettings;
  loading: boolean;
  saveSettings: (
    values: Pick<
      ShopSettings,
      | "shop_name"
      | "primary_color"
      | "secondary_color"
      | "accent_color"
      | "currency"
      | "shop_phone"
      | "shop_email"
      | "shop_address"
      | "receipt_language"
    >,
  ) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);
