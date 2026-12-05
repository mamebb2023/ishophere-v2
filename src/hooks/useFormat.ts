import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import type { CurrencyCode } from "@/lib/currencies";
import { formatDate, formatRelativeTime } from "@/lib/format";
import { normalizeLanguage } from "@/lib/languages";
import { formatAmount, formatMoney } from "@/lib/money";

/** Formatters bound to the language of the current i18n scope. */
export function useFormat() {
  const { i18n } = useTranslation();
  const language = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);

  return useMemo(
    () => ({
      language,
      formatDate: (value: string) => formatDate(value, language),
      formatRelativeTime: (value: string) => formatRelativeTime(value, language),
      formatMoney: (cents: number, currency?: CurrencyCode) =>
        formatMoney(cents, currency, language),
      formatAmount: (cents: number) => formatAmount(cents, language),
    }),
    [language],
  );
}
