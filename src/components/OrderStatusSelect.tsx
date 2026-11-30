import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ORDER_STATUS_CONFIG,
  orderStatusConfig,
  type OrderStatusConfig,
} from "@/lib/order-status";
import type { OrderStatus } from "@/lib/types";

export const ORDER_STATUS_OPTIONS: ReadonlyArray<{
  value: OrderStatus;
  label: string;
}> = (
  Object.entries(ORDER_STATUS_CONFIG) as [OrderStatus, OrderStatusConfig][]
).map(([value, config]) => ({ value, label: config.label }));

export function OrderStatusSelect({
  value,
  onChange,
  disabled,
  ariaLabel,
  className,
}: {
  value: OrderStatus;
  onChange: (value: OrderStatus) => void;
  disabled?: boolean;
  ariaLabel: string;
  className?: string;
}) {
  const config = orderStatusConfig(value);

  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full",
          config.dotStyle,
        )}
      />
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as OrderStatus)}
        aria-label={ariaLabel}
        className={cn(
          "h-10 w-full cursor-pointer appearance-none rounded-full border py-0 pl-6 pr-7 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-60",
          config.selectStyle,
        )}
      >
        {ORDER_STATUS_OPTIONS.map((option) => (
          <option
            key={option.value}
            value={option.value}
            className="bg-card text-foreground"
          >
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2 h-3.5 w-3.5 opacity-70"
      />
    </div>
  );
}
