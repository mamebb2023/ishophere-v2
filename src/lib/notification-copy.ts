import type { TFunction } from "i18next";

import { shortOrderId } from "./localize";
import type { Notification, OrderStatus } from "./types";

type Translator = TFunction<"translation", undefined>;

function statusLabel(status: OrderStatus, t: Translator): string {
  switch (status) {
    case "new":
      return t("orderStatus.new");
    case "confirmed":
      return t("orderStatus.confirmed");
    case "shipped":
      return t("orderStatus.shipped");
    case "cancelled":
      return t("orderStatus.cancelled");
  }
}

/**
 * Build the customer-facing copy for a notification. Rows created before the
 * i18n migration have no `data` and fall back to the stored English text.
 */
export function notificationCopy(
  notification: Notification,
  t: Translator,
): { title: string; body: string | null } {
  const status = notification.data?.status;
  if (notification.type === "order_status" && status) {
    const id = notification.order_id
      ? shortOrderId(notification.order_id)
      : "";
    const previous = notification.data?.previousStatus;

    return {
      title: t("notifications.orderStatusTitle", {
        id,
        status: statusLabel(status, t),
      }),
      body: previous
        ? t("notifications.orderStatusBody", {
            previous: statusLabel(previous, t),
            status: statusLabel(status, t),
          })
        : notification.body,
    };
  }

  return { title: notification.title, body: notification.body };
}
