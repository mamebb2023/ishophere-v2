import { DollarSign, Euro, SaudiRiyal, type LucideIcon } from "lucide-react";

export type CurrencyCode = "SAR" | "USD" | "EUR";

export interface CurrencyOption {
  code: CurrencyCode;
  name: string;
  icon: LucideIcon;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: "SAR", name: "Saudi Riyal", icon: SaudiRiyal },
  { code: "USD", name: "US Dollar", icon: DollarSign },
  { code: "EUR", name: "Euro", icon: Euro },
];

export function getCurrency(code?: string | null): CurrencyOption {
  return CURRENCIES.find((currency) => currency.code === code) ?? CURRENCIES[0];
}
