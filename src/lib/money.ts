import type { CurrencyCode } from "./currencies";

const DEFAULT_CURRENCY: CurrencyCode = "SAR";

const formatters = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string) {
  const cached = formatters.get(currency);
  if (cached) return cached;

  const formatter = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  });
  formatters.set(currency, formatter);
  return formatter;
}

export function formatMoney(
  cents: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): string {
  return getFormatter(currency).format(cents / 100);
}

const amountFormatter = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Number only (no currency symbol) for the icon-based price display. */
export function formatAmount(cents: number): string {
  return amountFormatter.format(cents / 100);
}

export function priceToCents(value: string): number {
  const normalized = value.replace(/[^0-9.]/g, "");
  return Math.round(Number(normalized) * 100);
}

export function centsToPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}
