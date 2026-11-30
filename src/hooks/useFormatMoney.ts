import { useCallback } from "react";

import { useSettings } from "@/hooks/useSettings";
import { getCurrency } from "@/lib/currencies";
import { formatMoney } from "@/lib/money";

/** Currency-aware price formatter bound to the shop settings. */
export function useFormatMoney() {
  const { settings } = useSettings();
  const currency = getCurrency(settings.currency).code;

  return useCallback(
    (cents: number) => formatMoney(cents, currency),
    [currency],
  );
}
