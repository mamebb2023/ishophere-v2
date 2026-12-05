import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { orderStatusConfig } from "@/lib/order-status";
import type { OrderStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useTranslation();
  const config = orderStatusConfig(status);
  return <Badge variant={config.variant}>{t(`orderStatus.${status}`)}</Badge>;
}
