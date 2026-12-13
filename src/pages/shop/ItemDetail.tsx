import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  MinusCircle,
  Pencil,
  RefreshCw,
  Share2,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { QuantityStepper } from "@/components/shop/QuantityStepper";
import { ItemImage } from "@/components/shop/ItemImage";
import { FeaturedBadge } from "@/components/shop/FeaturedBadge";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Price } from "@/components/ui/price";
import { useAuth } from "@/hooks/useAuth";
import { useAddToCart } from "@/hooks/useAddToCart";
import { useLanguage } from "@/hooks/useLanguage";
import {
  absoluteUrl,
  metaDescription,
  SITE_NAME,
  useSeo,
} from "@/hooks/useSeo";
import { getErrorMessage } from "@/lib/format";
import { compareAtPriceCents } from "@/lib/money";
import {
  categoryName,
  itemDescription,
  itemName,
} from "@/lib/localize";
import { shareLink, tapFeedback } from "@/lib/native";
import { fetchItem } from "@/lib/catalog";
import { isReservedCategory } from "@/lib/category-keywords";
import type { Item } from "@/lib/types";
import { CategoryChip } from "@/components/shop/CategoryChip";

export function ItemDetail() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin } = useAuth();
  const addToCart = useAddToCart();
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const itemData = await fetchItem(id);
      setItem(itemData);
    } catch (fetchError) {
      setError(getErrorMessage(fetchError, t("common.error")));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setQuantity(1);
  }, [id]);

  const name = item ? itemName(item, language) : "";
  const description = item ? itemDescription(item, language) : null;
  const fallbackDescription = item
    ? `${t("itemDetail.metaBuy", { name, shop: SITE_NAME })} ${
        item.stock > 0
          ? t("itemDetail.metaInStock")
          : t("itemDetail.metaOutOfStock")
      }`
    : t("itemDetail.fallbackDescription");

  const productJsonLd = item
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name,
        description: description ?? fallbackDescription,
        sku: item.id,
        ...(item.image_url ? { image: [absoluteUrl(item.image_url)] } : {}),
        ...(item?.categories?.length
          ? {
              category: item.categories.map((category) =>
                categoryName(category, language),
              ),
            }
          : item?.category?.name
            ? { category: [categoryName(item.category, language)] }
            : {}),
        brand: { "@type": "Brand", name: SITE_NAME },
        offers: {
          "@type": "Offer",
          url: absoluteUrl(`/item/${item.id}`),
          priceCurrency: "SAR",
          price: (item.price_cents / 100).toFixed(2),
          availability:
            item.is_available && item.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@type": "Organization", name: SITE_NAME },
        },
      }
    : null;

  const breadcrumbJsonLd = item
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: t("nav.home"),
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name,
            item: absoluteUrl(`/item/${item.id}`),
          },
        ],
      }
    : null;

  useSeo({
    title: item
      ? name
      : loading
        ? t("itemDetail.seoShopItems")
        : t("itemDetail.seoNotFound"),
    description: metaDescription(description, fallbackDescription),
    path: id ? `/item/${id}` : "/",
    image: item?.image_url,
    type: item ? "product" : "website",
    noIndex: !loading && !item,
    jsonLd:
      productJsonLd && breadcrumbJsonLd
        ? [productJsonLd, breadcrumbJsonLd]
        : null,
  });

  async function handleAddToCart() {
    if (!item) return;

    setAdding(true);
    try {
      await addToCart(item.id, name, quantity);
      setQuantity(1);
    } finally {
      setAdding(false);
    }
  }

  async function handleShare() {
    if (!item) return;
    void tapFeedback();
    const result = await shareLink({
      title: name,
      text: t("itemDetail.shareText", { name, shop: SITE_NAME }),
      url: absoluteUrl(`/item/${item.id}`),
    });
    if (result === "copied") toast.success(t("itemDetail.shareCopied"));
    else if (result === "unavailable")
      toast.error(t("itemDetail.shareUnavailable"));
  }

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="aspect-square w-full" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-11 w-48" />
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title={t("itemDetail.notFoundTitle")}
        description={error ?? t("itemDetail.notFoundDescription")}
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild>
              <Link to="/">{t("itemDetail.backToShop")}</Link>
            </Button>
            {error ? (
              <Button
                variant="outline"
                onClick={() => {
                  void load();
                }}
              >
                <RefreshCw />
                {t("common.retry")}
              </Button>
            ) : null}
          </div>
        }
      />
    );
  }

  const soldOut = item.stock <= 0;
  const maxQuantity = Math.max(1, Math.min(item.stock, 99));
  const compareAtCents = compareAtPriceCents(
    item.price_cents,
    item.discount_percent,
  );
  const categories =
    item.categories?.length ? item.categories : item.category ? [item.category] : [];
  const featuredCategory =
    categories.find((category) => isReservedCategory(category)) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
          {t("itemDetail.backToShop")}
        </Link>
        {isAdmin ? (
          <Button asChild variant="outline" size="sm">
            <Link to={`/admin/items/${item.id}/edit`}>
              <Pencil />
              {t("itemDetail.editItem")}
            </Link>
          </Button>
        ) : null}
      </div>

      {error ? (
        <Alert variant="error" title={t("itemDetail.refreshError")}>
          <p>{error}</p>
        </Alert>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        <div className="relative overflow-hidden rounded-3xl border bg-muted shadow-sm">
          <ItemImage
            src={item.image_url}
            alt={name}
            size="card"
            fill
            label={t("item.noImageAvailable")}
          />
          {featuredCategory ? (
            <div className="pointer-events-none absolute start-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] items-start sm:start-4 sm:top-4 sm:max-w-[calc(100%-2rem)]">
              <FeaturedBadge category={featuredCategory} />
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            {categories
              .filter((category) => category.id !== featuredCategory?.id)
              .map((category) => (
                <CategoryChip key={category.id} category={category} />
              ))}
            {soldOut ? (
              <Badge variant="destructive">{t("item.outOfStock")}</Badge>
            ) : item.stock < 5 ? (
              <Badge variant="warning">
                <MinusCircle className="h-3 w-3" />
                {t("item.onlyLeft", { count: item.stock })}
              </Badge>
            ) : (
              <Badge variant="success">
                <Check className="h-3 w-3" />
                {t("item.inStock")}
              </Badge>
            )}
          </div>

          <div>
            <h1 className="text-balance text-2xl font-semibold leading-tight sm:text-3xl">
              {name}
            </h1>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              {compareAtCents !== null ? (
                <span className="inline-flex items-baseline">
                  <span className="sr-only">{t("item.originalPrice")}: </span>
                  <Price
                    cents={compareAtCents}
                    strike
                    className="text-xs font-medium text-destructive sm:text-sm"
                  />
                </span>
              ) : null}
              <p className="text-3xl font-semibold text-primary">
                <Price cents={item.price_cents} />
              </p>
            </div>
          </div>

          {description ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("itemDetail.noDescription")}
            </p>
          )}

          <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">
                  {t("itemDetail.quantity")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {soldOut
                    ? t("itemDetail.unavailable")
                    : t("itemDetail.available", { count: item.stock })}
                </p>
              </div>
              <QuantityStepper
                value={quantity}
                onChange={setQuantity}
                max={maxQuantity}
                disabled={soldOut}
              />
            </div>

            <Button
              size="lg"
              className="mt-4 w-full"
              disabled={soldOut || adding}
              onClick={() => {
                void handleAddToCart();
              }}
            >
              {adding ? <Spinner /> : <ShoppingCart />}
              {soldOut ? (
                t("item.outOfStock")
              ) : user ? (
                <>
                  {t("itemDetail.addToCart")} ·{" "}
                  <Price cents={item.price_cents * quantity} />
                </>
              ) : (
                t("itemDetail.signInToAdd")
              )}
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="mt-2 w-full"
              onClick={() => {
                void handleShare();
              }}
            >
              <Share2 />
              {t("itemDetail.share")}
            </Button>

            <p className="mt-3 text-center text-xs text-muted-foreground">
              {t("itemDetail.noPayment")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
