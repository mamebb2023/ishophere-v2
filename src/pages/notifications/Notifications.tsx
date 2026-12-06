import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BellRing,
  CheckCheck,
  PackageCheck,
  ShoppingBag,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useFormat } from "@/hooks/useFormat";
import { useNotifications } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { notificationCopy } from "@/lib/notification-copy";
import { cn } from "@/lib/utils";
import { useSeo } from "@/hooks/useSeo";
import type { Notification } from "@/lib/types";

export function NotificationsPage() {
  const { t } = useTranslation();
  const { formatRelativeTime } = useFormat();
  const { user, isAdmin } = useAuth();
  const { notifications, unreadCount, loading, markRead, markAllRead } =
    useNotifications();
  const navigate = useNavigate();

  useSeo({
    title: t("notifications.seoTitle"),
    description: t("notifications.seoDescription"),
    path: "/notifications",
    noIndex: true,
  });

  if (!user) return null;

  function openNotification(notification: Notification) {
    if (!notification.read_at) void markRead(notification.id);
    if (!notification.order_id) return;

    navigate(isAdmin ? "/admin/orders" : `/order/${notification.order_id}`);
  }

  return (
    <div className="flex w-full max-w-4xl mx-auto flex-col gap-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 py-1">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BellRing className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t("notifications.title")}
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {unreadCount > 0
              ? unreadCount === 1
                ? t("notifications.unreadOne", { count: unreadCount })
                : t("notifications.unreadOther", { count: unreadCount })
              : t("notifications.allCaughtUp")}
          </p>
        </div>
        {unreadCount > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void markAllRead()}
            disabled={loading}
          >
            <CheckCheck />
            {t("notifications.markAllRead")}
          </Button>
        ) : null}
      </div>

      <Card className="overflow-hidden">
        {loading && notifications.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground">
            {t("notifications.loading")}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BellRing className="h-6 w-6" />
            </span>
            <p className="text-sm font-medium">
              {t("notifications.emptyTitle")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("notifications.emptyDescription")}
            </p>
          </div>
        ) : (
          <ul className="divide-y">
            {notifications.map((notification, index) => {
              const isOrderPlaced = notification.type === "order_placed";
              const copy = notificationCopy(notification, t);

              return (
                <li
                  key={notification.id}
                  className="animate-fade-up"
                  style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
                >
                  <button
                    type="button"
                    onClick={() => openNotification(notification)}
                    className={cn(
                      "flex w-full items-start gap-3 px-3 py-3.5 text-start transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none sm:px-4",
                      !notification.read_at && "bg-primary/3",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                        isOrderPlaced
                          ? "bg-secondary text-secondary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {isOrderPlaced ? (
                        <ShoppingBag className="h-4 w-4" />
                      ) : (
                        <PackageCheck className="h-4 w-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start gap-2">
                        <span
                          className={cn(
                            "flex-1 text-sm leading-snug",
                            notification.read_at
                              ? "font-medium text-muted-foreground"
                              : "font-semibold text-foreground",
                          )}
                        >
                          {copy.title}
                        </span>
                        {!notification.read_at ? (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-destructive">
                            <span className="sr-only">
                              {t("notifications.unread")}
                            </span>
                          </span>
                        ) : null}
                      </span>
                      {copy.body ? (
                        <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                          {copy.body}
                        </span>
                      ) : null}
                      <span className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted-foreground">
                          {formatRelativeTime(notification.created_at)}
                        </span>
                        {notification.order_id ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                            {t("common.viewOrder")}
                            <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
