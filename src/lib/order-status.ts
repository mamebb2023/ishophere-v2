import type { OrderStatus } from "@/lib/types";

export interface OrderStatusConfig {
  label: string;
  variant: "info" | "warning" | "success" | "destructive";
  selectStyle: string;
  dotStyle: string;
}

export const ORDER_STATUS_CONFIG: Record<OrderStatus, OrderStatusConfig> = {
  new: {
    label: "New Order",
    variant: "info",
    selectStyle: "border-info/25 bg-info/10 text-info hover:bg-info/15",
    dotStyle: "bg-info",
  },
  confirmed: {
    label: "To Be Delivered",
    variant: "warning",
    selectStyle:
      "border-warning/25 bg-warning/10 text-warning hover:bg-warning/15",
    dotStyle: "bg-warning",
  },
  shipped: {
    label: "Delivered",
    variant: "success",
    selectStyle:
      "border-success/25 bg-success/10 text-success hover:bg-success/15",
    dotStyle: "bg-success",
  },
  cancelled: {
    label: "Cancelled",
    variant: "destructive",
    selectStyle:
      "border-destructive/25 bg-destructive/10 text-destructive hover:bg-destructive/15",
    dotStyle: "bg-destructive",
  },
};

export function orderStatusConfig(status: OrderStatus) {
  return ORDER_STATUS_CONFIG[status] ?? ORDER_STATUS_CONFIG.new;
}
