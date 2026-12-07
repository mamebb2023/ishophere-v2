import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  PackageX,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { QuantityStepper } from "@/components/shop/QuantityStepper";
import { ItemImage } from "@/components/shop/ItemImage";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/hooks/useCart";
import { useLanguage } from "@/hooks/useLanguage";
import { useSeo } from "@/hooks/useSeo";
import { getErrorMessage } from "@/lib/format";
import { itemName } from "@/lib/localize";
import { Price } from "@/components/ui/price";

export function Cart() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const {
    lines,
    count,
    subtotalCents,
    loading,
    error,
    setQuantity,
    remove,
    refresh,
  } = useCart();
  const [busyItem, setBusyItem] = useState<string | null>(null);

  useSeo({
    title: t("cart.seoTitle"),
    description: t("cart.seoDescription"),
    path: "/cart",
    noIndex: true,
  });

  async function handleQuantity(itemId: string, quantity: number) {
    setBusyItem(itemId);
    try {
      await setQuantity(itemId, quantity);
    } catch (updateError) {
      toast.error(getErrorMessage(updateError, t("common.error")));
    } finally {
      setBusyItem(null);
    }
  }

  async function handleRemove(itemId: string, name: string) {
    setBusyItem(itemId);
    try {
      await remove(itemId);
      toast.success(t("cart.removed", { name }));
    } catch (removeError) {
      toast.error(getErrorMessage(removeError, t("common.error")));
    } finally {
      setBusyItem(null);
    }
  }

  const hasOverstock = lines.some(
    (line) => line.item && line.quantity > line.item.stock,
  );

  if (loading && lines.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  const header = (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 py-1">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShoppingCart className="h-5 w-5" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t("cart.title")}
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {count === 1
            ? t("cart.readyOne", { count })
            : t("cart.readyOther", { count })}
        </p>
      </div>
      <Button asChild variant="ghost" size="sm">
        <Link to="/">{t("cart.keepShopping")}</Link>
      </Button>
    </div>
  );

  if (lines.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <EmptyState
          icon={ShoppingCart}
          title={t("cart.emptyTitle")}
          description={t("cart.emptyDescription")}
          action={
            <Button asChild>
              <Link to="/">
                <ShoppingBag />
                {t("cart.browseItems")}
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {header}

      {error ? (
        <Alert variant="error" title={t("cart.refreshError")}>
          <p>{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              void refresh();
            }}
          >
            <RefreshCw />
            {t("common.retry")}
          </Button>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-3">
          {lines.map((line) => {
            if (!line.item) {
              return (
                <Card key={line.id} className="animate-fade-up border-dashed">
                  <CardContent className="flex items-center gap-3 p-4">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                      <PackageX className="h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">
                        {t("cart.unavailableTitle")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("cart.unavailableDescription")}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("cart.removeUnavailable")}
                      onClick={() => {
                        void handleRemove(
                          line.item_id,
                          t("cart.unavailableItem"),
                        );
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </CardContent>
                </Card>
              );
            }

            const item = line.item;
            const busy = busyItem === line.item_id;
            const name = itemName(item, language);
            return (
              <Card
                key={line.id}
                className="animate-fade-up transition-shadow duration-200 hover:shadow-md"
              >
                <CardContent className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                  <Link to={`/item/${item.id}`} className="block">
                    <ItemImage
                      src={item.image_url}
                      alt={name}
                      size="h-20 w-20 sm:h-24 sm:w-24"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/item/${item.id}`}
                          className="line-clamp-2 text-sm font-semibold hover:underline sm:text-base"
                        >
                          {name}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          <Price cents={item.price_cents} /> {t("cart.each")}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("cart.removeItem", { name })}
                        disabled={busy}
                        onClick={() => {
                          void handleRemove(item.id, name);
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                      <QuantityStepper
                        value={line.quantity}
                        onChange={(quantity) => {
                          void handleQuantity(item.id, quantity);
                        }}
                        max={Math.max(1, Math.min(item.stock, 99))}
                        disabled={busy || item.stock <= 0}
                      />
                      <span className="text-sm font-bold text-primary sm:text-base">
                        <Price cents={item.price_cents * line.quantity} />
                      </span>
                    </div>
                    {line.quantity > item.stock ? (
                      <p className="text-xs text-destructive">
                        {t("cart.onlyLeft", { count: item.stock })}
                      </p>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <OrderSummary
            lines={[]}
            subtotalCents={subtotalCents}
            extraRows={[
              {
                label: t("cart.subtotal"),
                value: <Price cents={subtotalCents} />,
              },
              { label: t("cart.payment"), value: t("cart.payOnConfirmation") },
            ]}
            cta={
              hasOverstock ? (
                <Button size="lg" className="w-full" disabled>
                  {t("cart.reduceQuantities")}
                </Button>
              ) : (
                <Button asChild size="lg" className="w-full">
                  <Link to="/checkout">
                    {t("cart.checkout")}
                    <ArrowRight className="rtl:-scale-x-100" />
                  </Link>
                </Button>
              )
            }
            className="sticky bottom-[calc(4rem+1.5rem+env(safe-area-inset-bottom,0px))] z-10 border-primary/20 shadow-md lg:static lg:shadow-sm"
          />
        </div>
      </div>
    </div>
  );
}
