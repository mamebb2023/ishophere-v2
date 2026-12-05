import { normalizeNumericInput } from "./digits";
import {
  DEFAULT_LANGUAGE,
  formatLocale,
  type AppLanguage,
} from "./languages";
import type { CurrencyCode } from "./currencies";

const DEFAULT_CURRENCY: CurrencyCode = "SAR";

const formatters = new Map<string, Intl.NumberFormat>();
const amountFormatters = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string, language: AppLanguage) {
  const key = `${language}|${currency}`;
  const cached = formatters.get(key);
  if (cached) return cached;

  const formatter = new Intl.NumberFormat(formatLocale(language), {
    style: "currency",
    currency,
    numberingSystem: "latn",
  });
  formatters.set(key, formatter);
  return formatter;
}

function getAmountFormatter(language: AppLanguage) {
  const cached = amountFormatters.get(language);
  if (cached) return cached;

  const formatter = new Intl.NumberFormat(formatLocale(language), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    numberingSystem: "latn",
  });
  amountFormatters.set(language, formatter);
  return formatter;
}

export function formatMoney(
  cents: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
  language: AppLanguage = DEFAULT_LANGUAGE,
): string {
  return getFormatter(currency, language).format(cents / 100);
}

/** Number only (no currency symbol) for the icon-based price display. */
export function formatAmount(
  cents: number,
  language: AppLanguage = DEFAULT_LANGUAGE,
): string {
  return getAmountFormatter(language).format(cents / 100);
}

export function priceToCents(value: string): number {
  const normalized = normalizeNumericInput(value);
  return Math.round(Number(normalized) * 100);
}

export function centsToPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}
