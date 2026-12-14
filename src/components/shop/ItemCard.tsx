import { useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { QuantityStepper } from "@/components/shop/QuantityStepper";
import { FeaturedBadge } from "@/components/shop/FeaturedBadge";
import { CategoryChip } from "@/components/shop/CategoryChip";
import { ItemImage } from "./ItemImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { isReservedCategory } from "@/lib/category-keywords";
import { useCart } from "@/hooks/useCart";
import { useAddToCart } from "@/hooks/useAddToCart";
import { useLanguage } from "@/hooks/useLanguage";
import { getErrorMessage } from "@/lib/format";
import { compareAtPriceCents } from "@/lib/money";
import { itemDescription, itemName } from "@/lib/localize";
import { tapFeedback } from "@/lib/native";
import type { Item } from "@/lib/types";
import { Price } from "@/components/ui/price";

const NEW_ITEM_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

function isNewItem(createdAt: string): boolean {
  const createdTime = new Date(createdAt).getTime();
  return (
    Number.isFinite(createdTime) &&
    Date.now() - createdTime < NEW_ITEM_WINDOW_MS
  );
}

export function ItemCard({ item }: { item: Item }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [busy, setBusy] = useState(false);
  const { lines, setQuantity } = useCart();
  const addToCart = useAddToCart();

  const name = itemName(item, language);
  const description = itemDescription(item, language);
  const cartLine = lines.find((line) => line.item_id === item.id);
  const quantity = cartLine?.quantity ?? 0;
  const soldOut = item.stock <= 0;
  const lowStock = item.stock > 0 && item.stock < 5;
  const isNew = isNewItem(item.created_at);
  const compareAtCents = compareAtPriceCents(
    item.price_cents,
    item.discount_percent,
  );
  const categories = item.categories?.length
    ? item.categories
    : item.category
      ? [item.category]
      : [];
  const featuredCategory =
    categories.find((category) => isReservedCategory(category)) ?? null;
  const shownCategories = categories
    .filter((category) => category.id !== featuredCategory?.id)
    .slice(0, 2);
  const extraCount =
    categories.length - shownCategories.length - (featuredCategory ? 1 : 0);
  const maxQuantity = Math.max(1, Math.min(item.stock, 99));

  async function handleAdd() {
    if (soldOut || busy) return;

    setBusy(true);
    try {
      await addToCart(item.id, name, 1);
    } finally {
      setBusy(false);
    }
  }

  async function handleQuantity(nextQuantity: number) {
    if (busy) return;
    setBusy(true);
    try {
      await setQuantity(item.id, nextQuantity);
      void tapFeedback();
    } catch (error) {
      toast.error(getErrorMessage(error, t("common.error")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-[border-color,box-shadow] duration-200 ease-out hover:border-primary/30 hover:shadow-lg">
      {isNew ? (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute -right-3 -top-3 z-10 h-24 w-24 rounded-full bg-success/30 blur-2xl"
          />
          <div className="pointer-events-none absolute right-0 top-0 z-20 h-14 w-14 sm:h-[72px] sm:w-[72px]">
            <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-success via-success to-[#24543d] [clip-path:polygon(0_0,100%_0,100%_100%)]">
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 w-1/2 animate-ribbon-shine bg-gradient-to-r from-transparent via-white/75 to-transparent"
              />
              <div className="absolute inset-0 flex translate-x-3 -translate-y-3 rotate-45 items-center justify-center sm:translate-x-4 sm:-translate-y-4">
                <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-success-foreground sm:text-[10px]">
                  {t("item.new")}
                </span>
              </div>
            </div>
          </div>
        </>
      ) : null}
      <Link
        to={`/item/${item.id}`}
        className="flex flex-1 flex-col transition-transform duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className="p-1.5 sm:p-2">
          <div className="relative">
            <ItemImage
              src={item.image_url}
              alt={name}
              size="card"
              fill
              className="border border-border sm:rounded-[14px]"
              label={t("item.noImage")}
            />

            {soldOut || featuredCategory || lowStock ? (
              <div className="pointer-events-none absolute inset-x-1.5 top-1.5 z-10 flex items-start justify-between gap-1 sm:inset-x-2 sm:top-2">
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  {soldOut ? (
                    <Badge className="border-transparent bg-foreground px-2 text-[10px] text-background shadow-sm sm:px-2.5 sm:text-xs">
                      {t("item.soldOut")}
                    </Badge>
                  ) : null}
                  {featuredCategory ? (
                    <FeaturedBadge category={featuredCategory} />
                  ) : null}
                  {lowStock ? (
                    <Badge
                      variant="warning"
                      className="px-2 text-[10px] shadow-sm sm:px-2.5 sm:text-xs"
                    >
                      {t("item.onlyLeft", { count: item.stock })}
                    </Badge>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
          {shownCategories.length > 0 || extraCount > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {shownCategories.map((category) => (
                <CategoryChip key={category.id} category={category} />
              ))}
              {extraCount > 0 ? (
                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground sm:text-[11px]">
                  +{extraCount}
                </span>
              ) : null}
            </div>
          ) : null}
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base">
            {name}
          </h3>
          {description ? (
            <p className="hidden line-clamp-2 text-xs text-muted-foreground sm:block">
              {description}
            </p>
          ) : null}
          <div className="mt-auto flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 pt-2">
            {compareAtCents !== null ? (
              <span className="inline-flex items-baseline">
                <span className="sr-only">{t("item.originalPrice")}: </span>
                <Price
                  cents={compareAtCents}
                  strike
                  className="text-[10px] font-medium text-destructive sm:text-xs"
                />
              </span>
            ) : null}
            <Price
              cents={item.price_cents}
              className="text-base font-bold text-primary sm:text-xl"
            />
          </div>
        </div>
      </Link>

      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        {quantity > 0 ? (
          <QuantityStepper
            value={quantity}
            onChange={(nextQuantity) => {
              void handleQuantity(nextQuantity);
            }}
            max={maxQuantity}
            min={0}
            disabled={busy}
            className="w-full justify-between"
          />
        ) : (
          <Button
            size="sm"
            variant={soldOut ? "outline" : "default"}
            className="w-full cursor-pointer"
            disabled={soldOut || busy}
            onClick={() => {
              void handleAdd();
            }}
          >
            {busy ? <Spinner /> : <ShoppingCart />}
            {soldOut ? t("item.outOfStock") : t("item.addToCart")}
          </Button>
        )}
      </div>
    </div>
  );
}
