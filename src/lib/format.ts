import { DEFAULT_LANGUAGE, formatLocale, type AppLanguage } from "./languages";

const DEFAULT_ERROR_MESSAGE = "Something went wrong. Please try again.";

export function getErrorMessage(
  error: unknown,
  fallback = DEFAULT_ERROR_MESSAGE,
): string {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) return message;
  }
  return fallback;
}

const dateTimeFormatters = new Map<string, Intl.DateTimeFormat>();
const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const relativeFormatters = new Map<string, Intl.RelativeTimeFormat>();

function dateTimeFormatter(language: AppLanguage): Intl.DateTimeFormat {
  const locale = formatLocale(language);
  const cached = dateTimeFormatters.get(locale);
  if (cached) return cached;

  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    calendar: "gregory",
    numberingSystem: "latn",
  });
  dateTimeFormatters.set(locale, formatter);
  return formatter;
}

function dateFormatter(language: AppLanguage): Intl.DateTimeFormat {
  const locale = formatLocale(language);
  const cached = dateFormatters.get(locale);
  if (cached) return cached;

  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    calendar: "gregory",
    numberingSystem: "latn",
  });
  dateFormatters.set(locale, formatter);
  return formatter;
}

function relativeFormatter(language: AppLanguage): Intl.RelativeTimeFormat {
  const locale = formatLocale(language);
  const cached = relativeFormatters.get(locale);
  if (cached) return cached;

  const formatter = new Intl.RelativeTimeFormat(locale, {
    numeric: "auto",
    style: "short",
  });
  relativeFormatters.set(locale, formatter);
  return formatter;
}

export function formatDate(
  value: string,
  language: AppLanguage = DEFAULT_LANGUAGE,
): string {
  return dateTimeFormatter(language).format(new Date(value));
}

export function formatShortDate(
  value: string,
  language: AppLanguage = DEFAULT_LANGUAGE,
): string {
  return dateFormatter(language).format(new Date(value));
}

export function formatRelativeTime(
  value: string,
  language: AppLanguage = DEFAULT_LANGUAGE,
  { maxRelativeDays = 7 }: { maxRelativeDays?: number } = {},
): string {
  const elapsed = Date.now() - new Date(value).getTime();
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const formatter = relativeFormatter(language);

  if (!Number.isFinite(elapsed) || elapsed < minute) {
    return formatter.format(0, "second");
  }
  if (elapsed < hour) {
    return formatter.format(-Math.floor(elapsed / minute), "minute");
  }
  if (elapsed < day) {
    return formatter.format(-Math.floor(elapsed / hour), "hour");
  }
  if (elapsed < maxRelativeDays * day) {
    return formatter.format(-Math.floor(elapsed / day), "day");
  }

  return formatShortDate(value, language);
}

/**
 * When an item was listed: "2 days ago" for anything under 30 days old, then a
 * short date so long-lived items stay readable.
 */
export function formatListedTime(
  value: string,
  language: AppLanguage = DEFAULT_LANGUAGE,
): string {
  return formatRelativeTime(value, language, { maxRelativeDays: 30 });
}

export function formatCount(value: number): string {
  return value > 99 ? "99+" : String(value);
}

export function stockLevel(
  stock: number,
): "in-stock" | "low-stock" | "out-of-stock" {
  if (stock <= 0) return "out-of-stock";
  if (stock < 5) return "low-stock";
  return "in-stock";
}
