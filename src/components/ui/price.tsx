import { createElement } from "react";

import { useFormat } from "@/hooks/useFormat";
import { useSettings } from "@/hooks/useSettings";
import { getCurrency, type CurrencyCode } from "@/lib/currencies";
import { cn } from "@/lib/utils";

interface PriceProps {
  cents: number;
  /** Override the shop currency (used by the admin preview). */
  currency?: CurrencyCode;
  className?: string;
  iconClassName?: string;
  /** Draw a line through the amount (used for compare-at prices). */
  strike?: boolean;
}

/** Price amount rendered with the shop's currency icon instead of a text label. */
export function Price({
  cents,
  currency,
  className,
  iconClassName,
  strike = false,
}: PriceProps) {
  const { settings } = useSettings();
  const { formatAmount, formatMoney } = useFormat();
  const option = getCurrency(currency ?? settings.currency);

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-baseline gap-1 whitespace-nowrap",
        className,
      )}
      aria-label={formatMoney(cents, option.code)}
    >
      {createElement(option.icon, {
        "aria-hidden": true,
        className: cn("h-[0.95em] w-[0.95em] shrink-0 self-center", iconClassName),
      })}
      <span aria-hidden className={cn(strike && "line-through")}>
        {formatAmount(cents)}
      </span>
    </span>
  );
}
