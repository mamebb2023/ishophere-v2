import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Phone,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { ItemImage } from "@/components/shop/ItemImage";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat } from "@/hooks/useFormat";
import { useLanguage } from "@/hooks/useLanguage";
import { useNotifications } from "@/hooks/useNotifications";
import { useSeo } from "@/hooks/useSeo";
import { getErrorMessage } from "@/lib/format";
import { itemName, shortOrderId } from "@/lib/localize";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Order } from "@/lib/types";
import { Price } from "@/components/ui/price";

export function OrderConfirmation() {
  const { t } = useTranslation();
  const { formatDate } = useFormat();
  const { language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const { markOrderRead } = useNotifications();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const markedOrderRef = useRef<string | null>(null);

  useSeo({
    title: t("order.seoTitle"),
    description: t("order.seoDescription"),
    path: id ? `/order/${id}` : "/order",
    noIndex: true,
  });

  const load = useCallback(async () => {
    if (!id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from("orders")
      .select(
        "*, order_items(*, item:items(id, name, name_ar, name_am, image_url))",
      )
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      setError(getErrorMessage(fetchError, t("common.error")));
    } else {
      setOrder(data as unknown as Order | null);
    }
    setLoading(false);
  }, [id, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!order || markedOrderRef.current === order.id) return;
    markedOrderRef.current = order.id;
    void markOrderRead(order.id);
  }, [order, markOrderRead]);

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title={t("order.notFoundTitle")}
        description={error ?? t("order.notFoundDescription")}
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild>
              <Link to="/">{t("order.backToShop")}</Link>
            </Button>
            {error ? (
              <Button
                variant="outline"
                onClick={() => {
                  void load();
                }}
              >
                <RefreshCw />
                {t("order.retry")}
              </Button>
            ) : null}
          </div>
        }
      />
    );
  }

  const items = order.order_items ?? [];
  const itemsSubtotalCents = items.reduce(
    (sum, line) => sum + line.line_total_cents,
    0,
  );
  const shortId = shortOrderId(order.id);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {t("order.placedTitle")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("order.thanks", { name: order.customer_name })}
        </p>
        <div className="mt-1 flex items-center gap-2 text-sm">
          <span className="font-mono font-semibold">#{shortId}</span>
          <StatusBadge status={order.status} />
        </div>
      </div>

      {error ? (
        <Alert variant="error" title={t("order.refreshError")}>
          <p>{error}</p>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t("order.details")}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {formatDate(order.created_at)}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="divide-y">
            {items.map((line) => (
              <div key={line.id} className="flex items-center gap-3 py-3">
                <ItemImage
                  src={line.item?.image_url ?? null}
                  alt={
                    line.item
                      ? itemName(line.item, language)
                      : t("order.itemFallback")
                  }
                  size="h-14 w-14"
                  icon={ShoppingBag}
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-semibold">
                    {line.item
                      ? itemName(line.item, language)
                      : t("order.itemFallback")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("order.qtyEach", { count: line.quantity })} ·{" "}
                    <Price cents={line.unit_price_cents} /> {t("order.each")}
                  </p>
                </div>
                <span className="text-sm font-bold">
                  <Price cents={line.line_total_cents} />
                </span>
              </div>
            ))}
          </div>

          {order.fee_cents > 0 ? (
            <div className="space-y-2 pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("order.subtotal")}
                </span>
                <span className="font-semibold">
                  <Price cents={itemsSubtotalCents} />
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("checkout.deliveryFee")}
                </span>
                <span className="font-semibold">
                  <Price cents={order.fee_cents} />
                </span>
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between border-t pt-3 text-base font-bold">
            <span>{t("order.total")}</span>
            <Price cents={order.total_cents} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("order.contact")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-muted-foreground" />
            {order.customer_phone}
          </p>
          {order.customer_address ? (
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="whitespace-pre-line">
                {order.customer_address}
              </span>
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild className="flex-1">
          <Link to="/">
            {t("order.continueShopping")}
            <ArrowRight className="rtl:-scale-x-100" />
          </Link>
        </Button>
        <Button asChild variant="outline" className="flex-1">
          <Link to="/account">{t("order.viewOrders")}</Link>
        </Button>
      </div>
    </div>
  );
}
